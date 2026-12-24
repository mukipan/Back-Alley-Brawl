'use strict';

const MAX_PARTICLES = 110;
const MAX_IMPACT_EFFECTS = 24;
const AMBIENT_DUST_MOTES = Array.from({ length: 22 }, (_, i) => ({
    baseX: (i * 197 + 43) % 900,
    baseY: 55 + ((i * 131 + 29) % 385),
    r: 1.1 + (i % 3) * 0.55,
    vx: (i % 2 === 0 ? 0.16 : -0.12) + (i % 5) * 0.03,
    phase: i * 0.9,
    tint: i % 5 === 0 ? 'rgba(125,211,252,0.34)' : (i % 4 === 0 ? 'rgba(253,224,71,0.30)' : 'rgba(226,232,240,0.22)')
}));

let particles = [];
let callouts = [];
let impactEffects = [];
let venusDelayedBombs = [];
let venusVisualExplosions = [];
let doppelShadowQueue = [];
let gensanChiliPools = [];
let aikiStewPots = [];
let aikiSummons = [];
let aikiVisualEffects = [];

function clearBattleFieldHazards() {
    venusDelayedBombs = [];
    venusVisualExplosions = [];
    doppelShadowQueue = [];
    gensanChiliPools = [];
    aikiStewPots = [];
    aikiSummons = [];
    aikiVisualEffects = [];
    impactEffects = [];
    if (typeof BABCharRegistry !== 'undefined') BABCharRegistry.clearEffects();
}

function spawnAikiStewBurst(x, y, isTokumori = false) {
    if (aikiVisualEffects.length >= 12) aikiVisualEffects.shift();
    const sc = isTokumori ? 2.8 : 1.0;
    aikiVisualEffects.push({ kind: 'stewBurst', x, y, scale: sc, life: isTokumori ? 28 : 22, maxLife: isTokumori ? 28 : 22 });
    const count = isTokumori ? 24 : 16;
    for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (i % 3) * 0.2;
        const spd = (2.4 + (i % 5) * 1.45) * (isTokumori ? 1.85 : 1.0);
        pushParticle({
            x: x + (isTokumori ? (Math.random() - 0.5) * 60 : 0),
            y: y + (isTokumori ? (Math.random() - 0.5) * 40 : 0),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - (isTokumori ? 4.4 : 2.6),
            color: i % 3 === 0 ? '#f8fafc' : (i % 2 === 0 ? '#7c2d12' : '#d97706'),
            size: (i % 3 === 0 ? 5.2 : 4.2) * (isTokumori ? 2.0 : 1.0),
            life: 20 + (i % 4) * 3,
            maxLife: 32
        });
    }
}

function pushParticle(p) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    if (!p.maxLife) p.maxLife = p.life || 20;
    particles.push(p);
}

function pushImpactEffect(fx) {
    if (impactEffects.length >= MAX_IMPACT_EFFECTS) impactEffects.shift();
    impactEffects.push(fx);
}

function spawnCallout(text, x, y, color = '#fbbf24') {
    callouts.push({ text, x, y, color, life: 48 });
}

function spawnHitSparks(x, y, color, count = 14) {
    const capped = Math.min(count, 26);
    for (let i = 0; i < capped; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 5 + Math.random() * 11;
        const life = 14 + Math.floor(Math.random() * 10);
        pushParticle({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 3,
            color,
            size: 3.5 + Math.random() * 4.5,
            life,
            maxLife: life
        });
    }
}

function spawnWallBounceFX(wallX, impactY, wallSide = 1) {
    if (impactEffects.length > 36) impactEffects.splice(0, impactEffects.length - 36);
    impactEffects.push({
        kind: 'wallCrack',
        x: wallX,
        y: impactY,
        side: wallSide,
        life: 36,
        maxLife: 36
    });
    impactEffects.push({
        kind: 'wallWave',
        x: wallX,
        y: impactY,
        side: wallSide,
        life: 18,
        maxLife: 18
    });
    if (typeof spawnImpactRing === 'function') {
        spawnImpactRing(wallX, impactY, '#fde047', '#fb923c', 112, 6, 16);
    }
    // 壁砕け破片＆火花パーティクル（内側へ飛散）
    for (let i = 0; i < 16; i++) {
        const ang = (i / 16 - 0.5) * Math.PI * 0.92;
        const spd = 4.5 + (i % 5) * 2.1;
        pushParticle({
            x: wallX - wallSide * 4,
            y: impactY + ((i % 3) - 1) * 14,
            vx: -wallSide * Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 3.6,
            color: (i % 3 === 0) ? '#fef08a' : ((i % 2 === 0) ? '#fb923c' : '#cbd5e1'),
            size: (i % 4 === 0) ? 5.6 : 3.8,
            life: 18 + (i % 5) * 3,
            maxLife: 32
        });
    }
}

function spawnImpactRing(x, y, color = '#38bdf8', subColor = '#ffffff', maxR = 95, lineWidth = 5, life = 14) {
    pushImpactEffect({ kind: 'ring', x, y, color, subColor, maxR, lineWidth, life, maxLife: life });
}

function spawnCounterCross(x, y, color = '#fde047', size = 86, life = 15) {
    pushImpactEffect({ kind: 'cross', x, y, color, size, life, maxLife: life });
}

function spawnLandingDust(x, y) {
    for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const life = 16 + (i % 3) * 3;
        pushImpactEffect({
            kind: 'dust',
            x: x + dir * (10 + i * 7),
            y: y - 4,
            vx: dir * (1.8 + (i % 3) * 0.9),
            vy: -0.35 - (i % 2) * 0.25,
            r: 8 + (i % 3) * 3,
            color: i % 2 === 0 ? 'rgba(148, 163, 184, 0.42)' : 'rgba(203, 213, 225, 0.32)',
            life,
            maxLife: life
        });
    }
    for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        pushParticle({
            x: x + dir * (14 + Math.random() * 18),
            y: y - 4,
            vx: dir * (2.5 + Math.random() * 3.5),
            vy: -2.2 - Math.random() * 2.4,
            color: 'rgba(203, 213, 225, 0.72)',
            size: 2.5 + Math.random() * 2.5,
            life: 14,
            maxLife: 14
        });
    }
}

function triggerScreenFlash(color = '#ffffff', frames = 8) {
    if (typeof screenFlashTimer !== 'undefined') {
        screenFlashColor = color;
        screenFlashTimer = Math.max(screenFlashTimer, frames);
        screenFlashMax = Math.max(1, frames);
    }
}

function triggerCameraBounce(mag = 7) {
    if (typeof cameraBounceY !== 'undefined') {
        cameraBounceY = Math.max(Math.abs(cameraBounceY || 0), mag);
    }
}

function drawSuperDarkBackdrop(ctx, superDark) {
    if (!(superDark > 0)) return;
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;
    ctx.fillStyle = `rgba(4, 6, 18, ${0.82 * superDark})`;
    ctx.fillRect(-30, -30, V_WIDTH + 60, V_HEIGHT + 60);

    // 集中線（超必殺ターゲット付近を中心に放射）
    const cx = (typeof superAttacker !== 'undefined' && superAttacker)
        ? Math.max(180, Math.min(V_WIDTH - 180, superAttacker.x))
        : V_WIDTH / 2;
    const cy = 270;
    ctx.save();
    for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + (fc * 0.035);
        const rIn = 145 + (i % 3) * 32;
        const rOut = 580;
        ctx.strokeStyle = i % 3 === 0
            ? 'rgba(56, 189, 248, 0.34)'
            : (i % 3 === 1 ? 'rgba(250, 204, 21, 0.30)' : 'rgba(255, 255, 255, 0.22)');
        ctx.lineWidth = (i % 2 === 0) ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
        ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
        ctx.stroke();
    }
    // ネオン横閃光ライン
    ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
    ctx.fillRect(-20, 96 + (fc % 5) * 4, V_WIDTH + 40, 2);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    ctx.fillRect(-20, 336 - (fc % 6) * 3, V_WIDTH + 40, 2);
    ctx.restore();
}

function drawAlleyStage(ctx, camX, camY, superDark = 0) {
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;
    ctx.save();
    ctx.translate(camX, camY);

    // 1. 奥行きのある夜明け〜深夜都市グラデーション空
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 290);
    skyGrad.addColorStop(0, '#090f20');
    skyGrad.addColorStop(0.55, '#1e293b');
    skyGrad.addColorStop(0.88, '#334155');
    skyGrad.addColorStop(1, '#475569');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, V_WIDTH, 295);

    // 2. 遠景ビルシルエット＆窓明かり
    const towers = [
        { x: 325, y: 55, w: 68, h: 245, cols: 3, rows: 9, c: '#111827' },
        { x: 400, y: 38, w: 88, h: 262, cols: 4, rows: 10, c: '#0f172a' },
        { x: 495, y: 66, w: 78, h: 234, cols: 3, rows: 8, c: '#1e293b' }
    ];
    for (let tIdx = 0; tIdx < towers.length; tIdx++) {
        const b = towers[tIdx];
        ctx.fillStyle = b.c;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        for (let r = 0; r < b.rows; r++) {
            for (let c = 0; c < b.cols; c++) {
                const seed = (tIdx * 37 + r * 13 + c * 7);
                if (seed % 3 === 0) continue;
                const wx = b.x + 9 + c * 18;
                const wy = b.y + 12 + r * 20;
                const flicker = (seed % 11 === 0 && (fc % 180) < 12) ? 0.25 : 0.72;
                ctx.fillStyle = (seed % 5 === 0)
                    ? `rgba(125, 211, 252, ${flicker})`
                    : `rgba(253, 230, 138, ${flicker})`;
                ctx.fillRect(wx, wy, 9, 11);
            }
        }
    }

    // 中央奥の雑居ビルファサード
    ctx.fillStyle = '#334155';
    ctx.fillRect(340, 118, 220, 242);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(384, 152, 132, 208);

    // 上空電線
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(210, 42); ctx.quadraticCurveTo(450, 96, 690, 38);
    ctx.moveTo(235, 76); ctx.quadraticCurveTo(450, 126, 665, 72);
    ctx.stroke();

    // 3. 左壁＋グラフィティ＋明滅ネオン看板
    const leftWallGrad = ctx.createLinearGradient(0, 0, 340, 0);
    leftWallGrad.addColorStop(0, '#334155');
    leftWallGrad.addColorStop(0.65, '#475569');
    leftWallGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = leftWallGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(340, 95); ctx.lineTo(340, 360); ctx.lineTo(0, 445);
    ctx.closePath(); ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(225, 29, 72, 0.50)';
    ctx.beginPath(); ctx.ellipse(95, 255, 85, 48, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.beginPath(); ctx.ellipse(195, 240, 55, 34, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.42)';
    ctx.beginPath(); ctx.ellipse(65, 310, 60, 35, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, 175); ctx.lineTo(145, 215); ctx.lineTo(80, 265); ctx.lineTo(220, 250);
    ctx.stroke();

    // 左壁・明滅ネオン看板 (BAR / 酒)
    const leftNeonOn = ((fc % 173) > 7 && (fc % 241) > 4);
    const lAlpha = leftNeonOn ? (0.85 + Math.sin(fc * 0.14) * 0.12) : 0.22;
    ctx.save();
    ctx.translate(152, 134);
    ctx.transform(1, 0.17, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(-52, -26, 104, 50);
    ctx.strokeStyle = `rgba(244, 63, 94, ${lAlpha})`;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-50, -24, 100, 46);
    ctx.fillStyle = `rgba(244, 63, 94, ${0.18 * lAlpha})`;
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(251, 113, 133, ${lAlpha})`;
    ctx.font = '900 18px "Black Ops One", "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('酒 BAR', 0, 7);
    ctx.restore();
    ctx.restore();

    // 4. 右壁＋グラフィティ＋明滅ネオン看板
    const rightWallGrad = ctx.createLinearGradient(560, 0, V_WIDTH, 0);
    rightWallGrad.addColorStop(0, '#1e293b');
    rightWallGrad.addColorStop(0.35, '#475569');
    rightWallGrad.addColorStop(1, '#27272a');
    ctx.fillStyle = rightWallGrad;
    ctx.beginPath();
    ctx.moveTo(V_WIDTH, 0); ctx.lineTo(560, 95); ctx.lineTo(560, 360); ctx.lineTo(V_WIDTH, 445);
    ctx.closePath(); ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.48)';
    ctx.beginPath(); ctx.ellipse(760, 245, 95, 50, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.42)';
    ctx.beginPath(); ctx.ellipse(650, 260, 55, 38, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.75)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(610, 225); ctx.quadraticCurveTo(730, 180, 860, 285);
    ctx.stroke();

    // 右壁・明滅ネオン看板 (闘 24H)
    const rightNeonOn = ((fc % 199) > 5);
    const rAlpha = rightNeonOn ? (0.86 + Math.cos(fc * 0.11) * 0.12) : 0.28;
    ctx.save();
    ctx.translate(744, 134);
    ctx.transform(1, -0.17, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(9, 13, 24, 0.9)';
    ctx.fillRect(-52, -26, 104, 50);
    ctx.strokeStyle = `rgba(34, 211, 238, ${rAlpha})`;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-50, -24, 100, 46);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.16 * rAlpha})`;
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(103, 232, 249, ${rAlpha})`;
    ctx.font = '900 18px "Black Ops One", "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('闘 24H', 0, 7);
    ctx.restore();
    ctx.restore();

    // 5. 街灯ボケ光（奥行きライトヘイロー：低負荷グラデーション）
    const lamps = [
        { x: 344, y: 122, color: '253, 224, 71', r: 58 },
        { x: 556, y: 122, color: '125, 211, 252', r: 56 },
        { x: 112, y: 92,  color: '251, 146, 60', r: 68 },
        { x: 788, y: 92,  color: '244, 114, 182', r: 66 }
    ];
    for (let i = 0; i < lamps.length; i++) {
        const lm = lamps[i];
        const bokehG = ctx.createRadialGradient(lm.x, lm.y, 2, lm.x, lm.y, lm.r);
        bokehG.addColorStop(0, `rgba(${lm.color}, 0.55)`);
        bokehG.addColorStop(0.35, `rgba(${lm.color}, 0.18)`);
        bokehG.addColorStop(1, `rgba(${lm.color}, 0)`);
        ctx.fillStyle = bokehG;
        ctx.beginPath();
        ctx.arc(lm.x, lm.y, lm.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // 6. 路地裏アスファルト路面＆ネオン反射
    const roadGrad = ctx.createLinearGradient(0, 355, 0, V_HEIGHT);
    roadGrad.addColorStop(0, '#1e293b');
    roadGrad.addColorStop(0.32, '#111827');
    roadGrad.addColorStop(1, '#070a12');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(0, 445); ctx.lineTo(340, 360); ctx.lineTo(560, 360); ctx.lineTo(V_WIDTH, 445);
    ctx.lineTo(V_WIDTH, V_HEIGHT); ctx.lineTo(0, V_HEIGHT);
    ctx.closePath(); ctx.fill();

    // 濡れた路面へのほのかなネオン反射
    ctx.fillStyle = `rgba(244, 63, 94, ${0.11 * lAlpha})`;
    ctx.beginPath(); ctx.ellipse(185, 428, 95, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(34, 211, 238, ${0.10 * rAlpha})`;
    ctx.beginPath(); ctx.ellipse(715, 428, 95, 16, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(65, GROUND_Y + 4); ctx.lineTo(835, GROUND_Y + 4);
    ctx.stroke();

    // 7. 低負荷・空気感ホコリ粒子
    for (let i = 0; i < AMBIENT_DUST_MOTES.length; i++) {
        const m = AMBIENT_DUST_MOTES[i];
        const mx = ((m.baseX + fc * m.vx + V_WIDTH * 10) % V_WIDTH);
        const my = m.baseY + Math.sin(fc * 0.025 + m.phase) * 9;
        ctx.fillStyle = m.tint;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSuperDarkBackdrop(ctx, superDark);
    ctx.restore();
}

function drawGymStage(ctx, camX, camY, superDark = 0) {
    ctx.save();
    ctx.translate(camX, camY);
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, 140);
    ceilGrad.addColorStop(0, '#05070b');
    ceilGrad.addColorStop(0.55, '#0b111e');
    ceilGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, V_WIDTH, 140);

    ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
    [150, 350, 550, 750].forEach(lx => {
        ctx.fillRect(lx - 42, 96, 84, 5);
    });

    const wallGrad = ctx.createLinearGradient(0, 140, 0, 375);
    wallGrad.addColorStop(0, '#1e293b');
    wallGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 140, V_WIDTH, 235);

    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.fillRect(720, 118, 120, 36);
    ctx.strokeRect(720, 118, 120, 36);
    ctx.fillStyle = '#ef4444';
    ctx.font = '900 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('20:31:33', 780, 142);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    [180, 290, 610, 710].forEach(rx => {
        ctx.beginPath(); ctx.moveTo(rx, 155); ctx.lineTo(rx, 375); ctx.stroke();
    });

    const floorGrad = ctx.createLinearGradient(0, 375, 0, V_HEIGHT);
    floorGrad.addColorStop(0, '#18181b');
    floorGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 375, V_WIDTH, V_HEIGHT - 375);
    drawSuperDarkBackdrop(ctx, superDark);
    ctx.restore();
}

function drawHospitalStage(ctx, camX, camY, superDark = 0) {
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;
    ctx.save();
    ctx.translate(camX, camY);

    // 1. 深夜の病院廊下・奥行き天井＆壁グラデーション
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 380);
    wallGrad.addColorStop(0, '#07111a');
    wallGrad.addColorStop(0.45, '#0f2230');
    wallGrad.addColorStop(1, '#152c3b');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, V_WIDTH, 385);

    // 2. 中央奥の廊下消失点と防火扉
    ctx.fillStyle = '#07121b';
    ctx.fillRect(340, 105, 220, 260);
    ctx.strokeStyle = '#1e3a4c';
    ctx.lineWidth = 2;
    ctx.strokeRect(340, 105, 220, 260);

    // 奥の非常口緑ランプ（EXIT）
    ctx.fillStyle = '#065f46';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.6;
    ctx.fillRect(422, 114, 56, 18);
    ctx.strokeRect(422, 114, 56, 18);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '900 10px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', 450, 127);

    // 奥の病棟ガラス両開きドア
    ctx.fillStyle = '#0c1f2e';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.2;
    ctx.fillRect(386, 162, 62, 198);
    ctx.strokeRect(386, 162, 62, 198);
    ctx.fillRect(452, 162, 62, 198);
    ctx.strokeRect(452, 162, 62, 198);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(396, 178, 42, 74);
    ctx.fillRect(462, 178, 42, 74);

    // 左右パース壁（白い医療パネル＋腰壁ミントグリーンライン）
    ctx.fillStyle = '#1a3342';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(340, 105); ctx.lineTo(340, 365); ctx.lineTo(0, 440);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#172e3c';
    ctx.beginPath();
    ctx.moveTo(V_WIDTH, 0); ctx.lineTo(560, 105); ctx.lineTo(560, 365); ctx.lineTo(V_WIDTH, 440);
    ctx.closePath(); ctx.fill();

    // 左右の手すり＆病室ドア（404号室 / ICU）
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 325); ctx.lineTo(340, 290);
    ctx.moveTo(V_WIDTH, 325); ctx.lineTo(560, 290);
    ctx.stroke();

    // 左壁：病室ドア「404」＋明滅するナースコール赤ランプ
    const callBlink = (fc % 56) < 28;
    ctx.fillStyle = '#0f202c';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(118, 128); ctx.lineTo(222, 150); ctx.lineTo(222, 392); ctx.lineTo(118, 414);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '900 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('404', 170, 186);

    const lampCol = callBlink ? 'rgba(239, 68, 68, 0.92)' : 'rgba(127, 29, 29, 0.45)';
    ctx.fillStyle = lampCol;
    ctx.beginPath(); ctx.arc(170, 130, 6.5, 0, Math.PI * 2); ctx.fill();
    if (callBlink) {
        const rg = ctx.createRadialGradient(170, 130, 2, 170, 130, 48);
        rg.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
        rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(170, 130, 48, 0, Math.PI * 2); ctx.fill();
    }

    // 右壁：病室ドア「ICU」＋青いモニター光
    ctx.fillStyle = '#0f202c';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(782, 128); ctx.lineTo(678, 150); ctx.lineTo(678, 392); ctx.lineTo(782, 414);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '900 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ICU', 730, 186);

    // 3. 天井の明滅する蛍光灯（1本だけジジッと不気味にチラつく）
    const tubeFlicker = ((fc % 167) < 5 || (fc % 167) === 9) ? 0.25 : 0.88;
    const tubes = [
        { x: 450, y: 42, w: 190, h: 7, a: 0.82 },
        { x: 450, y: 84, w: 130, h: 5, a: tubeFlicker },
        { x: 450, y: 112, w: 84, h: 4, a: 0.65 }
    ];
    tubes.forEach(tb => {
        ctx.fillStyle = `rgba(224, 242, 254, ${tb.a})`;
        ctx.fillRect(tb.x - tb.w * 0.5, tb.y, tb.w, tb.h);
        const lg = ctx.createRadialGradient(tb.x, tb.y + 4, 4, tb.x, tb.y + 4, tb.w * 0.65);
        lg.addColorStop(0, `rgba(186, 230, 253, ${0.22 * tb.a})`);
        lg.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(tb.x, tb.y + 4, tb.w * 0.65, 0, Math.PI * 2); ctx.fill();
    });

    // 4. 光沢のあるリノリウム病院床＋タイル目地
    const floorGrad = ctx.createLinearGradient(0, 360, 0, V_HEIGHT);
    floorGrad.addColorStop(0, '#162b38');
    floorGrad.addColorStop(0.45, '#0e1d27');
    floorGrad.addColorStop(1, '#070f16');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(0, 440); ctx.lineTo(340, 365); ctx.lineTo(560, 365); ctx.lineTo(V_WIDTH, 440);
    ctx.lineTo(V_WIDTH, V_HEIGHT); ctx.lineTo(0, V_HEIGHT);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
    ctx.lineWidth = 1.4;
    for (let tx = 140; tx <= 760; tx += 124) {
        ctx.beginPath();
        ctx.moveTo(450 + (tx - 450) * 0.36, 365);
        ctx.lineTo(tx, V_HEIGHT);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(65, GROUND_Y + 4); ctx.lineTo(835, GROUND_Y + 4);
    ctx.stroke();

    // 床面の蛍光灯・ナースコール反射
    ctx.fillStyle = `rgba(186, 230, 253, ${0.10 * tubeFlicker})`;
    ctx.beginPath(); ctx.ellipse(450, 422, 130, 16, 0, 0, Math.PI * 2); ctx.fill();
    if (callBlink) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
        ctx.beginPath(); ctx.ellipse(180, 434, 70, 14, 0, 0, Math.PI * 2); ctx.fill();
    }

    drawSuperDarkBackdrop(ctx, superDark);
    ctx.restore();
}

function drawLivehouseStage(ctx, camX, camY, superDark = 0) {
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;
    ctx.save();
    ctx.translate(camX, camY);

    // 1. 暗黒ライブハウス空間
    const bg = ctx.createLinearGradient(0, 0, 0, V_HEIGHT);
    bg.addColorStop(0, '#09030f');
    bg.addColorStop(0.6, '#180822');
    bg.addColorStop(1, '#09040c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

    // 2. 天井照明トラス
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 54); ctx.lineTo(V_WIDTH, 54);
    ctx.moveTo(0, 74); ctx.lineTo(V_WIDTH, 74);
    for (let x = 20; x < V_WIDTH; x += 44) {
        ctx.moveTo(x, 54); ctx.lineTo(x + 22, 74);
        ctx.moveTo(x + 22, 74); ctx.lineTo(x + 44, 54);
    }
    ctx.stroke();

    // 3. 巨大なマーシャル風アンプ壁（左右＋中央）
    const beatPulse = Math.abs(Math.sin(fc * 0.22));
    const ampStacks = [
        { x: 58, y: 150, w: 122, h: 225 },
        { x: 192, y: 185, w: 108, h: 190 },
        { x: 600, y: 185, w: 108, h: 190 },
        { x: 720, y: 150, w: 122, h: 225 }
    ];
    ampStacks.forEach((st, idx) => {
        ctx.fillStyle = '#141418';
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 2;
        ctx.fillRect(st.x, st.y, st.w, st.h);
        ctx.strokeRect(st.x, st.y, st.w, st.h);
        // 金ロゴプレート
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(st.x + 10, st.y + 10, st.w - 20, 16);
        // 振動するスピーカーコーン×4
        const spR = 17 + beatPulse * 1.8;
        const cols = [st.x + st.w * 0.29, st.x + st.w * 0.71];
        const rows = [st.y + 62, st.y + 120, st.y + 174].filter(ry => ry + 22 < st.y + st.h);
        rows.forEach(ry => {
            cols.forEach(cx => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = '#52525b';
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(cx, ry, spR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = idx % 2 === 0 ? 'rgba(244, 63, 94, 0.25)' : 'rgba(168, 85, 247, 0.25)';
                ctx.beginPath(); ctx.arc(cx, ry, spR * 0.42, 0, Math.PI * 2); ctx.fill();
            });
        });
    });

    // 中央奥のネオン「LIVE HELL」サイン
    ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
    ctx.beginPath(); ctx.ellipse(450, 200, 150, 56, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(344, 162, 212, 66);
    ctx.fillStyle = '#fda4af';
    ctx.font = '900 28px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LIVE STAGE', 450, 206);

    // 4. 揺れる赤・紫・シアンのスポットライト光束
    const beams = [
        { ox: 140, color: '244, 63, 94',  sway: Math.sin(fc * 0.032) * 160 },
        { ox: 450, color: '168, 85, 247', sway: Math.cos(fc * 0.028) * 180 },
        { ox: 760, color: '56, 189, 248', sway: Math.sin(fc * 0.036 + 1.5) * 160 }
    ];
    beams.forEach(bm => {
        const g = ctx.createLinearGradient(bm.ox, 70, bm.ox + bm.sway, 430);
        g.addColorStop(0, `rgba(${bm.color}, 0.36)`);
        g.addColorStop(0.75, `rgba(${bm.color}, 0.11)`);
        g.addColorStop(1, `rgba(${bm.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bm.ox - 12, 70);
        ctx.lineTo(bm.ox + 12, 70);
        ctx.lineTo(bm.ox + bm.sway + 95, 445);
        ctx.lineTo(bm.ox + bm.sway - 95, 445);
        ctx.closePath();
        ctx.fill();
    });

    // 5. ステージ床＆脈打つLEDイコライザーバー
    const stageFloor = ctx.createLinearGradient(0, 368, 0, V_HEIGHT);
    stageFloor.addColorStop(0, '#1f1629');
    stageFloor.addColorStop(0.4, '#110b17');
    stageFloor.addColorStop(1, '#07040a');
    ctx.fillStyle = stageFloor;
    ctx.fillRect(0, 368, V_WIDTH, V_HEIGHT - 368);

    const eqCount = 18;
    const eqW = 36;
    const eqStart = (V_WIDTH - eqCount * (eqW + 6)) * 0.5;
    for (let i = 0; i < eqCount; i++) {
        const lv = 0.25 + 0.75 * Math.abs(Math.sin(fc * 0.16 + i * 0.7));
        const h = 10 + lv * 34;
        const col = i % 3 === 0 ? 'rgba(244, 63, 94, 0.55)' : (i % 3 === 1 ? 'rgba(168, 85, 247, 0.55)' : 'rgba(56, 189, 248, 0.50)');
        ctx.fillStyle = col;
        ctx.fillRect(eqStart + i * (eqW + 6), 368 - h, eqW, h);
    }

    ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 370); ctx.lineTo(V_WIDTH, 370);
    ctx.stroke();

    drawSuperDarkBackdrop(ctx, superDark);
    ctx.restore();
}

function drawDesktopStage(ctx, camX, camY, superDark = 0) {
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;
    ctx.save();
    ctx.translate(camX, camY);

    // 1. 懐かしいレトロPCデスクトップ背景（暗めティールでキャラ視認性を確保）
    const deskGrad = ctx.createLinearGradient(0, 0, 0, V_HEIGHT);
    deskGrad.addColorStop(0, '#005b5b');
    deskGrad.addColorStop(0.75, '#006e6e');
    deskGrad.addColorStop(1, '#004242');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

    // 繊細なCRT走査線
    ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
    for (let y = 0; y < V_HEIGHT; y += 6) {
        ctx.fillRect(0, y, V_WIDTH, 2);
    }

    // 2. 左側のデスクトップアイコン列
    const icons = [
        { y: 108, label: 'ﾏｲｺﾝﾋﾟｭｰﾀ', col: '#93c5fd', sym: '💻' },
        { y: 178, label: 'ゴミ箱',     col: '#cbd5e1', sym: '🗑' },
        { y: 248, label: 'ERROR_98',   col: '#fca5a5', sym: '⚠' },
        { y: 318, label: '秘密ﾌｫﾙﾀﾞ',  col: '#fde047', sym: '📁' }
    ];
    icons.forEach(ic => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
        ctx.fillRect(24, ic.y - 16, 46, 36);
        ctx.strokeStyle = ic.col;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(24, ic.y - 16, 46, 36);
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ic.sym, 47, ic.y + 9);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9.5px "Noto Sans JP", sans-serif';
        ctx.fillText(ic.label, 47, ic.y + 32);
    });

    // 3. 背後のクラシックエラー窓装飾（控えめコントラストで視認性維持）
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#b4b8be';
    ctx.fillRect(548, 128, 290, 174);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.strokeRect(549, 129, 288, 172);
    ctx.fillStyle = '#000080';
    ctx.fillRect(554, 134, 278, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SYSTEM_ARENA_98.EXE', 562, 149);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(558, 162, 270, 130);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillText('C:\\BRAWL> run_fight.exe', 568, 184);
    ctx.fillText(`MEM: 640KB OK // FPS: 60`, 568, 206);
    ctx.fillText((fc % 40 < 20) ? 'STATUS: READY_' : 'STATUS: READY', 568, 228);
    ctx.restore();

    // 4. 足場（クラシックWin98立体タスクバーがそのまま戦闘フロア！）
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, GROUND_Y, V_WIDTH, V_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, GROUND_Y, V_WIDTH, 3);
    ctx.fillStyle = '#374151';
    ctx.fillRect(0, GROUND_Y + 3, V_WIDTH, 2);

    // 左端スタートボタン
    ctx.fillStyle = '#d1d5db';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2;
    ctx.fillRect(10, GROUND_Y + 10, 96, 36);
    ctx.strokeRect(10, GROUND_Y + 10, 96, 36);
    ctx.fillStyle = '#111827';
    ctx.font = '900 14px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🪟 スタート', 58, GROUND_Y + 33);

    // タスクバー右端時計
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 1.6;
    ctx.fillRect(V_WIDTH - 102, GROUND_Y + 10, 90, 36);
    ctx.strokeRect(V_WIDTH - 102, GROUND_Y + 10, 90, 36);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('00:98', V_WIDTH - 57, GROUND_Y + 32);

    drawSuperDarkBackdrop(ctx, superDark);
    ctx.restore();
}

function drawBattleStage(ctx, stageId, camX, camY, superDark = 0) {
    if (stageId === 'gym') return drawGymStage(ctx, camX, camY, superDark);
    if (stageId === 'hospital') return drawHospitalStage(ctx, camX, camY, superDark);
    if (stageId === 'livehouse') return drawLivehouseStage(ctx, camX, camY, superDark);
    if (stageId === 'desktop') return drawDesktopStage(ctx, camX, camY, superDark);
    return drawAlleyStage(ctx, camX, camY, superDark);
}

function drawRoundedLimb(ctx, x1, y1, x2, y2, r1, r2, fillStyle, strokeStyle = null) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.1) return;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x1, y1, r1, ang + Math.PI * 0.5, ang + Math.PI * 1.5, false);
    ctx.arc(x2, y2, r2, ang - Math.PI * 0.5, ang + Math.PI * 0.5, false);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 1.4;
        ctx.stroke();
    }
    ctx.restore();
}

let _denimTileCanvas = null;
let _denimPatternCache = null;
let _denimPatternCtx = null;

function getDenimWeavePattern(ctx) {
    if (!ctx || typeof ctx.createPattern !== 'function' || typeof document === 'undefined') return null;
    if (!_denimTileCanvas) {
        const tile = document.createElement('canvas');
        if (!tile || typeof tile.getContext !== 'function') return null;
        tile.width = 12;
        tile.height = 12;
        const tctx = tile.getContext('2d');
        if (!tctx || typeof tctx.stroke !== 'function') return null;
        tctx.clearRect(0, 0, 12, 12);
        tctx.strokeStyle = 'rgba(186, 220, 255, 0.11)';
        tctx.lineWidth = 1;
        tctx.beginPath();
        for (let d = -12; d <= 24; d += 3) {
            tctx.moveTo(d, 0);
            tctx.lineTo(d - 12, 12);
        }
        tctx.stroke();
        tctx.strokeStyle = 'rgba(8, 16, 32, 0.20)';
        tctx.beginPath();
        for (let d = -10.5; d <= 24; d += 3) {
            tctx.moveTo(d, 0);
            tctx.lineTo(d - 12, 12);
        }
        tctx.stroke();
        _denimTileCanvas = tile;
    }
    if (_denimPatternCtx !== ctx || !_denimPatternCache) {
        try {
            _denimPatternCache = ctx.createPattern(_denimTileCanvas, 'repeat');
            _denimPatternCtx = ctx;
        } catch (_) {
            return null;
        }
    }
    return _denimPatternCache;
}

function drawDenimLimbSegment(ctx, x1, y1, x2, y2, r1, r2, isFront, pattern) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.1) return;
    const ang = Math.atan2(dy, dx);
    const traceSeg = () => {
        ctx.beginPath();
        ctx.arc(x1, y1, r1, ang + Math.PI * 0.5, ang + Math.PI * 1.5, false);
        ctx.arc(x2, y2, r2, ang - Math.PI * 0.5, ang + Math.PI * 0.5, false);
        ctx.closePath();
    };

    ctx.save();
    traceSeg();
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, isFront ? '#1e3a5f' : '#162c4a');
    grad.addColorStop(0.55, isFront ? '#1a3354' : '#12243e');
    grad.addColorStop(1, '#102138');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    traceSeg();
    ctx.clip();
    const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
    const nx = -dy / len, ny = dx / len;
    const washGrad = ctx.createRadialGradient(mx + nx * r1 * 0.35, my + ny * r1 * 0.35, 1, mx, my, Math.max(len * 0.62, r1 * 1.6));
    washGrad.addColorStop(0, isFront ? 'rgba(74, 120, 168, 0.72)' : 'rgba(74, 120, 168, 0.45)');
    washGrad.addColorStop(1, 'rgba(74, 120, 168, 0)');
    ctx.fillStyle = washGrad;
    ctx.fillRect(Math.min(x1, x2) - r1 - 4, Math.min(y1, y2) - r1 - 4, Math.abs(dx) + r1 * 2 + 8, Math.abs(dy) + r1 * 2 + 8);

    if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(Math.min(x1, x2) - r1 - 4, Math.min(y1, y2) - r1 - 4, Math.abs(dx) + r1 * 2 + 8, Math.abs(dy) + r1 * 2 + 8);
    }
    ctx.restore();

    traceSeg();
    ctx.strokeStyle = '#0d1b2e';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
}

function drawRyujiDenimSleeve(ctx, sx, sy, ex, ey, hx, hy, rS, rE, rW, isNear) {
    const pattern = getDenimWeavePattern(ctx);
    drawDenimLimbSegment(ctx, sx, sy, ex, ey, rS, rE, isNear, pattern);
    drawDenimLimbSegment(ctx, ex, ey, hx, hy, rE, rW, isNear, pattern);

    // Elbow fold creases (肘の折りジワ)
    const elbowAng = Math.atan2(hy - sy, hx - sx);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(elbowAng);
    ctx.strokeStyle = '#0b1729';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -3.5); ctx.quadraticCurveTo(0, -1, 4.5, -4);
    ctx.moveTo(-4.5, 1.5); ctx.quadraticCurveTo(0, 4, 4, 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 174, 224, 0.42)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.5, -1.8); ctx.quadraticCurveTo(0, 0.5, 3.8, -2);
    ctx.stroke();
    ctx.restore();

    // Buttoned denim cuff & wrist fold (袖口カフス＆ボタン)
    const wristAng = Math.atan2(hy - ey, hx - ex);
    ctx.save();
    ctx.translate(hx - Math.cos(wristAng) * 5.5, hy - Math.sin(wristAng) * 5.5);
    ctx.rotate(wristAng);
    ctx.fillStyle = isNear ? '#23456e' : '#1b385a';
    ctx.strokeStyle = '#0d1b2e';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(-3.8, -rW - 0.6, 6.8, (rW + 0.6) * 2, 2);
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 0.85;
    ctx.setLineDash([2, 1.5]);
    ctx.beginPath(); ctx.moveTo(-1.2, -rW); ctx.lineTo(-1.2, rW); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.arc(0.4, -rW * 0.45, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -rW * 0.45 - 0.45, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Sculpted sun-tanned bare brawler fist (curled fingers + thumb + knuckle ridges)
    const fistR = isNear ? 10.2 : 9.4;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(wristAng);
    const fGrad = ctx.createRadialGradient(-fistR * 0.25, -fistR * 0.3, 1.2, 0, 0, fistR * 1.1);
    fGrad.addColorStop(0, '#eab388');
    fGrad.addColorStop(0.6, '#c48153');
    fGrad.addColorStop(1, '#854c29');
    ctx.fillStyle = fGrad;
    ctx.beginPath(); ctx.ellipse(0, 0, fistR * 1.04, fistR * 0.88, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(78, 34, 14, 0.72)';
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // Curled finger grooves along knuckle edge
    ctx.strokeStyle = 'rgba(72, 28, 10, 0.75)';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    for (let fi = -1; fi <= 1; fi++) {
        ctx.beginPath();
        ctx.moveTo(fistR * 0.12, fi * (fistR * 0.34) - fistR * 0.14);
        ctx.lineTo(fistR * 0.78, fi * (fistR * 0.32) - fistR * 0.12);
        ctx.stroke();
    }

    // Wrapped thumb fold
    ctx.fillStyle = '#d49062';
    ctx.beginPath();
    ctx.ellipse(-fistR * 0.05, fistR * 0.50, fistR * 0.56, fistR * 0.30, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 28, 10, 0.70)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
}

function drawRyujiJeansAndBoot(ctx, hx, hy, kx, ky, fx, fy, isFront) {
    const pattern = getDenimWeavePattern(ctx);
    drawDenimLimbSegment(ctx, hx, hy, kx, ky, 15.2, 12.2, isFront, pattern);
    drawDenimLimbSegment(ctx, kx, ky, fx, fy, 12.2, 9.8, isFront, pattern);

    // Denim gold outseam stitch + knee whiskers (膝のシワ)
    ctx.save();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 0.95;
    ctx.setLineDash([2.8, 2.0]);
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy + 4); ctx.lineTo(kx - 5, ky); ctx.lineTo(fx - 4, fy - 12);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(9, 17, 30, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx - 7, ky - 3.5); ctx.quadraticCurveTo(kx + 1, ky - 1, kx + 7.5, ky - 4.2);
    ctx.moveTo(kx - 6.5, ky + 1.5); ctx.quadraticCurveTo(kx + 1.5, ky + 3.8, kx + 7, ky + 0.8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(130, 178, 228, 0.42)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(kx - 6, ky - 1.2); ctx.quadraticCurveTo(kx + 1, ky + 1.2, kx + 6.8, ky - 1.6);
    ctx.stroke();

    // Cuffed jeans ankle hem
    ctx.fillStyle = isFront ? '#254773' : '#1b3556';
    ctx.strokeStyle = '#0d1b2e';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(fx - 8.5, fy - 15, 17.5, 4.8, 1.5);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(fx - 7.5, fy - 13); ctx.lineTo(fx + 8, fy - 13); ctx.stroke();

    // Heavy Dark-Brown Lace-Up Leather Boot (ダークブラウンの編み上げ革ブーツ)
    const bootGrad = ctx.createLinearGradient(fx - 9, fy - 12, fx + 19, fy + 4);
    bootGrad.addColorStop(0, '#4a2713');
    bootGrad.addColorStop(0.55, '#63371e');
    bootGrad.addColorStop(1, '#261208');
    ctx.fillStyle = bootGrad;
    ctx.beginPath();
    ctx.moveTo(fx - 9, fy - 12);
    ctx.lineTo(fx + 6.5, fy - 12);
    ctx.lineTo(fx + 7.5, fy - 5);
    ctx.quadraticCurveTo(fx + 19.5, fy - 4.5, fx + 19, fy + 2.5);
    ctx.lineTo(fx - 9.5, fy + 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#120804';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Lugged sole & welt stitch
    ctx.fillStyle = '#120b08';
    ctx.beginPath(); ctx.roundRect(fx - 10.5, fy + 2.0, 30.2, 4.4, 1.5); ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([2.2, 1.5]);
    ctx.beginPath(); ctx.moveTo(fx - 9, fy + 2.0); ctx.lineTo(fx + 18.5, fy + 2.0); ctx.stroke();
    ctx.setLineDash([]);

    // Crisscross tan laces & metal eyelets
    ctx.strokeStyle = '#d6c3b0';
    ctx.lineWidth = 1.0;
    for (let li = 0; li < 4; li++) {
        const ly = fy - 10.5 + li * 2.3;
        ctx.beginPath();
        ctx.moveTo(fx + 1.2, ly);
        ctx.lineTo(fx + 5.8, ly);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(fx + 0.8, ly - 0.5, 1.0, 1.0);
        ctx.fillRect(fx + 5.4, ly - 0.5, 1.0, 1.0);
    }
    ctx.restore();
}

function solveIK(x1, y1, x2, y2, l1, l2, bendDir = 1, limbType = 'arm') {
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.max(1, Math.min(l1 + l2 - 0.5, Math.hypot(dx, dy)));
    const baseAng = Math.atan2(dy, dx);
    const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
    const angleA = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const jx1 = x1 + Math.cos(baseAng + angleA) * l1;
    const jy1 = y1 + Math.sin(baseAng + angleA) * l1;
    const jx2 = x1 + Math.cos(baseAng - angleA) * l1;
    const jy2 = y1 + Math.sin(baseAng - angleA) * l1;
    if (limbType === 'arm') return (jy1 >= jy2) ? { jx: jx1, jy: jy1 } : { jx: jx2, jy: jy2 };
    if (limbType === 'leg') return (jx1 >= jx2) ? { jx: jx1, jy: jy1 } : { jx: jx2, jy: jy2 };
    return bendDir >= 0 ? { jx: jx1, jy: jy1 } : { jx: jx2, jy: jy2 };
}

function drawRealisticGlove(ctx, x, y, angle = 0, scale = 1, hasLogo = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.roundRect(-14, -7, 10, 14, 3); ctx.fill();
    const gGrad = ctx.createRadialGradient(2, -4, 2, 2, 0, 18);
    gGrad.addColorStop(0, '#f87171');
    gGrad.addColorStop(0.35, '#dc2626');
    gGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = gGrad;
    ctx.beginPath(); ctx.ellipse(2, 0, 15, 12.5, 0, 0, Math.PI * 2); ctx.fill();
    if (hasLogo) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(3, -3, 5, 3, -0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}

function drawRoosterHead(ctx, x, y, scale = 1, beakOpen = 0.25) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const neckFeatherGrad = ctx.createLinearGradient(0, -16, 0, 30);
    neckFeatherGrad.addColorStop(0, '#ffffff');
    neckFeatherGrad.addColorStop(0.55, '#f1f5f9');
    neckFeatherGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = neckFeatherGrad;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-21, -8);
    ctx.quadraticCurveTo(-30, 8, -28, 25);
    ctx.lineTo(-17, 17);
    ctx.lineTo(-12, 28);
    ctx.lineTo(-4, 19);
    ctx.lineTo(2, 30);
    ctx.lineTo(9, 19);
    ctx.lineTo(17, 27);
    ctx.lineTo(20, 16);
    ctx.lineTo(28, 22);
    ctx.quadraticCurveTo(26, 5, 19, -8);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-17, -6); ctx.lineTo(-21, 14); ctx.lineTo(-11, 9);
    ctx.lineTo(-6, 18); ctx.lineTo(1, 10); ctx.lineTo(8, 18);
    ctx.lineTo(13, 9); ctx.lineTo(20, 13); ctx.lineTo(16, -6);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    const combGrad = ctx.createRadialGradient(6, -46, 2, 4, -44, 16);
    combGrad.addColorStop(0, '#f87171');
    combGrad.addColorStop(0.5, '#dc2626');
    combGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = combGrad;
    ctx.beginPath();
    ctx.arc(-5, -46, 8.5, 0, Math.PI * 2);
    ctx.arc(5, -49, 9.5, 0, Math.PI * 2);
    ctx.arc(15, -44, 8, 0, Math.PI * 2);
    ctx.fill();

    const headGrad = ctx.createRadialGradient(4, -26, 3, 0, -23, 24);
    headGrad.addColorStop(0, '#ffffff');
    headGrad.addColorStop(0.65, '#f8fafc');
    headGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(-19, -28);
    ctx.quadraticCurveTo(-21, -44, 0, -44);
    ctx.quadraticCurveTo(20, -44, 20, -24);
    ctx.quadraticCurveTo(21, -10, 8, -5);
    ctx.quadraticCurveTo(-8, -4, -18, -14);
    ctx.closePath(); ctx.fill();

    const facePatchGrad = ctx.createRadialGradient(9, -24, 2, 8, -22, 13);
    facePatchGrad.addColorStop(0, '#ef4444');
    facePatchGrad.addColorStop(0.7, '#b91c1c');
    facePatchGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
    ctx.fillStyle = facePatchGrad;
    ctx.beginPath(); ctx.ellipse(9, -23, 11, 9, -0.1, 0, Math.PI * 2); ctx.fill();

    if (beakOpen > 0.15) {
        ctx.fillStyle = '#450a0a';
        ctx.beginPath();
        ctx.moveTo(14, -25); ctx.lineTo(31, -21 - beakOpen * 4);
        ctx.lineTo(29, -15 + beakOpen * 8); ctx.lineTo(13, -15);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(15, -18); ctx.quadraticCurveTo(23, -19, 27, -15 + beakOpen * 4);
        ctx.lineTo(15, -15); ctx.closePath(); ctx.fill();
    }

    const uBeakGrad = ctx.createLinearGradient(14, -31, 36, -19);
    uBeakGrad.addColorStop(0, '#fde047');
    uBeakGrad.addColorStop(0.55, '#f59e0b');
    uBeakGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = uBeakGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(14, -30);
    ctx.quadraticCurveTo(27, -30 - beakOpen * 4, 38, -22 - beakOpen * 6);
    ctx.lineTo(14, -20);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#78350f';
    ctx.beginPath(); ctx.ellipse(21, -25 - beakOpen * 1.5, 2.2, 1, -0.2, 0, Math.PI * 2); ctx.fill();

    const lBeakGrad = ctx.createLinearGradient(13, -20, 32, -10);
    lBeakGrad.addColorStop(0, '#f59e0b');
    lBeakGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = lBeakGrad;
    ctx.beginPath();
    ctx.moveTo(14, -20);
    ctx.lineTo(33, -15 + beakOpen * 10);
    ctx.quadraticCurveTo(22, -10 + beakOpen * 8, 12, -13);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    const wattleGrad = ctx.createRadialGradient(10, -5, 1, 10, -2, 16);
    wattleGrad.addColorStop(0, '#f87171');
    wattleGrad.addColorStop(0.45, '#dc2626');
    wattleGrad.addColorStop(0.85, '#991b1b');
    wattleGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = wattleGrad;
    ctx.beginPath();
    ctx.moveTo(6, -13);
    ctx.bezierCurveTo(0, -2, 2, 12, 10, 13);
    ctx.bezierCurveTo(17, 13, 20, -1, 15, -13);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(15, -2, 5.5, 11, 0.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(8, -26.5, 4.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath(); ctx.arc(8.3, -26.5, 3.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(8.6, -26.5, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(7.5, -27.7, 1.0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(2, -31.5); ctx.lineTo(14, -28.5); ctx.stroke();

    const capGrad = ctx.createLinearGradient(-20, -52, 20, -30);
    capGrad.addColorStop(0, '#27272a');
    capGrad.addColorStop(0.5, '#09090b');
    capGrad.addColorStop(1, '#000000');
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-20, -32);
    ctx.quadraticCurveTo(-20, -51, 1, -51);
    ctx.quadraticCurveTo(19, -51, 20, -33);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-19, -34);
    ctx.quadraticCurveTo(10, -38, 31, -31);
    ctx.quadraticCurveTo(14, -29, -19, -31);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('龍鳥', 3, -37.5);
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawHeavyBarbell(ctx, x, y, angle = 0, scale = 1, bend = 0.3) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const shaftGrad = ctx.createLinearGradient(0, -6, 0, 8);
    shaftGrad.addColorStop(0, '#f8fafc');
    shaftGrad.addColorStop(0.5, '#94a3b8');
    shaftGrad.addColorStop(1, '#334155');
    ctx.strokeStyle = shaftGrad;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-114, bend * 12);
    ctx.quadraticCurveTo(0, -bend * 7, 114, bend * 12);
    ctx.stroke();

    const drawPlateStack = (sideDir) => {
        const baseX = sideDir * 76, baseY = bend * 8.5;
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.fillRect(baseX - sideDir * 10 - 3, baseY - 9, 6, 18);
        ctx.strokeRect(baseX - sideDir * 10 - 3, baseY - 9, 6, 18);

        [0, 1, 2].forEach((idx) => {
            const px = baseX + sideDir * (idx * 11.5);
            const py = baseY + idx * bend * 1.5;
            const h = 68 - idx * 8, w = 10.5;
            const pGrad = ctx.createLinearGradient(px - w / 2, py - h / 2, px + w / 2, py + h / 2);
            pGrad.addColorStop(0, '#3f3f46');
            pGrad.addColorStop(0.3, '#18181b');
            pGrad.addColorStop(0.75, '#09090b');
            pGrad.addColorStop(1, '#27272a');
            ctx.fillStyle = pGrad;
            ctx.strokeStyle = '#52525b';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(px - w / 2, py - h / 2, w, h, 3); ctx.fill(); ctx.stroke();

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px - w / 2 + 2, py - h / 2 + 4);
            ctx.lineTo(px - w / 2 + 2, py + h / 2 - 4);
            ctx.stroke();
        });

        const tipX = baseX + sideDir * 35, tipY = baseY + bend * 4.5;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.4;
        ctx.fillRect(tipX - 4, tipY - 5.5, 8, 11);
        ctx.strokeRect(tipX - 4, tipY - 5.5, 8, 11);
    };
    drawPlateStack(-1);
    drawPlateStack(1);
    ctx.restore();
}

function drawNurseHead(ctx, x, y, scale = 1, isHit = false, isAttacking = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const bunGrad = ctx.createRadialGradient(-22, -26, 2, -22, -24, 16);
    bunGrad.addColorStop(0, '#312e81');
    bunGrad.addColorStop(0.5, '#0f172a');
    bunGrad.addColorStop(1, '#020617');
    ctx.fillStyle = bunGrad;
    ctx.beginPath(); ctx.arc(-21, -24, 14, 0, Math.PI * 2); ctx.fill();

    const neckGrad = ctx.createLinearGradient(-10, -4, 12, 24);
    neckGrad.addColorStop(0, '#e2b195');
    neckGrad.addColorStop(0.45, '#fde4d2');
    neckGrad.addColorStop(1, '#c58c6d');
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.moveTo(-9, -2); ctx.lineTo(9, -2); ctx.lineTo(12, 24); ctx.lineTo(-11, 24);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#ecc0a6';
    ctx.beginPath(); ctx.ellipse(-19, -20, 4.5, 8.5, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(-18, -12, 2, 0, Math.PI * 2); ctx.fill();

    const fGrad = ctx.createRadialGradient(5, -24, 3, 0, -22, 34);
    fGrad.addColorStop(0, '#fff5ed');
    fGrad.addColorStop(0.55, '#fde0cb');
    fGrad.addColorStop(0.88, '#e5b598');
    fGrad.addColorStop(1, '#b88263');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(-19, -34);
    ctx.quadraticCurveTo(-20, -52, 0, -52);
    ctx.quadraticCurveTo(21, -52, 20, -32);
    ctx.lineTo(18, -14);
    ctx.quadraticCurveTo(16, 1, 5, 8);
    ctx.lineTo(-2, 8);
    ctx.quadraticCurveTo(-15, 2, -19, -14);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
    ctx.beginPath();
    ctx.ellipse(-6, -15, 5.5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(12, -15, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    [-4.5, 10.5].forEach((ex, idx) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, -23.5, 4.4, isHit ? 3.8 : 2.7, idx === 0 ? 0.05 : -0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4c0519';
        ctx.beginPath(); ctx.arc(ex + 0.5, -23.5, 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(ex + 0.5, -23.5, 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 0.5, -24.6, 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ex - 4.8, -24.5);
        ctx.quadraticCurveTo(ex, -27.2, ex + 4.8, -24.2);
        ctx.stroke();
    });

    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -29.5); ctx.quadraticCurveTo(-5, -31.5, -0.5, -28.5);
    ctx.moveTo(16, -29.5); ctx.quadraticCurveTo(11, -31.5, 6, -28.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(161, 106, 77, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(3.5, -23); ctx.lineTo(6.2, -13.5); ctx.lineTo(2.5, -12);
    ctx.stroke();

    if (isAttacking || isHit) {
        ctx.fillStyle = '#881337';
        ctx.beginPath(); ctx.ellipse(4, -5.5, 5.5, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0.5, -8, 7, 2);
    } else {
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.moveTo(-1.5, -5.5); ctx.quadraticCurveTo(4, -8.5, 9.5, -5.5);
        ctx.quadraticCurveTo(4, -2, -1.5, -5.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(2, -5.2, 4, 1);
    }

    const hairGrad = ctx.createLinearGradient(0, -54, 0, 8);
    hairGrad.addColorStop(0, '#1e1b4b');
    hairGrad.addColorStop(0.5, '#0f172a');
    hairGrad.addColorStop(1, '#020617');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-20, -26);
    ctx.quadraticCurveTo(-22, -54, 0, -53);
    ctx.quadraticCurveTo(22, -54, 21, -27);
    ctx.quadraticCurveTo(12, -39, 1, -35);
    ctx.quadraticCurveTo(-10, -40, -20, -26);
    ctx.closePath(); ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-19, -28);
    ctx.quadraticCurveTo(-23, -8, -16, 10);
    ctx.quadraticCurveTo(-13, -4, -15, -24);
    ctx.closePath(); ctx.fill();

    const capGrad = ctx.createLinearGradient(-18, -58, 18, -40);
    capGrad.addColorStop(0, '#ffffff');
    capGrad.addColorStop(0.7, '#f1f5f9');
    capGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-17, -41); ctx.lineTo(18, -41);
    ctx.lineTo(14, -57); ctx.lineTo(-12, -57);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, -53.5, 3.2, 9);
    ctx.fillRect(-2.9, -50.6, 9, 3.2);
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawIVPoleWeapon(ctx, x, y, angle = 0, scale = 1, swing = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const poleGrad = ctx.createLinearGradient(-4, 0, 4, 0);
    poleGrad.addColorStop(0, '#64748b');
    poleGrad.addColorStop(0.45, '#f8fafc');
    poleGrad.addColorStop(1, '#334155');
    ctx.fillStyle = poleGrad;
    ctx.fillRect(-3, -95, 6, 172);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-5, -18, 10, 8);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, -88);
    ctx.quadraticCurveTo(-10, -102, 0, -92);
    ctx.quadraticCurveTo(10, -102, 22, -88);
    ctx.stroke();

    ctx.save();
    ctx.translate(16, -86);
    ctx.rotate(swing * 0.25);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-11, 0, 22, 34, 5); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(14, 165, 233, 0.78)';
    ctx.beginPath(); ctx.roundRect(-9, 9, 18, 23, 3); ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    [13, 18, 23, 28].forEach(ly => { ctx.moveTo(-6, ly); ctx.lineTo(2, ly); });
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-2, 34, 4, 7);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 41); ctx.quadraticCurveTo(-18, 56, -14, 74);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 76); ctx.lineTo(0, 70); ctx.lineTo(26, 76);
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    [-24, 0, 24].forEach(wx => {
        ctx.beginPath(); ctx.arc(wx, 81, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
}

function drawMedicalSyringe(ctx, x, y, angle = 0, scale = 1, liquidColor = '#10b981') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-42, -3.5, 18, 7);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-45, -11, 5, 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-25, -15, 4, 30);

    const barGrad = ctx.createLinearGradient(0, -10, 0, 10);
    barGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    barGrad.addColorStop(0.5, 'rgba(226, 232, 240, 0.75)');
    barGrad.addColorStop(1, 'rgba(148, 163, 184, 0.9)');
    ctx.fillStyle = barGrad;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-22, -10, 48, 20, 3); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-15, -8.5, 5, 17);
    ctx.fillStyle = liquidColor;
    ctx.fillRect(-10, -8, 34, 16);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let mx = -6; mx <= 20; mx += 5) { ctx.moveTo(mx, -10); ctx.lineTo(mx, -4); }
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(26, -4, 6, 8);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(64, 0); ctx.stroke();
    ctx.restore();
}

function drawGhostHead(ctx, x, y, scale = 1, isAttacking = false, time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-7, -4, 14, 20);
    const faceGrad = ctx.createRadialGradient(2, -22, 2, 0, -22, 22);
    faceGrad.addColorStop(0, '#e2e8f0');
    faceGrad.addColorStop(0.7, '#cbd5e1');
    faceGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.ellipse(0, -22, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    const hairGrad = ctx.createLinearGradient(0, -50, 0, 38);
    hairGrad.addColorStop(0, '#18181b');
    hairGrad.addColorStop(0.3, '#09090b');
    hairGrad.addColorStop(1, '#000000');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -32);
    ctx.quadraticCurveTo(0, -52, 22, -32);
    ctx.lineTo(26, 36);
    ctx.lineTo(18, 26);
    ctx.lineTo(12, 38);
    ctx.lineTo(4, 28);
    ctx.lineTo(-3, 39);
    ctx.lineTo(-11, 27);
    ctx.lineTo(-18, 38);
    ctx.lineTo(-25, 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef2f2';
    ctx.beginPath();
    ctx.arc(8, -23, isAttacking ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(8.5, -23, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(8.5, -23, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(185, 28, 28, 0.9)';
    ctx.fillRect(7, -18, 2.5, 18);
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawPoltergeistTV(ctx, x, y, angle = 0, scale = 1, time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -36); ctx.lineTo(0, -22); ctx.lineTo(16, -38);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-26, -22, 52, 44, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = (time % 4 < 2) ? '#e2e8f0' : '#64748b';
    ctx.fillRect(-20, -16, 34, 32);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(17, -14, 5, 12);

    ctx.fillStyle = 'rgba(185, 28, 28, 0.85)';
    ctx.beginPath();
    ctx.arc(-4, -2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawPoltergeistKnife(ctx, x, y, angle = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-20, -3.5, 14, 7);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-7, -5.5, 2.5, 11);

    const bladeGrad = ctx.createLinearGradient(-6, -5, 24, 5);
    bladeGrad.addColorStop(0, '#f8fafc');
    bladeGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(24, 0);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(8, -2.5);
    ctx.lineTo(24, 0);
    ctx.lineTo(8, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawCentaurHumanHead(ctx, x, y, scale = 1, isHit = false, isAttacking = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const neckGrad = ctx.createLinearGradient(-12, -4, 14, 26);
    neckGrad.addColorStop(0, '#f8ebe3');
    neckGrad.addColorStop(0.5, '#fdf7f2');
    neckGrad.addColorStop(1, '#dec6b8');
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -2); ctx.lineTo(12, -2); ctx.lineTo(15, 25); ctx.lineTo(-14, 25);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#f1ddd1';
    ctx.beginPath(); ctx.ellipse(-21, -20, 5.5, 10, -0.08, 0, Math.PI * 2); ctx.fill();

    const faceGrad = ctx.createRadialGradient(4, -24, 3, 0, -20, 36);
    faceGrad.addColorStop(0, '#ffffff');
    faceGrad.addColorStop(0.55, '#f8ebe3');
    faceGrad.addColorStop(1, '#d8beb0');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -35);
    ctx.quadraticCurveTo(-22, -54, 0, -54);
    ctx.quadraticCurveTo(22, -54, 22, -33);
    ctx.lineTo(20, -11);
    ctx.quadraticCurveTo(18, 4, 5, 10);
    ctx.lineTo(-4, 10);
    ctx.quadraticCurveTo(-18, 4, -21, -13);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = 'rgba(71, 85, 105, 0.26)';
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    ctx.quadraticCurveTo(-16, 4, -4, 10);
    ctx.lineTo(6, 10);
    ctx.quadraticCurveTo(18, 4, 19, -12);
    ctx.quadraticCurveTo(12, -2, 2, -1);
    ctx.quadraticCurveTo(-10, -2, -18, -12);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = 'rgba(51, 65, 85, 0.35)';
    ctx.beginPath(); ctx.ellipse(3.5, -6.5, 9.5, 3.2, 0, Math.PI, 0); ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-5, -24, 4.2, isHit ? 3.8 : 2.5, 0.05, 0, Math.PI * 2);
    ctx.ellipse(11, -24, 4.2, isHit ? 3.8 : 2.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-4.5, -24, 2.1, 0, Math.PI * 2);
    ctx.arc(11.5, -24, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, -30); ctx.lineTo(-1, -28);
    ctx.moveTo(18, -30); ctx.lineTo(6, -28);
    ctx.stroke();

    ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-12.5, -28.5, 13, 9, 2);
    ctx.roundRect(4.5, -28.5, 13, 9, 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.5, -25); ctx.lineTo(4.5, -25);
    ctx.moveTo(-12.5, -25); ctx.lineTo(-21, -22);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 118, 102, 0.7)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(3.5, -24); ctx.lineTo(6.5, -13); ctx.lineTo(2, -12);
    ctx.stroke();

    if (isAttacking || isHit) {
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); ctx.roundRect(-3, -5.5, 13, 7, 3); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.5, -5, 10, 2.5);
    } else {
        ctx.strokeStyle = '#64473a';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-3, -3.5); ctx.quadraticCurveTo(3.5, -5, 10, -3.5); ctx.stroke();
    }

    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-21, -31);
    ctx.quadraticCurveTo(-24, -57, 0, -56);
    ctx.quadraticCurveTo(24, -57, 22, -31);
    ctx.quadraticCurveTo(14, -44, 1, -41);
    ctx.quadraticCurveTo(-11, -44, -21, -31);
    ctx.closePath(); ctx.fill();
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawStampedeRacehorse(ctx, x, y, scale = 1, saddleNum = 7, coatColor = '#9a3412', saddleColor = '#16a34a', phase = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const gallop = Math.sin(phase);

    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.moveTo(-42, -38);
    ctx.quadraticCurveTo(-78, -48 + gallop * 8, -86, -22);
    ctx.quadraticCurveTo(-64, -20, -42, -30);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = coatColor;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-32, -18); ctx.lineTo(-54 - gallop * 18, 16);
    ctx.moveTo(-24, -18); ctx.lineTo(-38 + gallop * 16, 18);
    ctx.moveTo(26, -18); ctx.lineTo(54 + gallop * 20, 10);
    ctx.moveTo(32, -18); ctx.lineTo(42 - gallop * 16, 18);
    ctx.stroke();

    const bodyGrad = ctx.createLinearGradient(-45, -48, 40, -10);
    bodyGrad.addColorStop(0, coatColor);
    bodyGrad.addColorStop(0.5, '#b45309');
    bodyGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath(); ctx.ellipse(-2, -30, 44, 20, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = saddleColor;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-18, -44, 30, 22, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(saddleNum), -3, -28);

    ctx.fillStyle = coatColor;
    ctx.beginPath();
    ctx.moveTo(22, -40); ctx.lineTo(48, -68); ctx.lineTo(68, -54);
    ctx.lineTo(58, -42); ctx.lineTo(42, -46); ctx.lineTo(34, -18);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(52, -58, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
}

function drawGrannyHead(ctx, x, y, scale = 1, isHit = false, mouthOpen = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const hairGrad = ctx.createRadialGradient(0, -34, 6, 0, -34, 48);
    hairGrad.addColorStop(0, '#94a3b8');
    hairGrad.addColorStop(0.55, '#475569');
    hairGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = hairGrad;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const spikes = 22;
    for (let i = 0; i <= spikes; i++) {
        const ang = Math.PI * 0.72 + (i / spikes) * Math.PI * 1.65;
        const rad = (i % 2 === 0 ? 46 : 33) + Math.sin(i * 3.1) * 5;
        const hx = -2 + Math.cos(ang) * rad;
        const hy = -28 + Math.sin(ang) * (rad * 0.92);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#dfc1ab';
    ctx.beginPath(); ctx.ellipse(2, 8, 17, 13, 0, 0, Math.PI * 2); ctx.fill();

    const faceGrad = ctx.createRadialGradient(4, -20, 4, 0, -16, 34);
    faceGrad.addColorStop(0, '#f5e1d2');
    faceGrad.addColorStop(0.6, '#e2c2ab');
    faceGrad.addColorStop(1, '#b59177');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -30);
    ctx.quadraticCurveTo(-22, -46, 0, -46);
    ctx.quadraticCurveTo(22, -46, 22, -28);
    ctx.quadraticCurveTo(27, -12, 23, 2);
    ctx.quadraticCurveTo(16, 12, 3, 12);
    ctx.quadraticCurveTo(-16, 12, -22, 2);
    ctx.quadraticCurveTo(-25, -12, -21, -30);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(110, 77, 56, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9, -35); ctx.quadraticCurveTo(3, -37, 14, -35);
    ctx.moveTo(-8, -12); ctx.quadraticCurveTo(-16, -4, -13, 5);
    ctx.moveTo(14, -12); ctx.quadraticCurveTo(21, -4, 17, 5);
    ctx.stroke();

    [-4.5, 11].forEach((ex) => {
        ctx.save();
        ctx.translate(ex, -22);
        ctx.fillStyle = '#fefce8';
        ctx.beginPath();
        ctx.moveTo(-5.5, 0.5);
        ctx.quadraticCurveTo(0, isHit ? -3.5 : -1.9, 5.5, -0.5);
        ctx.quadraticCurveTo(0, isHit ? 3.5 : 1.9, -5.5, 0.5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(1.2, 0, 1.85, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#27272a';
        ctx.lineWidth = 2.1;
        ctx.beginPath(); ctx.moveTo(-6, 0.2); ctx.quadraticCurveTo(0, -2.5, 6, -0.8); ctx.stroke();
        ctx.restore();
    });

    if (mouthOpen > 0.15) {
        ctx.fillStyle = '#3b0764';
        ctx.beginPath(); ctx.ellipse(5, -2, 7.5, 5.5 * mouthOpen, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.ellipse(5, 1, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    } else {
        ctx.strokeStyle = '#6b3e2e';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-3, -2); ctx.quadraticCurveTo(4, -5, 11, -1.5); ctx.stroke();
    }
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawElderlyWalker(ctx, x, y, tilt = 0, wheelRot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -78); ctx.lineTo(22, -6);
    ctx.moveTo(-8, -78); ctx.lineTo(-22, -6);
    ctx.moveTo(-15, -42); ctx.lineTo(14, -42);
    ctx.moveTo(-19, -22); ctx.lineTo(18, -22);
    ctx.stroke();

    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-6, -54, 24, 24, 4); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(-18, -79); ctx.lineTo(2, -79); ctx.stroke();

    [-22, 22].forEach((wx, idx) => {
        ctx.save();
        ctx.translate(wx, -6);
        ctx.rotate(wheelRot);
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, idx === 1 ? 8.5 : 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
    });
    ctx.restore();
}

function drawCeramicCup(ctx, x, y, angle = 0, scale = 1, splash = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-10, -12, 20, 24, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-9, -6, 18, 4);
    if (splash) {
        ctx.fillStyle = 'rgba(132, 204, 22, 0.85)';
        ctx.beginPath(); ctx.arc(15, -8, 5, 0, Math.PI * 2); ctx.arc(24, -14, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}

function drawWoodenCane(ctx, x, y, angle = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 78);
    ctx.arc(-10, 0, 10, 0, Math.PI, true);
    ctx.stroke();
    ctx.restore();
}


// ===== Phase 2: creature / muscle / horror reaction helpers =====
let _dispatchFaceState = null;
function _curFaceState() {
    return _dispatchFaceState || (_activeHeadExprCtx && _activeHeadExprCtx.faceState) || 'normal';
}
function _curAnimT() {
    return (_activeHeadExprCtx && _activeHeadExprCtx.animTime) || (typeof frameCounter !== 'undefined' ? frameCounter : 0);
}
const CREATURE_STYLE = {
    drskull: 'bone', roentgen: 'xray', stretcher: 'glitch', bacteria: 'slime', kraken: 'slime',
    phantom: 'glitch', doppel: 'glitch', pulserobo: 'glitch', gallo: 'feather', gigapump: 'beast', tyrant: 'beast',
    dragon: 'dragon', maou: 'demon', traffic: 'signal', slotjack: 'slot', vending: 'vend', chronos: 'time',
    venus: 'orb', abyss: 'orb', helios: 'orb', musashi: 'armor', matron: 'armor'
};
const _creatureGradCache = {};
function _cGrad(ctx, key, kind, a, stops) {
    let g = _creatureGradCache[key];
    if (!g) {
        g = kind === 'r' ? ctx.createRadialGradient(a[0], a[1], a[2], a[3], a[4], a[5]) : ctx.createLinearGradient(a[0], a[1], a[2], a[3]);
        stops.forEach(function (st) { g.addColorStop(st[0], st[1]); });
        _creatureGradCache[key] = g;
    }
    return g;
}
// Tyrant 'special' (special / super) creature face. It REPLACES the normal eyes/nose/mouth (exclusive branch).
function drawTyrantMadFace(ctx, t) {
    const wob = Math.sin(t * 0.55);
    const wob2 = Math.sin(t * 0.8 + 1.3);
    ctx.save();
    // distended jaw / mouth rim pushes the outline of the face
    ctx.fillStyle = '#7f1d1d'; ctx.strokeStyle = '#3f0a0a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(1, -10, 16.5, 15.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = _cGrad(ctx, 'tyrMouth', 'r', [1, -8, 2, 1, -9, 15], [[0, '#050000'], [0.55, '#3a0606'], [1, '#8f1717']]);
    ctx.beginPath(); ctx.ellipse(1, -10, 14, 13.5, 0, 0, Math.PI * 2); ctx.fill();
    // jagged uneven teeth (upper + lower)
    ctx.fillStyle = '#fefce8'; ctx.strokeStyle = 'rgba(40,10,10,0.8)'; ctx.lineWidth = 0.7;
    for (let i = 0; i < 8; i++) {
        const x = -11 + i * 3.2;
        const k = Math.sqrt(Math.max(0, 1 - Math.pow((x - 1) / 14, 2))) * 13.2;
        const len = 3 + ((i * 37) % 5) * 1.1;
        const topY = -10 - k;
        ctx.beginPath(); ctx.moveTo(x - 1.7, topY); ctx.lineTo(x + 1.7, topY); ctx.lineTo(x + ((i % 2) ? 0.7 : -0.5), topY + len); ctx.closePath(); ctx.fill(); ctx.stroke();
        const len2 = 2.5 + ((i * 53) % 4) * 1.0;
        const botY = -10 + k;
        ctx.beginPath(); ctx.moveTo(x - 1.6, botY); ctx.lineTo(x + 1.6, botY); ctx.lineTo(x + ((i % 2) ? -0.5 : 0.6), botY - len2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // huge wet tongue lolling forward & down, undulating with the animation clock
    const tipX = 9 + wob * 4, tipY = 25 + wob2 * 2.5;
    ctx.fillStyle = _cGrad(ctx, 'tyrTongue', 'l', [0, -2, 0, 28], [[0, '#fb7185'], [0.6, '#dc2626'], [1, '#991b1b']]);
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, -3);
    ctx.quadraticCurveTo(-4 + wob * 2, 13, tipX - 6, tipY - 3);
    ctx.quadraticCurveTo(tipX, tipY + 4, tipX + 6, tipY - 3);
    ctx.quadraticCurveTo(14 + wob * 3, 12, 8, -3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(69,10,10,0.7)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(1.5, -2); ctx.quadraticCurveTo(2 + wob * 3, 12, tipX, tipY - 1); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(-1 + wob * 1.5, 9, 1.6, 4.2, 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4 + wob * 2.5, 16, 1.2, 2.6, 0.2, 0, Math.PI * 2); ctx.fill();
    // viscous drool from the corners and the tongue tip
    ctx.strokeStyle = 'rgba(224,242,254,0.9)'; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(224,242,254,0.95)';
    const dl = 9 + Math.abs(Math.sin(t * 0.3)) * 8, dl2 = 7 + Math.abs(Math.sin(t * 0.37 + 1)) * 9, dl3 = 6 + Math.abs(Math.sin(t * 0.43 + 2)) * 7;
    ctx.beginPath();
    ctx.moveTo(-13.5, -3); ctx.lineTo(-14 + wob, -3 + dl);
    ctx.moveTo(15.5, -3); ctx.lineTo(16 - wob, -3 + dl2);
    ctx.moveTo(tipX, tipY + 3); ctx.lineTo(tipX + 0.5, tipY + 3 + dl3);
    ctx.stroke();
    [[-14 + wob, -3 + dl], [16 - wob, -3 + dl2], [tipX + 0.5, tipY + 3 + dl3]].forEach(function (d) {
        ctx.beginPath(); ctx.arc(d[0], d[1], 1.7, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(224,242,254,0.85)';
    ctx.beginPath(); ctx.arc(-17 + wob * 2, 4, 0.9, 0, Math.PI * 2); ctx.arc(19 - wob * 2, 2, 1.1, 0, Math.PI * 2); ctx.fill();
    // eyes stretched wide: bloodshot sclera, pinpoint pupil
    [-6.5, 8.5].forEach(function (ex) {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.ellipse(ex, -33, 6.2, 6.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(220,38,38,0.75)'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(ex - 6, -33); ctx.lineTo(ex - 2.6, -32.2);
        ctx.moveTo(ex + 6, -33); ctx.lineTo(ex + 2.6, -34);
        ctx.moveTo(ex - 2, -39.5); ctx.lineTo(ex - 0.8, -36.5);
        ctx.moveTo(ex + 2.5, -26.8); ctx.lineTo(ex + 1.3, -29.5);
        ctx.stroke();
        ctx.fillStyle = '#000000';
        ctx.beginPath(); ctx.arc(ex + 0.4, -33, 0.85, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
}

function drawTyrantHead(ctx, x, y, scale = 1, isHit = false, isAttacking = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (scale < 1.3) {
    const neckGrad = ctx.createLinearGradient(-9, -8, 10, 34);
    neckGrad.addColorStop(0, '#cbd5e1');
    neckGrad.addColorStop(0.5, '#f1f5f9');
    neckGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = neckGrad;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(7, -8);
    ctx.lineTo(9, 34);
    ctx.lineTo(-9, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3, -4); ctx.lineTo(-4, 30);
    ctx.moveTo(4, -4); ctx.lineTo(5, 30);
    ctx.stroke();
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-17, -26, 3.8, 7.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const faceGrad = ctx.createRadialGradient(3, -28, 3, 0, -26, 28);
    faceGrad.addColorStop(0, '#f8fafc');
    faceGrad.addColorStop(0.65, '#e2e8f0');
    faceGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -28, 17.5, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const _tfs = _curFaceState();
    const _tt = _curAnimT();
    if (_tfs === 'special') {
        drawTyrantMadFace(ctx, _tt);
    } else {
        const _vacant = (_tfs === 'ko' || _tfs === 'down');
        [-5.5, 7.5].forEach((ex) => {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            if (_vacant) ctx.ellipse(ex, -27, 4.5, 2.6, 0, 0, Math.PI * 2);
            else ctx.arc(ex, -28, isAttacking ? 5.2 : 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = _vacant ? '#64748b' : (isAttacking ? '#0891b2' : '#09090b');
            ctx.beginPath();
            ctx.arc(ex + (_vacant ? 0 : 0.6), _vacant ? -26.6 : -28, _vacant ? 1.3 : 2.0, 0, Math.PI * 2);
            ctx.fill();

            if (!_vacant) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(ex - 0.6, -29.2, 0.8, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(2, -26); ctx.lineTo(3.5, -19); ctx.lineTo(1, -18);
        ctx.stroke();

        if (_tfs === 'heavyHit') {
            // jaw / tongue shaken loose by the impact
            const jaw = Math.sin(_tt * 1.8) * 1.6;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.ellipse(2 + jaw * 0.4, -11 + jaw, 5.6, 5.2, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fb7185';
            ctx.beginPath(); ctx.ellipse(3 + jaw * 0.8, -7 + jaw, 2.6, 3.4, 0.2, 0, Math.PI * 2); ctx.fill();
        } else if (isAttacking || isHit) {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.ellipse(2, -12.5, 4.5, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-4, -13);
            ctx.lineTo(6, -13);
            ctx.stroke();
        }
    }

    const hairGrad = ctx.createLinearGradient(0, -55, 0, -30);
    hairGrad.addColorStop(0, '#27272a');
    hairGrad.addColorStop(0.6, '#18181b');
    hairGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-17, -33);
    ctx.quadraticCurveTo(-19, -54, 0, -54);
    ctx.quadraticCurveTo(19, -54, 17, -33);
    ctx.lineTo(12, -37);
    ctx.lineTo(7, -33);
    ctx.lineTo(1, -38);
    ctx.lineTo(-5, -33);
    ctx.lineTo(-11, -37);
    ctx.closePath();
    ctx.fill();
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawInchoHead(ctx, x, y, scale = 1, isHit = false, isAttacking = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const neckGrad = ctx.createLinearGradient(-18, -4, 18, 26);
    neckGrad.addColorStop(0, '#d99b78');
    neckGrad.addColorStop(0.5, '#f2be9f');
    neckGrad.addColorStop(1, '#a86b47');
    ctx.fillStyle = neckGrad;
    ctx.strokeStyle = '#7c4a2d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(2, 10, 21, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(110, 58, 30, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, 12);
    ctx.quadraticCurveTo(4, 18, 17, 11);
    ctx.stroke();

    ctx.fillStyle = '#e5a987';
    ctx.beginPath();
    ctx.ellipse(-22, -17, 6, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-21, -10, 2.5, 0, Math.PI * 2);
    ctx.fill();

    const faceGrad = ctx.createRadialGradient(4, -22, 4, 0, -18, 36);
    faceGrad.addColorStop(0, '#ffe0c8');
    faceGrad.addColorStop(0.58, '#ebaf8c');
    faceGrad.addColorStop(1, '#b57653');
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = '#7c4a2d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -32);
    ctx.quadraticCurveTo(-24, -52, 0, -52);
    ctx.quadraticCurveTo(24, -52, 23, -30);
    ctx.quadraticCurveTo(29, -14, 25, 2);
    ctx.quadraticCurveTo(18, 13, 3, 13);
    ctx.quadraticCurveTo(-18, 13, -24, 2);
    ctx.quadraticCurveTo(-27, -12, -22, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(115, 60, 32, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -14); ctx.quadraticCurveTo(-19, -5, -15, 5);
    ctx.moveTo(15, -14); ctx.quadraticCurveTo(23, -5, 19, 5);
    ctx.stroke();

    [-5, 11].forEach((ex) => {
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.moveTo(ex - 5, -24);
        ctx.quadraticCurveTo(ex, isHit ? -28 : -26.5, ex + 5.5, -25);
        ctx.quadraticCurveTo(ex, isHit ? -20 : -21.5, ex - 5, -24);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(ex + 1, -24.5, 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(ex + 0.3, -25.1, 0.8, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -32); ctx.quadraticCurveTo(-6, -27, -1, -28);
    ctx.moveTo(19, -33); ctx.quadraticCurveTo(12, -27, 6, -28);
    ctx.stroke();

    ctx.fillStyle = 'rgba(234, 179, 8, 0.28)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(-12, -29, 13, 8.5, 2.5);
    ctx.roundRect(4.5, -29, 13, 8.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, -25); ctx.lineTo(4.5, -25);
    ctx.moveTo(-12, -25); ctx.lineTo(-22, -22);
    ctx.stroke();

    ctx.fillStyle = '#dfa07d';
    ctx.strokeStyle = '#8c5233';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(3, -24);
    ctx.quadraticCurveTo(11, -15, 9, -12);
    ctx.quadraticCurveTo(4, -10, 0, -13);
    ctx.stroke();

    ctx.fillStyle = '#450a0a';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10, -9.5, 26, 12.5, 4);
    ctx.fill();
    ctx.stroke();

    const goldToothGrad = ctx.createLinearGradient(-9, -9, 15, 2);
    goldToothGrad.addColorStop(0, '#fef08a');
    goldToothGrad.addColorStop(0.35, '#facc15');
    goldToothGrad.addColorStop(0.7, '#ca8a04');
    goldToothGrad.addColorStop(1, '#fef08a');
    ctx.fillStyle = goldToothGrad;
    ctx.beginPath();
    ctx.roundRect(-8.5, -8.2, 23, 10, 2.5);
    ctx.fill();

    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-8.5, -3.2); ctx.lineTo(14.5, -3.2);
    for (let gx = -4.8; gx <= 11.5; gx += 3.8) {
        ctx.moveTo(gx, -8.2); ctx.lineTo(gx, 1.8);
    }
    ctx.stroke();

    const sparkX = (Math.floor(frameCounter / 10) % 2 === 0) ? 7 : -1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sparkX - 4, -5); ctx.lineTo(sparkX + 4, -5);
    ctx.moveTo(sparkX, -9); ctx.lineTo(sparkX, -1);
    ctx.stroke();

    const hairGrad = ctx.createLinearGradient(-22, -55, 20, -28);
    hairGrad.addColorStop(0, '#09090b');
    hairGrad.addColorStop(0.5, '#27272a');
    hairGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -28);
    ctx.quadraticCurveTo(-26, -54, -2, -55);
    ctx.quadraticCurveTo(22, -55, 22, -32);
    ctx.quadraticCurveTo(12, -43, 0, -41);
    ctx.quadraticCurveTo(-13, -42, -22, -28);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(14, -44); ctx.quadraticCurveTo(-2, -50, -18, -38);
    ctx.moveTo(10, -39); ctx.quadraticCurveTo(-4, -45, -19, -33);
    ctx.stroke();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawMoneyWad(ctx, x, y, angle = 0, scale = 1, scatter = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const billGrad = ctx.createLinearGradient(-22, -12, 22, 12);
    billGrad.addColorStop(0, '#d9f99d');
    billGrad.addColorStop(0.45, '#bef264');
    billGrad.addColorStop(1, '#65a30d');
    ctx.fillStyle = billGrad;
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-22, -11, 44, 22, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ecfccb';
    ctx.fillRect(-20, 7, 40, 3.5);

    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-18, -8, 36, 13);
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(8, -1.5, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-7, -11.5, 11, 23);
    ctx.strokeRect(-7, -11.5, 11, 23);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(-1.5, -1, 2.6, 0, Math.PI * 2);
    ctx.fill();

    if (scatter) {
        [[-28, -22, -0.4], [18, -26, 0.35], [28, 14, -0.25]].forEach(([bx, by, bang]) => {
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(bang);
            ctx.fillStyle = '#bef264';
            ctx.strokeStyle = '#365314';
            ctx.lineWidth = 1.2;
            ctx.fillRect(-11, -5, 22, 10);
            ctx.strokeRect(-11, -5, 22, 10);
            ctx.restore();
        });
    }
    ctx.restore();
}

function drawGoldenLuxuryCar(ctx, x, y, scale = 1, phase = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const bounce = Math.sin(phase * 2) * 1.8;
    ctx.translate(0, bounce);

    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.beginPath();
    ctx.arc(-108, -12, 10 + (phase % 3) * 4, 0, Math.PI * 2);
    ctx.arc(-126, -18, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 108, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    const goldBody = ctx.createLinearGradient(-100, -68, 100, -8);
    goldBody.addColorStop(0, '#fef08a');
    goldBody.addColorStop(0.3, '#facc15');
    goldBody.addColorStop(0.65, '#ca8a04');
    goldBody.addColorStop(1, '#854d0e');
    ctx.fillStyle = goldBody;
    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.moveTo(-98, -14);
    ctx.lineTo(-98, -38);
    ctx.lineTo(-68, -42);
    ctx.lineTo(-46, -68);
    ctx.lineTo(24, -68);
    ctx.lineTo(48, -42);
    ctx.lineTo(98, -38);
    ctx.lineTo(102, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const winGrad = ctx.createLinearGradient(0, -64, 0, -42);
    winGrad.addColorStop(0, '#0f172a');
    winGrad.addColorStop(1, '#334155');
    ctx.fillStyle = winGrad;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-42, -63); ctx.lineTo(-8, -63); ctx.lineTo(-8, -43); ctx.lineTo(-58, -43);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -63); ctx.lineTo(22, -63); ctx.lineTo(42, -43); ctx.lineTo(-2, -43);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.6;
    ctx.fillRect(92, -37, 9, 20);
    ctx.strokeRect(92, -37, 9, 20);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(94, -38); ctx.lineTo(99, -49); ctx.lineTo(90, -45);
    ctx.closePath();
    ctx.fill();

    const beamGrad = ctx.createLinearGradient(100, -30, 165, -30);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(100, -34); ctx.lineTo(165, -48); ctx.lineTo(165, -10); ctx.lineTo(100, -24);
    ctx.closePath();
    ctx.fill();

    [-62, 64].forEach(wx => {
        ctx.save();
        ctx.translate(wx, -12);
        ctx.rotate(phase * 1.4);
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#713f12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
        ctx.moveTo(0, -8); ctx.lineTo(0, 8);
        ctx.stroke();
        ctx.restore();
    });

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-26, -34, 48, 14);
    ctx.strokeRect(-26, -34, 48, 14);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 10px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¥88-88', -2, -23);

    ctx.restore();
}

function drawBabyZombieHead(ctx, x, y, scale = 1, isHit = false, isAttacking = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#4d7c0f';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-9, -2, 18, 14, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#65a30d';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-21, -24);
    ctx.quadraticCurveTo(-29, -28, -26, -15);
    ctx.lineTo(-22, -14);
    ctx.lineTo(-25, -10);
    ctx.quadraticCurveTo(-20, -8, -19, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const headGrad = ctx.createRadialGradient(4, -26, 3, 0, -24, 30);
    headGrad.addColorStop(0, '#a3e635');
    headGrad.addColorStop(0.55, '#65a30d');
    headGrad.addColorStop(1, '#365314');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, -24, 23.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-18, -36);
    ctx.quadraticCurveTo(-10, -47, 3, -44);
    ctx.quadraticCurveTo(-2, -33, -15, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, -42); ctx.lineTo(-5, -36); ctx.lineTo(-8, -33);
    ctx.stroke();

    ctx.fillStyle = 'rgba(88, 28, 135, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-9, -14, 7.5, 5, 0.25, 0, Math.PI * 2);
    ctx.ellipse(13, -31, 6, 4.5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -29); ctx.quadraticCurveTo(2, -33, 18, -26);
    ctx.moveTo(-9, -33); ctx.lineTo(-10, -26);
    ctx.moveTo(-2, -34); ctx.lineTo(-3, -27);
    ctx.moveTo(6, -34); ctx.lineTo(5, -27);
    ctx.moveTo(13, -31); ctx.lineTo(12, -25);
    ctx.stroke();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-5, -21, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-4.5, -21, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(10.5, -21, isAttacking ? 7.2 : 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(11.5, -21, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(11.5, -21, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1a2e05';
    ctx.beginPath();
    ctx.moveTo(3, -18); ctx.lineTo(1, -13); ctx.lineTo(5.5, -13);
    ctx.closePath();
    ctx.fill();

    if (isAttacking || isHit) {
        ctx.fillStyle = '#450a0a';
        ctx.strokeStyle = '#1a2e05';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-7, -10.5, 22, 11, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        for (let fx = -5; fx <= 11; fx += 4) {
            ctx.moveTo(fx, -10.5); ctx.lineTo(fx + 2, -6); ctx.lineTo(fx + 4, -10.5);
            ctx.moveTo(fx, 0.5); ctx.lineTo(fx + 2, -4); ctx.lineTo(fx + 4, 0.5);
        }
        ctx.fill();
        ctx.fillStyle = '#84cc16';
        ctx.beginPath();
        ctx.arc(6, 3.5, 2.5, 0, Math.PI * 2);
        ctx.arc(11, 6, 1.8, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(4, -5.5, 8.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(5, -5.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(6.5, -2.5, 4.8, 0.2, Math.PI - 0.2);
        ctx.stroke();
    }

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -47); ctx.quadraticCurveTo(3, -57, 9, -54);
    ctx.moveTo(4, -46); ctx.quadraticCurveTo(10, -55, 15, -50);
    ctx.moveTo(-4, -46); ctx.quadraticCurveTo(-6, -55, -1, -56);
    ctx.stroke();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawSpikedBabyRattle(ctx, x, y, angle = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-3.5, -4, 7, 26);
    ctx.strokeRect(-3.5, -4, 7, 26);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 25, 5.5, 0, Math.PI * 2);
    ctx.stroke();

    const ballGrad = ctx.createRadialGradient(-4, -20, 2, 0, -18, 16);
    ballGrad.addColorStop(0, '#94a3b8');
    ballGrad.addColorStop(0.55, '#334155');
    ballGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = ballGrad;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -18, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const sx = Math.cos(a) * 13;
        const sy = -18 + Math.sin(a) * 13;
        const tx = Math.cos(a) * 22;
        const ty = -18 + Math.sin(a) * 22;
        ctx.beginPath();
        ctx.moveTo(sx - Math.sin(a) * 3, sy + Math.cos(a) * 3);
        ctx.lineTo(tx, ty);
        ctx.lineTo(sx + Math.sin(a) * 3, sy - Math.cos(a) * 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
}

function drawZombieCleaver(ctx, x, y, angle = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 26, 2);
    ctx.fill();
    ctx.stroke();

    const bladeGrad = ctx.createLinearGradient(-16, -64, 22, 0);
    bladeGrad.addColorStop(0, '#e2e8f0');
    bladeGrad.addColorStop(0.5, '#64748b');
    bladeGrad.addColorStop(1, '#334155');
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-6, -62);
    ctx.lineTo(24, -58);
    ctx.lineTo(22, -28);
    ctx.lineTo(17, -25);
    ctx.lineTo(22, -22);
    ctx.lineTo(20, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(185, 28, 28, 0.85)';
    ctx.beginPath();
    ctx.moveTo(10, -58);
    ctx.lineTo(24, -58);
    ctx.lineTo(20, -2);
    ctx.lineTo(11, -4);
    ctx.quadraticCurveTo(6, -30, 10, -58);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(2, -52, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawZombieChainsaw(ctx, x, y, angle = 0, scale = 1, phase = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const vibeY = Math.sin(phase * 3.5) * 1.5;
    ctx.translate(0, vibeY);

    const barGrad = ctx.createLinearGradient(0, -10, 78, 10);
    barGrad.addColorStop(0, '#475569');
    barGrad.addColorStop(0.5, '#cbd5e1');
    barGrad.addColorStop(1, '#334155');
    ctx.fillStyle = barGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(4, -9, 72, 18, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.2;
    const toothOffset = (phase * 4) % 8;
    for (let tx = 8 + toothOffset; tx < 70; tx += 8) {
        ctx.beginPath();
        ctx.moveTo(tx, -9); ctx.lineTo(tx + 3, -14); ctx.lineTo(tx + 6, -9);
        ctx.moveTo(tx, 9);  ctx.lineTo(tx - 3, 14);  ctx.lineTo(tx - 6, 9);
        ctx.fill();
        ctx.stroke();
    }

    ctx.fillStyle = 'rgba(220, 38, 38, 0.82)';
    ctx.beginPath();
    ctx.ellipse(52, 0, 18, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-28, -14, 36, 26, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.fillRect(-22, -10, 14, 10);
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -14); ctx.lineTo(-10, -24); ctx.lineTo(4, -24); ctx.lineTo(4, -14);
    ctx.stroke();

    ctx.restore();
}

// DRAGON (ドラゴン): Ferocious Ancient Crimson-Gold Dragon Head with Swept Horns, Glowing Furnace Maw, Crushing Jaws & Reptilian Slit Eyes
function resolveDragonEffectiveJawOpen(rawJawOpen, faceState) {
    let j = rawJawOpen;
    if (faceState === 'attack' || faceState === 'special') j = Math.max(j, 0.85);
    else if (faceState === 'hit' || faceState === 'heavyHit') j = Math.min(j, 0.06);
    else if (faceState === 'ko' || faceState === 'down') j = 0.42;
    return j;
}

function drawDragonHead(ctx, x, y, scale = 1, isHit = false, jawOpen = 0.25) {
    const dfs = _curFaceState();
    jawOpen = resolveDragonEffectiveJawOpen(jawOpen, dfs);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Twin Giant Swept-Back Ancient Dragon Horns with Ridges (後頭部へ伸びる2本の巨大な古龍角)
    const hornGrad = ctx.createLinearGradient(-10, -34, -48, -68);
    hornGrad.addColorStop(0, '#27272a');
    hornGrad.addColorStop(0.55, '#ca8a04');
    hornGrad.addColorStop(1, '#fef08a');
    ctx.fillStyle = hornGrad;
    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 1.6;
    // Back horn
    ctx.beginPath();
    ctx.moveTo(-12, -32);
    ctx.quadraticCurveTo(-36, -54, -52, -64);
    ctx.quadraticCurveTo(-34, -40, -4, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Front horn
    ctx.beginPath();
    ctx.moveTo(-6, -36);
    ctx.quadraticCurveTo(-28, -60, -44, -74);
    ctx.quadraticCurveTo(-24, -46, 4, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spiked Dorsal Crest Scales along Back of Head
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.2;
    [[-22, -24], [-25, -14], [-24, -4]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx - 11, sy - 2);
        ctx.lineTo(sx, sy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    });

    // Glowing Molten Fire Core Inside Open Dragon Maw (開いた顎の奥で燃え盛る火炎炉心)
    if (jawOpen > 0.12) {
        const mawGrad = ctx.createRadialGradient(14, -14, 2, 16, -14, 26);
        mawGrad.addColorStop(0, '#ffffff');
        mawGrad.addColorStop(0.35, '#fde047');
        mawGrad.addColorStop(0.7, '#f97316');
        mawGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = mawGrad;
        ctx.beginPath();
        ctx.moveTo(2, -22);
        ctx.lineTo(34, -20 - jawOpen * 5);
        ctx.lineTo(32, -5 + jawOpen * 14);
        ctx.lineTo(2, -6);
        ctx.closePath();
        ctx.fill();
    }

    // Articulated Lower Dragon Jaw with Razor-Sharp Upward Fangs (噛み砕く強靭な下顎と牙)
    ctx.save();
    ctx.translate(2, -11);
    ctx.rotate(jawOpen * 0.52);
    const lJawGrad = ctx.createLinearGradient(0, -4, 34, 10);
    lJawGrad.addColorStop(0, '#991b1b');
    lJawGrad.addColorStop(0.6, '#b91c1c');
    lJawGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = lJawGrad;
    ctx.strokeStyle = '#270505';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(33, -2);
    ctx.lineTo(29, 8);
    ctx.quadraticCurveTo(10, 11, -12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden Chin Spikes & Lower Fangs
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    for (let fx = 4; fx <= 26; fx += 5.5) {
        ctx.beginPath();
        ctx.moveTo(fx, -2);
        ctx.lineTo(fx + 2.2, -9.5);
        ctx.lineTo(fx + 4.4, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();

    // Sculpted Upper Dragon Skull & Snout with Armored Crimson Scales (強靭な上顎と鼻先)
    const snoutGrad = ctx.createLinearGradient(-18, -38, 36, -12);
    snoutGrad.addColorStop(0, '#dc2626');
    snoutGrad.addColorStop(0.55, '#b91c1c');
    snoutGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = snoutGrad;
    ctx.strokeStyle = '#270505';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-20, -14);
    ctx.lineTo(-18, -32);
    ctx.quadraticCurveTo(-4, -40, 12, -33);
    ctx.lineTo(36, -25 - jawOpen * 3);
    ctx.lineTo(38, -15 - jawOpen * 3);
    ctx.lineTo(4, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upper Crushing Dragon Fangs (上顎の鋭い牙列)
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    for (let fx = 6; fx <= 30; fx += 6) {
        const fangLen = (fx === 12 || fx === 30) ? 9.5 : 6.5;
        ctx.beginPath();
        ctx.moveTo(fx, -14 - jawOpen * 2);
        ctx.lineTo(fx + 2.4, -14 - jawOpen * 2 + fangLen);
        ctx.lineTo(fx + 4.8, -14 - jawOpen * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    // Flared Nostril with Rising Smoke / Fire Sparks (鼻孔と火粉)
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(29, -22 - jawOpen * 2, 2.8, 1.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.beginPath();
    ctx.arc(33, -27 - jawOpen * 2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Snout scale texture + cheek spikes + nasal bridge (drawn once)
    ctx.strokeStyle = 'rgba(39,5,5,0.55)'; ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
        const sx = -12 + col * 7 + (row % 2) * 3.5, sy = -34 + row * 5.5 + col * 0.9;
        ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 2.4, sy + 3, sx + 5, sy);
    }
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d'; ctx.strokeStyle = '#270505'; ctx.lineWidth = 1;
    [[-8, -20], [-2, -17], [4, -16]].forEach(function (c) {
        ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] - 6, c[1] + 6); ctx.lineTo(c[0] + 2, c[1] + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(254,202,202,0.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(14, -33); ctx.lineTo(30, -26); ctx.stroke();

    // Reptilian slit eye + brow ridge (exactly one eye; look driven by faceState)
    const hurtD = (dfs === 'hit' || dfs === 'heavyHit' || isHit);
    const deadD = (dfs === 'ko' || dfs === 'down');
    const fireD = (dfs === 'attack' || dfs === 'special');
    const eyeRy = deadD ? 1.4 : (hurtD ? 1.8 : (fireD ? 3.6 : 3.0));
    if (!deadD) {
        ctx.fillStyle = fireD ? 'rgba(251,146,60,0.45)' : 'rgba(250,204,21,0.3)';
        ctx.beginPath(); ctx.arc(6, -25, 9.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = deadD ? '#a16207' : (fireD ? '#fb923c' : '#facc15');
    ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(6, -25, 5.8, eyeRy, -0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.ellipse(6.8, -25, deadD ? 0.7 : 1.1, Math.max(1, eyeRy - 0.2), 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    ctx.beginPath();
    if (hurtD || fireD) { ctx.moveTo(-2, -30.5); ctx.lineTo(14, -26); } else { ctx.moveTo(-2, -29); ctx.lineTo(14, -27); }
    ctx.stroke();
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

// BACTERIA (バクテリア): Non-Humanoid Microscopic Virus & Bacteria Colony Cluster (Portrait / Cut-In / Core Renderer)
function drawBacteriaColonyHead(ctx, x, y, scale = 1, isHit = false, isAttacking = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const pulse = Math.sin(frameCounter * 0.14) * 2.5;

    // Translucent Gelatinous Bio-Membrane Halo
    const memGrad = ctx.createRadialGradient(0, -24, 4, 0, -24, 38 + pulse);
    memGrad.addColorStop(0, 'rgba(163, 230, 53, 0.92)');
    memGrad.addColorStop(0.5, 'rgba(16, 185, 129, 0.65)');
    memGrad.addColorStop(0.82, 'rgba(139, 92, 246, 0.45)');
    memGrad.addColorStop(1, 'rgba(6, 78, 59, 0)');
    ctx.fillStyle = memGrad;
    ctx.beginPath();
    ctx.arc(0, -24, 38 + pulse, 0, Math.PI * 2);
    ctx.fill();

    // Coronavirus-Style Protein Spikes Radiating Around the Viral Colony
    ctx.strokeStyle = '#84cc16';
    ctx.fillStyle = '#ec4899';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + frameCounter * 0.02;
        const r1 = 22 + (i % 2) * 4;
        const r2 = 31 + (i % 3) * 3;
        const sx1 = Math.cos(ang) * r1;
        const sy1 = -24 + Math.sin(ang) * r1;
        const sx2 = Math.cos(ang) * r2;
        const sy2 = -24 + Math.sin(ang) * r2;
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx2, sy2, 2.8, 0, Math.PI * 2);
        ctx.fill();
    }

    // Clustered Bacteria Cells (Cocci Spheres & Rod-Shaped Bacilli)
    const cells = [
        { cx: -10, cy: -30, r: 13, col: '#10b981' },
        { cx: 10,  cy: -28, r: 12, col: '#84cc16' },
        { cx: -4,  cy: -14, r: 13, col: '#059669' },
        { cx: 8,   cy: -16, r: 11, col: '#a855f7' },
        { cx: 0,   cy: -24, r: 15, col: '#22c55e' }
    ];
    cells.forEach((c, idx) => {
        const cGrad = ctx.createRadialGradient(c.cx - 3, c.cy - 3, 2, c.cx, c.cy, c.r);
        cGrad.addColorStop(0, '#ecfccb');
        cGrad.addColorStop(0.55, c.col);
        cGrad.addColorStop(1, '#064e3b');
        ctx.fillStyle = cGrad;
        ctx.strokeStyle = '#022c22';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(c.cx, c.cy, c.r + Math.sin(frameCounter * 0.15 + idx) * 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    });

    // Multiple Glowing Bio-Nucleus Eyes Embedded in the Colony
    [[-8, -28, 4.5], [9, -26, 5.2], [2, -15, 3.8]].forEach(([ex, ey, er], i) => {
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ex, ey, isAttacking ? er * 1.15 : er, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isHit ? '#ef4444' : '#dc2626';
        ctx.beginPath();
        ctx.arc(ex + 0.8, ey, er * 0.45, 0, Math.PI * 2);
        ctx.fill();
    });

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

// MAOU RASETSU (魔王ラセツ): Giant Oni / Demon King Final Boss Head
function drawDemonBossHead(ctx, x, y, scale = 1, isAttacking = false) {
    // Dark-fantasy overlord: black crown-helm, twin swept horns, cold sculpted face, silver->crimson gaze.
    // ALL face parts (eyes / brows / nose / mouth) are drawn here, exclusively per faceState.
    const fs = (_curFaceState() !== 'normal') ? _curFaceState() : (isAttacking ? 'attack' : 'normal');
    const t = _curAnimT();
    const rage = (fs === 'attack' || fs === 'special');
    const hurt = (fs === 'hit' || fs === 'heavyHit');
    const dead = (fs === 'down' || fs === 'ko');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // back aura glow (stronger when enraged, fading when beaten)
    const auraA = dead ? 0.1 : (rage ? 0.6 : 0.3);
    ctx.globalAlpha = auraA;
    ctx.fillStyle = _cGrad(ctx, 'maouAura', 'r', [0, -30, 6, 0, -30, 60], [[0, 'rgba(239,68,68,0.9)'], [0.5, 'rgba(127,29,29,0.5)'], [1, 'rgba(0,0,0,0)']]);
    ctx.beginPath(); ctx.arc(0, -30, 60, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // twin heavy curved horns (black iron, banded gold, bone-segmented edge)
    const hornGrad = _cGrad(ctx, 'maouHorn', 'l', [0, -44, 0, -96], [[0, '#09090b'], [0.55, '#27272a'], [1, '#6b7280']]);
    ctx.fillStyle = hornGrad; ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.6;
    [-1, 1].forEach(function (sd) {
        ctx.beginPath();
        ctx.moveTo(sd * 14, -42);
        ctx.quadraticCurveTo(sd * 42, -52, sd * 40, -84);
        ctx.quadraticCurveTo(sd * 30, -62, sd * 8, -50);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) { const q = 0.25 + k * 0.22; ctx.moveTo(sd * (14 + 26 * q), -45 - 30 * q * q); ctx.lineTo(sd * (10 + 26 * q), -51 - 30 * q * q); }
        ctx.stroke(); ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.6;
    });

    // armored gorget
    ctx.fillStyle = _cGrad(ctx, 'maouNeck', 'l', [0, -4, 0, 20], [[0, '#3f3f46'], [1, '#09090b']]);
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-15, -4, 30, 22, 4); ctx.fill(); ctx.stroke();

    // cold sculpted face with hard shadow planes
    ctx.fillStyle = _cGrad(ctx, 'maouFace', 'r', [4, -26, 3, 0, -22, 30], [[0, '#a8adb8'], [0.6, '#6b7280'], [1, '#1f2937']]);
    ctx.strokeStyle = '#0b0b10'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-19, -36); ctx.lineTo(-20, -18); ctx.quadraticCurveTo(-17, -2, -6, 3);
    ctx.lineTo(6, 3); ctx.quadraticCurveTo(17, -2, 20, -18); ctx.lineTo(19, -36);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(2,6,23,0.35)';
    ctx.beginPath(); ctx.moveTo(-19, -30); ctx.lineTo(-14, -12); ctx.lineTo(-8, -2); ctx.lineTo(-19, -14); ctx.closePath(); ctx.fill();
    // cheekbone shadow + nose ridge (single nose)
    ctx.strokeStyle = 'rgba(15,23,42,0.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-13, -18); ctx.quadraticCurveTo(-8, -15, -5, -17); ctx.moveTo(15, -18); ctx.quadraticCurveTo(10, -15, 7, -17); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,41,59,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(1, -27); ctx.lineTo(3, -15); ctx.lineTo(-1, -14); ctx.stroke();

    // eyes: deep sockets + glow tuned per state
    const eyeCol = dead ? (fs === 'ko' ? '#475569' : '#9ca3af') : (rage ? '#ef4444' : (hurt ? '#fca5a5' : '#e5e7eb'));
    [-8.5, 9.5].forEach(function (ex, i) {
        const dir = i === 0 ? 1 : -1;
        ctx.fillStyle = '#05050a';
        ctx.beginPath(); ctx.ellipse(ex, -25, 6.4, 4.2, 0, 0, Math.PI * 2); ctx.fill();
        if (fs === 'ko') {
            ctx.strokeStyle = eyeCol; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(ex - 4, -25); ctx.lineTo(ex + 4, -24.2); ctx.stroke();
            return;
        }
        if (rage) { ctx.fillStyle = 'rgba(239,68,68,0.35)'; ctx.beginPath(); ctx.arc(ex, -25, 9 + Math.sin(t * 0.6) * 1.2, 0, Math.PI * 2); ctx.fill(); }
        const eh = (fs === 'down') ? 0.8 : (hurt ? 1.9 : (fs === 'guard' ? 1.6 : (rage ? 3.0 : 2.4)));
        ctx.fillStyle = eyeCol;
        ctx.beginPath();
        ctx.moveTo(ex - 5.2 * dir, -24.2); ctx.quadraticCurveTo(ex, -25 - eh * 1.4, ex + 5.4 * dir, -26.2);
        ctx.quadraticCurveTo(ex, -25 + eh * 0.5, ex - 5.2 * dir, -24.2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); ctx.arc(ex + 0.6, -25.2, Math.min(1.7, eh * 0.7), 0, Math.PI * 2); ctx.fill();
    });
    // brows: heavy, state-angled
    ctx.strokeStyle = '#0b0b10'; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
    ctx.beginPath();
    if (hurt) { ctx.moveTo(-15, -31); ctx.lineTo(-3, -28); ctx.moveTo(18, -31); ctx.lineTo(6, -28); }
    else if (rage) { ctx.moveTo(-16, -34); ctx.lineTo(-3, -28.5); ctx.moveTo(19, -34); ctx.lineTo(6, -28.5); }
    else if (dead) { ctx.moveTo(-15, -29); ctx.lineTo(-3, -29.5); ctx.moveTo(18, -29); ctx.lineTo(6, -29.5); }
    else { ctx.moveTo(-15, -32); ctx.lineTo(-3, -29.5); ctx.moveTo(18, -32); ctx.lineTo(6, -29.5); }
    ctx.stroke();
    // mouth (exactly one)
    ctx.lineCap = 'round';
    if (rage) {
        ctx.fillStyle = '#1a0505'; ctx.beginPath(); ctx.moveTo(-8, -9); ctx.quadraticCurveTo(1, -5, 10, -9); ctx.lineTo(8, -3); ctx.quadraticCurveTo(1, 0, -6, -3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(-6, -9, 12, 2.2);
    } else if (fs === 'heavyHit') {
        ctx.fillStyle = '#1a0505'; ctx.beginPath(); ctx.ellipse(1, -7, 5, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (fs === 'hit') {
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(-6, -9.5, 12, 3.4); ctx.strokeStyle = '#0b0b10'; ctx.lineWidth = 0.9; ctx.strokeRect(-6, -9.5, 12, 3.4);
    } else if (dead) {
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-5, -7); ctx.quadraticCurveTo(1, -5.2, 6, -7.5); ctx.stroke();
    } else if (fs === 'win') {
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.quadraticCurveTo(1, -6, 8, -10.5); ctx.stroke();
    } else {
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.9; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(7, -8); ctx.stroke();
    }

    // black crown-helm over the forehead, gold edge + crest gem, cheek guards
    ctx.fillStyle = _cGrad(ctx, 'maouHelm', 'l', [0, -62, 0, -32], [[0, '#3f3f46'], [0.4, '#18181b'], [1, '#050507']]);
    ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-21, -34); ctx.lineTo(-20, -50); ctx.lineTo(-13, -46); ctx.lineTo(-9, -60); ctx.lineTo(-3, -48);
    ctx.lineTo(0, -64); ctx.lineTo(3, -48); ctx.lineTo(9, -60); ctx.lineTo(13, -46); ctx.lineTo(20, -50); ctx.lineTo(21, -34);
    ctx.lineTo(10, -33); ctx.lineTo(0, -37); ctx.lineTo(-10, -33);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dead ? '#4b1d1d' : '#dc2626';
    ctx.beginPath(); ctx.moveTo(0, -47); ctx.lineTo(3.2, -43); ctx.lineTo(0, -39); ctx.lineTo(-3.2, -43); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-18, -48); ctx.lineTo(-10, -45); ctx.stroke();
    ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-21, -34); ctx.lineTo(-23, -14); ctx.lineTo(-17, -10); ctx.lineTo(-17, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(21, -34); ctx.lineTo(23, -14); ctx.lineTo(17, -10); ctx.lineTo(17, -34); ctx.closePath(); ctx.fill(); ctx.stroke();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawDemonKanabo(ctx, x, y, angle = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Wrapped Leather Handle & Gold Pommel Ring
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-4.5, 0, 9, 28);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, 25, 12, 4);

    // Heavy Octagonal Black-Iron War Club Body with Glowing Magma Cracks
    const bodyGrad = ctx.createLinearGradient(-16, -98, 16, 0);
    bodyGrad.addColorStop(0, '#52525b');
    bodyGrad.addColorStop(0.45, '#18181b');
    bodyGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-16, -94);
    ctx.quadraticCurveTo(0, -104, 16, -94);
    ctx.lineTo(7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold-and-Steel Studs / Spikes along both sides & center
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    [-18, -36, -54, -72, -88].forEach(sy => {
        ctx.beginPath();
        ctx.moveTo(-14, sy - 4); ctx.lineTo(-24, sy); ctx.lineTo(-14, sy + 4);
        ctx.moveTo(14, sy - 4); ctx.lineTo(24, sy); ctx.lineTo(14, sy + 4);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
}


function drawTitlePhotoRecreation(ctx, time, opts) {
    const breath1 = Math.sin(time * 0.045) * 1.8;
    const breath2 = Math.cos(time * 0.05) * 1.8;
    const skipBackdrop = !!(opts && opts.skipBackdrop);

    if (!skipBackdrop) {
        ctx.save();
        const bgSky = ctx.createLinearGradient(0, 0, 0, V_HEIGHT);
        bgSky.addColorStop(0, '#475569');
        bgSky.addColorStop(0.5, '#334155');
        bgSky.addColorStop(1, '#0f172a');
        ctx.fillStyle = bgSky;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

        ctx.fillStyle = '#3e4c5e';
        ctx.fillRect(350, 65, 200, 320);
        ctx.fillStyle = '#263040';
        for (let wy = 95; wy < 310; wy += 34) {
            for (let wx = 370; wx < 520; wx += 32) {
                ctx.fillRect(wx, wy, 18, 20);
            }
        }

        const leftWall = ctx.createLinearGradient(0, 0, 355, 0);
        leftWall.addColorStop(0, '#1e2229');
        leftWall.addColorStop(0.65, '#3a404a');
        leftWall.addColorStop(1, '#2b3038');
        ctx.fillStyle = leftWall;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(355, 70); ctx.lineTo(355, 430); ctx.lineTo(0, V_HEIGHT);
        ctx.closePath(); ctx.fill();

        const rightWall = ctx.createLinearGradient(545, 0, V_WIDTH, 0);
        rightWall.addColorStop(0, '#2b3038');
        rightWall.addColorStop(0.4, '#3a404a');
        rightWall.addColorStop(1, '#181b20');
        ctx.fillStyle = rightWall;
        ctx.beginPath();
        ctx.moveTo(V_WIDTH, 0); ctx.lineTo(545, 70); ctx.lineTo(545, 430); ctx.lineTo(V_WIDTH, V_HEIGHT);
        ctx.closePath(); ctx.fill();

        const drawGraffitiSpot = (gx, gy, r, col) => {
            const g = ctx.createRadialGradient(gx, gy, r * 0.1, gx, gy, r);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(gx, gy, r, 0, Math.PI * 2); ctx.fill();
        };
        drawGraffitiSpot(660, 290, 58, 'rgba(220, 38, 38, 0.55)');
        drawGraffitiSpot(735, 305, 55, 'rgba(234, 179, 8, 0.55)');
        drawGraffitiSpot(785, 355, 56, 'rgba(59, 130, 246, 0.45)');
        drawGraffitiSpot(705, 365, 50, 'rgba(234, 88, 12, 0.5)');
        ctx.restore();
    }

    // 1. RIGHT FIGHTER: B-PAN (TAKESHI)
    ctx.save();
    const tx = 562, ty = 262 + breath2;
    const teeGrad = ctx.createLinearGradient(tx - 135, ty + 10, tx + 145, ty + 260);
    teeGrad.addColorStop(0, '#181a20');
    teeGrad.addColorStop(0.5, '#111318');
    teeGrad.addColorStop(1, '#090a0d');
    ctx.fillStyle = teeGrad;
    ctx.beginPath();
    ctx.moveTo(tx - 115, ty + 28);
    ctx.quadraticCurveTo(tx, ty + 2, tx + 122, ty + 32);
    ctx.lineTo(tx + 150, ty + 195);
    ctx.lineTo(tx + 105, ty + 265);
    ctx.lineTo(tx - 110, ty + 265);
    ctx.lineTo(tx - 135, ty + 175);
    ctx.closePath(); ctx.fill();

    drawRoundedLimb(ctx, tx - 95, ty + 185, tx - 55, ty + 105, 26, 22, '#9a6846');
    drawRoundedLimb(ctx, tx + 112, ty + 188, tx + 65, ty + 120, 28, 24, '#8d5d3c');

    const tNeckGrad = ctx.createLinearGradient(tx - 35, ty - 30, tx + 35, ty + 28);
    tNeckGrad.addColorStop(0, '#845436');
    tNeckGrad.addColorStop(0.5, '#ab7450');
    tNeckGrad.addColorStop(1, '#75492d');
    ctx.fillStyle = tNeckGrad;
    ctx.beginPath(); ctx.roundRect(tx - 32, ty - 28, 64, 54, 10); ctx.fill();

    ctx.save();
    ctx.translate(tx, ty - 82);
    ctx.fillStyle = '#9c6846';
    ctx.beginPath();
    ctx.ellipse(-52, 4, 10, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(52, 4, 10, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    const tFaceGrad = ctx.createRadialGradient(0, -6, 10, 0, 0, 72);
    tFaceGrad.addColorStop(0, '#c58c65');
    tFaceGrad.addColorStop(0.65, '#a8704b');
    tFaceGrad.addColorStop(1, '#825233');
    ctx.fillStyle = tFaceGrad;
    ctx.beginPath();
    ctx.moveTo(-48, -28);
    ctx.quadraticCurveTo(-48, -68, 0, -68);
    ctx.quadraticCurveTo(48, -68, 48, -28);
    ctx.lineTo(46, 18);
    ctx.quadraticCurveTo(44, 54, 16, 64);
    ctx.quadraticCurveTo(0, 68, -16, 64);
    ctx.quadraticCurveTo(-44, 54, -46, 18);
    ctx.closePath(); ctx.fill();

    const buzzGrad = ctx.createLinearGradient(0, -72, 0, -24);
    buzzGrad.addColorStop(0, '#090a0d');
    buzzGrad.addColorStop(0.65, '#181a20');
    buzzGrad.addColorStop(1, '#32261f');
    ctx.fillStyle = buzzGrad;
    ctx.beginPath();
    ctx.moveTo(-48, -26);
    ctx.quadraticCurveTo(-48, -70, 0, -70);
    ctx.quadraticCurveTo(48, -70, 48, -26);
    ctx.quadraticCurveTo(24, -33, 0, -33);
    ctx.quadraticCurveTo(-24, -33, -48, -26);
    ctx.closePath(); ctx.fill();

    [-20, 20].forEach(ex => {
        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath(); ctx.ellipse(ex, -4, 10, 4.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1c120c';
        ctx.beginPath(); ctx.arc(ex, -4, 4.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 1.6, -5.2, 1.3, 0, Math.PI * 2); ctx.fill();
    });

    ctx.strokeStyle = '#111318';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -12); ctx.lineTo(-7, -8.5);
    ctx.moveTo(36, -12); ctx.lineTo(7, -8.5);
    ctx.stroke();

    ctx.fillStyle = '#935d3b';
    ctx.beginPath();
    ctx.moveTo(-3, -6); ctx.lineTo(-9, 18); ctx.lineTo(9, 18); ctx.lineTo(3, -6);
    ctx.closePath(); ctx.fill();

    // Subtle jaw, chin, and upper-lip stubble wash + fine stipple
    ctx.fillStyle = 'rgba(20, 24, 30, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-38, 18); ctx.lineTo(-35, 38);
    ctx.quadraticCurveTo(-20, 56, 0, 58);
    ctx.quadraticCurveTo(20, 56, 35, 38);
    ctx.lineTo(38, 18);
    ctx.quadraticCurveTo(18, 30, 0, 30);
    ctx.quadraticCurveTo(-18, 30, -38, 18);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = 'rgba(20, 24, 30, 0.18)';
    ctx.beginPath(); ctx.roundRect(-18, 22, 36, 7, 3); ctx.fill();

    ctx.fillStyle = 'rgba(15, 18, 24, 0.32)';
    for (let i = 0; i < 22; i++) {
        const sx = -20 + ((i * 11.7) % 40);
        const sy = 36 + ((i * 5.3) % 16);
        ctx.beginPath(); ctx.arc(sx, sy, 1.1, 0, Math.PI * 2); ctx.fill();
    }

    // Firmly closed straight horizontal mouth
    ctx.fillStyle = 'rgba(88, 40, 22, 0.3)';
    ctx.fillRect(-16, 28, 32, 3);
    ctx.strokeStyle = '#271008';
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(-17, 31); ctx.lineTo(17, 31); ctx.stroke();
    ctx.strokeStyle = 'rgba(68, 30, 14, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-7, 37); ctx.lineTo(7, 37); ctx.stroke();
    ctx.restore();

    const drawTitleGlove = (gx, gy, scale, hasPatch) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.scale(scale, scale);
        ctx.fillStyle = '#651212';
        ctx.beginPath(); ctx.roundRect(-28, 28, 56, 34, 6); ctx.fill();
        ctx.fillStyle = '#14161b';
        ctx.fillRect(-26, 34, 52, 20);
        const gGrad = ctx.createRadialGradient(-12, -14, 6, 0, 0, 54);
        gGrad.addColorStop(0, '#f87171');
        gGrad.addColorStop(0.28, '#dc2626');
        gGrad.addColorStop(0.75, '#991b1b');
        gGrad.addColorStop(1, '#550c0c');
        ctx.fillStyle = gGrad;
        ctx.beginPath(); ctx.ellipse(0, 0, 44, 42, 0, 0, Math.PI * 2); ctx.fill();
        if (hasPatch) {
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.ellipse(14, -14, 14, 10, -0.18, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    };
    drawTitleGlove(tx - 48, ty + 62 + Math.sin(time * 0.08) * 2, 1.04, false);
    drawTitleGlove(tx + 46, ty + 78 + Math.cos(time * 0.08) * 2, 1.15, true);
    ctx.restore();

    // 2. LEFT FIGHTER: 龍 (RYUJI)
    ctx.save();
    const rx = 352, ry = 298 + breath1;
    const rSkinGrad = ctx.createLinearGradient(rx - 35, ry - 40, rx + 35, ry + 210);
    rSkinGrad.addColorStop(0, '#c88b62');
    rSkinGrad.addColorStop(0.42, '#aa6d46');
    rSkinGrad.addColorStop(1, '#754426');
    ctx.fillStyle = rSkinGrad;
    ctx.fillRect(rx - 44, ry - 38, 88, 250);

    // Clavicles & sternal groove
    ctx.strokeStyle = 'rgba(84, 34, 12, 0.58)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx - 34, ry - 14); ctx.quadraticCurveTo(rx - 14, ry - 6, rx - 3, ry - 9);
    ctx.moveTo(rx + 34, ry - 14); ctx.quadraticCurveTo(rx + 14, ry - 6, rx + 3, ry - 9);
    ctx.moveTo(rx, ry - 6); ctx.lineTo(rx, ry + 165);
    ctx.stroke();

    const drawAbPanel = (ax, ay, aw, ah) => {
        ctx.fillStyle = 'rgba(68, 26, 8, 0.45)';
        ctx.beginPath(); ctx.roundRect(ax - 1.5, ay + 2, aw + 3, ah + 2, 7.5); ctx.fill();
        const ag = ctx.createLinearGradient(ax, ay, ax, ay + ah);
        ag.addColorStop(0, '#df9f74');
        ag.addColorStop(0.55, '#bd7c52');
        ag.addColorStop(1, '#844e2d');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.roundRect(ax, ay, aw, ah, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(107, 62, 35, 0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    };
    drawAbPanel(rx - 36, ry + 10, 34, 44);
    drawAbPanel(rx + 2, ry + 10, 34, 44);
    [ry + 60, ry + 94, ry + 128].forEach(ay => {
        drawAbPanel(rx - 26, ay, 24, 29);
        drawAbPanel(rx + 2, ay, 24, 29);
    });

    const titleDenimPat = getDenimWeavePattern(ctx);

    // Popped collar on title art
    ctx.fillStyle = '#1b385c';
    ctx.beginPath();
    ctx.moveTo(rx - 52, ry - 8); ctx.lineTo(rx - 44, ry - 38); ctx.lineTo(rx - 18, ry - 26); ctx.lineTo(rx - 20, ry + 2);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx + 20, ry + 2); ctx.lineTo(rx + 18, ry - 26); ctx.lineTo(rx + 44, ry - 36); ctx.lineTo(rx + 50, ry - 6);
    ctx.closePath(); ctx.fill();

    // Left denim jacket panel with wash + weave
    const traceTL = () => {
        ctx.beginPath();
        ctx.moveTo(rx - 28, ry - 12); ctx.lineTo(rx - 116, ry + 16);
        ctx.lineTo(rx - 138, ry + 225); ctx.lineTo(rx - 24, ry + 225);
        ctx.closePath();
    };
    const dLeftGrad = ctx.createLinearGradient(rx - 140, ry, rx - 18, ry + 220);
    dLeftGrad.addColorStop(0, '#1e3a5f');
    dLeftGrad.addColorStop(0.5, '#1b3658');
    dLeftGrad.addColorStop(1, '#112540');
    traceTL(); ctx.fillStyle = dLeftGrad; ctx.fill();
    ctx.save(); traceTL(); ctx.clip();
    const tWashL = ctx.createRadialGradient(rx - 68, ry + 58, 10, rx - 68, ry + 75, 95);
    tWashL.addColorStop(0, 'rgba(74, 120, 168, 0.72)');
    tWashL.addColorStop(1, 'rgba(74, 120, 168, 0)');
    ctx.fillStyle = tWashL; ctx.fillRect(rx - 142, ry - 16, 125, 245);
    if (titleDenimPat) { ctx.fillStyle = titleDenimPat; ctx.fillRect(rx - 142, ry - 16, 125, 245); }
    ctx.restore();

    // Right denim jacket panel with wash + weave
    const traceTR = () => {
        ctx.beginPath();
        ctx.moveTo(rx + 28, ry - 12); ctx.lineTo(rx + 104, ry + 18);
        ctx.lineTo(rx + 118, ry + 225); ctx.lineTo(rx + 24, ry + 225);
        ctx.closePath();
    };
    const dRightGrad = ctx.createLinearGradient(rx + 18, ry, rx + 125, ry + 220);
    dRightGrad.addColorStop(0, '#1e3a5f');
    dRightGrad.addColorStop(0.6, '#163152');
    dRightGrad.addColorStop(1, '#0f223b');
    traceTR(); ctx.fillStyle = dRightGrad; ctx.fill();
    ctx.save(); traceTR(); ctx.clip();
    const tWashR = ctx.createRadialGradient(rx + 62, ry + 58, 8, rx + 62, ry + 75, 85);
    tWashR.addColorStop(0, 'rgba(74, 120, 168, 0.62)');
    tWashR.addColorStop(1, 'rgba(74, 120, 168, 0)');
    ctx.fillStyle = tWashR; ctx.fillRect(rx + 20, ry - 16, 105, 245);
    if (titleDenimPat) { ctx.fillStyle = titleDenimPat; ctx.fillRect(rx + 20, ry - 16, 105, 245); }
    ctx.restore();

    // Raised plackets, flap pockets, dashed gold stitching & metallic buttons
    ctx.fillStyle = '#29507d';
    ctx.fillRect(rx - 36, ry - 10, 12, 235);
    ctx.fillRect(rx + 24, ry - 10, 12, 235);

    ctx.fillStyle = '#193354';
    ctx.beginPath(); ctx.roundRect(rx - 94, ry + 54, 48, 52, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(rx + 46, ry + 56, 44, 48, 4); ctx.fill();
    ctx.fillStyle = '#2b5484';
    ctx.beginPath();
    ctx.moveTo(rx - 96, ry + 48); ctx.lineTo(rx - 44, ry + 48); ctx.lineTo(rx - 44, ry + 56);
    ctx.lineTo(rx - 70, ry + 68); ctx.lineTo(rx - 96, ry + 56);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx + 44, ry + 50); ctx.lineTo(rx + 92, ry + 50); ctx.lineTo(rx + 92, ry + 58);
    ctx.lineTo(rx + 68, ry + 69); ctx.lineTo(rx + 44, ry + 58);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(rx - 94, ry + 54, 48, 52);
    ctx.strokeRect(rx + 46, ry + 56, 44, 48);
    ctx.beginPath();
    ctx.moveTo(rx - 34, ry - 8); ctx.lineTo(rx - 34, ry + 225);
    ctx.moveTo(rx + 34, ry - 8); ctx.lineTo(rx + 34, ry + 225);
    ctx.stroke();
    ctx.setLineDash([]);

    [ry + 25, ry + 75, ry + 125, ry + 175].forEach(by => {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(rx + 30, by, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(rx + 28.8, by - 1.1, 1.4, 0, Math.PI * 2); ctx.fill();
    });

    ctx.save();
    ctx.translate(rx, ry - 74);
    // Flowing nape locks behind neck
    ctx.fillStyle = '#14161a';
    ctx.beginPath();
    ctx.moveTo(-28, 10); ctx.bezierCurveTo(-56, 20, -68, 42, -62, 64);
    ctx.quadraticCurveTo(-48, 58, -36, 42); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, 12); ctx.bezierCurveTo(52, 22, 62, 42, 56, 62);
    ctx.quadraticCurveTo(44, 56, 34, 40); ctx.closePath(); ctx.fill();

    const rFaceGrad = ctx.createRadialGradient(0, -6, 8, 0, 4, 64);
    rFaceGrad.addColorStop(0, '#c68b63');
    rFaceGrad.addColorStop(0.65, '#a86e48');
    rFaceGrad.addColorStop(1, '#835131');
    ctx.fillStyle = rFaceGrad;
    ctx.beginPath();
    ctx.moveTo(-43, -24);
    ctx.quadraticCurveTo(-44, -62, 0, -62);
    ctx.quadraticCurveTo(44, -62, 43, -24);
    ctx.lineTo(41, 14);
    ctx.quadraticCurveTo(38, 48, 16, 58);
    ctx.quadraticCurveTo(0, 63, -16, 58);
    ctx.quadraticCurveTo(-38, 48, -41, 14);
    ctx.closePath(); ctx.fill();

    [-18, 18].forEach(ex => {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.ellipse(ex, -4, 9.5, 4.1, ex < 0 ? 0.14 : -0.14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#100805';
        ctx.beginPath(); ctx.arc(ex, -4, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(ex - 1.4, -5.2, 1.35, 0, Math.PI * 2); ctx.fill();
    });

    ctx.strokeStyle = '#07090e';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-29, -8); ctx.lineTo(-8, -4.5);
    ctx.moveTo(29, -8); ctx.lineTo(8, -4.5);
    ctx.stroke();

    ctx.strokeStyle = '#0a0d14';
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.moveTo(-34, -15); ctx.quadraticCurveTo(-18, -12, -4.2, -4.8);
    ctx.moveTo(34, -15); ctx.quadraticCurveTo(18, -12, 4.2, -4.8);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(48, 16, 6, 0.88)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-3.0, -16); ctx.quadraticCurveTo(-1.8, -10, -2.4, -4);
    ctx.moveTo(3.0, -16); ctx.quadraticCurveTo(1.8, -10, 2.4, -4);
    ctx.stroke();

    const traceTitleSnarl = (ins) => {
        ctx.beginPath();
        ctx.moveTo(-26 + ins, 22 + ins * 0.55);
        ctx.bezierCurveTo(-10, 18.5 + ins, 10, 18.5 + ins, 26 - ins, 22 + ins * 0.55);
        ctx.quadraticCurveTo(24 - ins * 0.85, 34, 18 - ins * 0.7, 40 - ins * 0.7);
        ctx.quadraticCurveTo(0, 43.2 - ins, -18 + ins * 0.7, 40 - ins * 0.7);
        ctx.quadraticCurveTo(-24 + ins * 0.85, 34, -26 + ins, 22 + ins * 0.55);
        ctx.closePath();
    };
    traceTitleSnarl(0);
    ctx.fillStyle = '#180406';
    ctx.fill();
    ctx.strokeStyle = '#2b080c';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    traceTitleSnarl(2.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.save();
    traceTitleSnarl(2.2);
    ctx.clip();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-25, 29.5);
    ctx.quadraticCurveTo(0, 32.5, 25, 29.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.62)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    [-16, -10.5, -5.2, 0, 5.2, 10.5, 16].forEach(txLine => {
        ctx.moveTo(txLine, 18); ctx.lineTo(txLine, 43);
    });
    ctx.stroke();
    ctx.restore();

    // Multi-layered wavy center-parted front hair + outward-flicking temple locks
    ctx.fillStyle = '#090b0f';
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.bezierCurveTo(-36, -68, -56, -42, -52, 2);
    ctx.quadraticCurveTo(-40, -10, -34, -28);
    ctx.quadraticCurveTo(-18, -44, 0, -43);
    ctx.quadraticCurveTo(18, -44, 34, -28);
    ctx.quadraticCurveTo(40, -10, 52, 2);
    ctx.bezierCurveTo(56, -42, 36, -68, 0, -64);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#14161a';
    ctx.beginPath();
    ctx.moveTo(0, -45); ctx.bezierCurveTo(-20, -48, -40, -32, -46, -6);
    ctx.quadraticCurveTo(-50, 8, -58, 14); ctx.quadraticCurveTo(-44, 14, -38, -2);
    ctx.bezierCurveTo(-28, -24, -14, -38, 0, -41);
    ctx.bezierCurveTo(14, -38, 28, -24, 38, -2);
    ctx.quadraticCurveTo(44, 14, 58, 14); ctx.quadraticCurveTo(50, 8, 46, -6);
    ctx.bezierCurveTo(40, -32, 20, -48, 0, -45);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-36, -42); ctx.bezierCurveTo(-22, -52, -8, -52, -2, -44);
    ctx.moveTo(2, -44); ctx.bezierCurveTo(8, -52, 22, -52, 36, -42);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
}

function drawAlleyFullBleedBackdrop(ctx, canvasW, canvasH, time, opts) {
    const o = opts || {};
    const lightLv = typeof o.lightLevel === 'number' ? Math.max(0, Math.min(1, o.lightLevel)) : 1;
    const neonAlpha = typeof o.neonAlpha === 'number' ? Math.max(0, Math.min(1, o.neonAlpha)) : 1;
    const sparkIntensity = typeof o.sparkIntensity === 'number' ? Math.max(0, Math.min(1, o.sparkIntensity)) : 0.45;
    const t = time || 0;

    ctx.save();
    // 1. Deep night sky & horizon gradient
    const sky = ctx.createLinearGradient(0, 0, 0, canvasH);
    sky.addColorStop(0, '#050814');
    sky.addColorStop(0.45, lightLv > 0.15 ? '#182438' : '#090d18');
    sky.addColorStop(0.78, lightLv > 0.15 ? '#263348' : '#0d1322');
    sky.addColorStop(1, '#06080f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // 2. Distant alley building silhouette
    const midX = canvasW * 0.5;
    const bldW = Math.min(canvasW * 0.46, Math.max(canvasW * 0.24, canvasH * 0.34));
    const bldX = midX - bldW * 0.5;
    const bldTop = canvasH * 0.14;
    const bldH = canvasH * 0.64;
    ctx.fillStyle = lightLv > 0.1 ? '#1e293b' : '#080c14';
    ctx.fillRect(bldX, bldTop, bldW, bldH);

    const winCols = 4;
    const winRows = 7;
    const winCellW = bldW / (winCols + 1);
    const winCellH = bldH / (winRows + 2);
    for (let r = 0; r < winRows; r++) {
        for (let c = 0; c < winCols; c++) {
            const seed = (r * 19 + c * 11) % 7;
            if (seed === 0 || seed === 4) continue;
            const wx = bldX + winCellW * (c + 0.65);
            const wy = bldTop + winCellH * (r + 0.8);
            const wAlpha = (0.12 + lightLv * 0.48) * (seed === 2 ? 0.65 : 1);
            ctx.fillStyle = seed % 2 === 0
                ? `rgba(253, 224, 71, ${wAlpha})`
                : `rgba(125, 211, 252, ${wAlpha})`;
            ctx.fillRect(wx, wy, Math.max(6, winCellW * 0.46), Math.max(8, winCellH * 0.52));
        }
    }

    // 3. Left & Right perspective alley walls
    const wallInnerL = bldX;
    const wallInnerR = bldX + bldW;
    const wallTopY = canvasH * 0.15;
    const wallBotY = canvasH * 0.78;

    const lWall = ctx.createLinearGradient(0, 0, wallInnerL, 0);
    lWall.addColorStop(0, '#0f131b');
    lWall.addColorStop(0.65, lightLv > 0.15 ? '#2c3442' : '#111622');
    lWall.addColorStop(1, '#181e29');
    ctx.fillStyle = lWall;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(wallInnerL, wallTopY);
    ctx.lineTo(wallInnerL, wallBotY);
    ctx.lineTo(0, canvasH * 0.92);
    ctx.closePath();
    ctx.fill();

    const rWall = ctx.createLinearGradient(wallInnerR, 0, canvasW, 0);
    rWall.addColorStop(0, '#181e29');
    rWall.addColorStop(0.35, lightLv > 0.15 ? '#2c3442' : '#111622');
    rWall.addColorStop(1, '#0d1017');
    ctx.fillStyle = rWall;
    ctx.beginPath();
    ctx.moveTo(canvasW, 0);
    ctx.lineTo(wallInnerR, wallTopY);
    ctx.lineTo(wallInnerR, wallBotY);
    ctx.lineTo(canvasW, canvasH * 0.92);
    ctx.closePath();
    ctx.fill();

    // 4. Alley streetlamps & volumetric glows
    if (lightLv > 0.02) {
        const lampSpots = [
            { x: wallInnerL * 0.42, y: canvasH * 0.24, r: Math.max(canvasW, canvasH) * 0.24, rgb: '251, 146, 60' },
            { x: wallInnerR + (canvasW - wallInnerR) * 0.58, y: canvasH * 0.24, r: Math.max(canvasW, canvasH) * 0.24, rgb: '56, 189, 248' },
            { x: midX, y: canvasH * 0.26, r: Math.max(canvasW, canvasH) * 0.30, rgb: '253, 224, 71' }
        ];
        for (let i = 0; i < lampSpots.length; i++) {
            const lp = lampSpots[i];
            const g = ctx.createRadialGradient(lp.x, lp.y, 4, lp.x, lp.y, lp.r);
            g.addColorStop(0, `rgba(${lp.rgb}, ${0.36 * lightLv})`);
            g.addColorStop(0.45, `rgba(${lp.rgb}, ${0.14 * lightLv})`);
            g.addColorStop(1, `rgba(${lp.rgb}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(lp.x, lp.y, lp.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 5. Left Crimson Neon (酒 BAR) & Right Cyan Neon (闘 24H)
    if (neonAlpha > 0.02) {
        const signScale = Math.max(0.55, Math.min(1.25, Math.min(canvasW, canvasH) / 480));
        const lSignX = Math.max(48 * signScale, wallInnerL * 0.48);
        const rSignX = Math.min(canvasW - 48 * signScale, wallInnerR + (canvasW - wallInnerR) * 0.52);
        const signY = canvasH * 0.30;

        // Left crimson neon
        ctx.save();
        ctx.translate(lSignX, signY);
        ctx.scale(signScale, signScale);
        ctx.transform(1, 0.14, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(15, 23, 42, ${0.85 * neonAlpha})`;
        ctx.fillRect(-46, -22, 92, 44);
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.95 * neonAlpha})`;
        ctx.lineWidth = 2.6;
        ctx.strokeRect(-44, -20, 88, 40);
        const nGL = ctx.createRadialGradient(0, 0, 4, 0, 0, 72);
        nGL.addColorStop(0, `rgba(244, 63, 94, ${0.32 * neonAlpha})`);
        nGL.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = nGL;
        ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(253, 164, 175, ${neonAlpha})`;
        ctx.font = '900 16px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('酒 BAR', 0, 6);
        ctx.restore();

        // Right cyan neon
        ctx.save();
        ctx.translate(rSignX, signY);
        ctx.scale(signScale, signScale);
        ctx.transform(1, -0.14, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(9, 13, 24, ${0.88 * neonAlpha})`;
        ctx.fillRect(-46, -22, 92, 44);
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.95 * neonAlpha})`;
        ctx.lineWidth = 2.6;
        ctx.strokeRect(-44, -20, 88, 40);
        const nGR = ctx.createRadialGradient(0, 0, 4, 0, 0, 72);
        nGR.addColorStop(0, `rgba(34, 211, 238, ${0.30 * neonAlpha})`);
        nGR.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = nGR;
        ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(165, 243, 252, ${neonAlpha})`;
        ctx.font = '900 16px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('闘 24H', 0, 6);
        ctx.restore();
    }

    // 6. Wet asphalt floor + reflections
    const roadG = ctx.createLinearGradient(0, wallBotY, 0, canvasH);
    roadG.addColorStop(0, '#111827');
    roadG.addColorStop(0.5, '#090d16');
    roadG.addColorStop(1, '#04060a');
    ctx.fillStyle = roadG;
    ctx.beginPath();
    ctx.moveTo(0, canvasH * 0.92);
    ctx.lineTo(wallInnerL, wallBotY);
    ctx.lineTo(wallInnerR, wallBotY);
    ctx.lineTo(canvasW, canvasH * 0.92);
    ctx.lineTo(canvasW, canvasH);
    ctx.lineTo(0, canvasH);
    ctx.closePath();
    ctx.fill();

    if (neonAlpha > 0.05) {
        ctx.fillStyle = `rgba(244, 63, 94, ${0.14 * neonAlpha})`;
        ctx.beginPath(); ctx.ellipse(canvasW * 0.24, canvasH * 0.89, canvasW * 0.16, canvasH * 0.03, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(34, 211, 238, ${0.13 * neonAlpha})`;
        ctx.beginPath(); ctx.ellipse(canvasW * 0.76, canvasH * 0.89, canvasW * 0.16, canvasH * 0.03, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 7. Rising ember sparks
    if (sparkIntensity > 0.02) {
        const sparkCount = Math.round(44 * sparkIntensity);
        for (let i = 0; i < sparkCount; i++) {
            const seed = (i * 137.508) % 1;
            const speedY = 0.0022 + (i % 5) * 0.00055;
            const prog = (seed + t * speedY) % 1;
            const sx = (((i * 73 + 29) % 100) / 100) * canvasW + Math.sin(t * 0.04 + i) * (canvasW * 0.025);
            const sy = canvasH * (1.02 - prog * 1.06);
            const sr = Math.max(1.2, (1.4 + (i % 3) * 0.9) * (Math.min(canvasW, canvasH) / 480));
            const alpha = Math.sin(prog * Math.PI) * (0.45 + 0.45 * sparkIntensity);
            ctx.fillStyle = i % 3 === 0
                ? `rgba(254, 240, 138, ${alpha})`
                : (i % 2 === 0 ? `rgba(251, 146, 60, ${alpha})` : `rgba(239, 68, 68, ${alpha})`);
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
}

function drawTitleSceneResponsive(ctx, canvasW, canvasH, dpr, time, opts) {
    const scaleDpr = dpr || 1;
    const cssH = canvasH / scaleDpr;
    const aspect = canvasW / Math.max(1, canvasH);
    const isPortrait = aspect < 0.95;
    const isCompactLandscape = !isPortrait && cssH <= 480;

    drawAlleyFullBleedBackdrop(ctx, canvasW, canvasH, time, {
        lightLevel: 1,
        neonAlpha: 1,
        sparkIntensity: 0.42
    });

    // Framing the two protagonists (x: 214..712 -> center 463, y: 108..522)
    let figScale, targetBottomY;
    if (isPortrait) {
        figScale = Math.min((canvasW * 0.98) / 506, (canvasH * 0.60) / 418);
        targetBottomY = canvasH * 0.805;
    } else if (isCompactLandscape) {
        figScale = Math.min((canvasW * 0.92) / 540, (canvasH * 0.79) / 420);
        targetBottomY = canvasH * 0.96;
    } else {
        figScale = Math.min((canvasW * 0.92) / 580, (canvasH * 0.86) / 424);
        targetBottomY = canvasH * 0.965;
    }
    const targetCenterX = canvasW * 0.5;
    const tx = targetCenterX - 463 * figScale;
    const ty = targetBottomY - 522 * figScale;

    // Subtle rim glow behind both fighters
    ctx.save();
    const backGlow = ctx.createRadialGradient(targetCenterX, targetBottomY - 220 * figScale, 12, targetCenterX, targetBottomY - 220 * figScale, 320 * figScale);
    backGlow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    backGlow.addColorStop(0.55, 'rgba(239, 68, 68, 0.10)');
    backGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = backGlow;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();

    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(figScale, figScale);
    drawTitlePhotoRecreation(ctx, time, { skipBackdrop: true });
    ctx.restore();

    // Smooth bottom vignette so lower waist blends behind TAP TO START
    ctx.save();
    const botFadeStart = isPortrait ? canvasH * 0.76 : canvasH * 0.78;
    const botVig = ctx.createLinearGradient(0, botFadeStart, 0, canvasH);
    botVig.addColorStop(0, 'rgba(5, 7, 14, 0)');
    botVig.addColorStop(0.55, 'rgba(5, 7, 14, 0.62)');
    botVig.addColorStop(1, 'rgba(5, 7, 14, 0.92)');
    ctx.fillStyle = botVig;
    ctx.fillRect(0, botFadeStart, canvasW, canvasH - botFadeStart);
    ctx.restore();
}

function drawOpEyeCutinRyuji(ctx, cx, cy, bandW, bandH, eyeGleam) {
    ctx.save();
    const bg = ctx.createLinearGradient(cx - bandW * 0.5, cy, cx + bandW * 0.5, cy);
    bg.addColorStop(0, '#071324');
    bg.addColorStop(0.5, '#0f2847');
    bg.addColorStop(1, '#09111f');
    ctx.fillStyle = bg;
    ctx.fillRect(cx - bandW * 0.55, cy - bandH * 0.65, bandW * 1.1, bandH * 1.3);

    // Speed lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
        const ly = cy + i * (bandH * 0.085);
        ctx.beginPath();
        ctx.moveTo(cx - bandW * 0.52, ly);
        ctx.lineTo(cx + bandW * 0.52, ly - bandH * 0.06);
        ctx.stroke();
    }

    const s = bandH / 100;
    ctx.translate(cx, cy + bandH * 0.06);
    ctx.scale(s, s);

    // Skin shadow mask
    const faceG = ctx.createRadialGradient(0, 0, 12, 0, 0, 120);
    faceG.addColorStop(0, '#c68a62');
    faceG.addColorStop(0.7, '#9c623d');
    faceG.addColorStop(1, '#58321b');
    ctx.fillStyle = faceG;
    ctx.fillRect(-130, -56, 260, 112);

    // Intense glare eyes (Ryuji)
    [-46, 46].forEach((ex, idx) => {
        const tilt = idx === 0 ? 0.16 : -0.16;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(ex, 0, 26, 11, tilt, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ex, 0, 22, 8.5, tilt, 0, Math.PI * 2);
        ctx.fill();

        // Sharp dark iris + cyan fighting gleam
        ctx.fillStyle = '#0f0805';
        ctx.beginPath();
        ctx.arc(ex + (idx === 0 ? 2 : -2), 0, 7.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(56, 189, 248, ${0.75 * eyeGleam})`;
        ctx.beginPath();
        ctx.arc(ex + (idx === 0 ? 2 : -2), 0, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 2, -2.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
    });

    // Furrowed angry brows & nose bridge creases
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-82, -22); ctx.quadraticCurveTo(-46, -18, -12, -5);
    ctx.moveTo(82, -22); ctx.quadraticCurveTo(46, -18, 12, -5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(54, 22, 8, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-5, -18); ctx.lineTo(-3, 2);
    ctx.moveTo(5, -18); ctx.lineTo(3, 2);
    ctx.stroke();

    // Flowing center-part dark hair locks sweeping across forehead
    ctx.fillStyle = '#080a0f';
    ctx.beginPath();
    ctx.moveTo(-140, -60);
    ctx.lineTo(140, -60);
    ctx.lineTo(130, -10);
    ctx.quadraticCurveTo(95, -24, 65, -36);
    ctx.quadraticCurveTo(28, -42, 0, -24);
    ctx.quadraticCurveTo(-28, -42, -65, -36);
    ctx.quadraticCurveTo(-95, -24, -130, -10);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-78, -40); ctx.quadraticCurveTo(-42, -46, -14, -30);
    ctx.moveTo(78, -40); ctx.quadraticCurveTo(42, -46, 14, -30);
    ctx.stroke();

    ctx.restore();
}

function drawOpEyeCutinTakeshi(ctx, cx, cy, bandW, bandH, eyeGleam) {
    ctx.save();
    const bg = ctx.createLinearGradient(cx - bandW * 0.5, cy, cx + bandW * 0.5, cy);
    bg.addColorStop(0, '#1f070b');
    bg.addColorStop(0.5, '#471017');
    bg.addColorStop(1, '#120508');
    ctx.fillStyle = bg;
    ctx.fillRect(cx - bandW * 0.55, cy - bandH * 0.65, bandW * 1.1, bandH * 1.3);

    // Speed lines
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.30)';
    ctx.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
        const ly = cy + i * (bandH * 0.085);
        ctx.beginPath();
        ctx.moveTo(cx - bandW * 0.52, ly - bandH * 0.06);
        ctx.lineTo(cx + bandW * 0.52, ly);
        ctx.stroke();
    }

    const s = bandH / 100;
    ctx.translate(cx, cy + bandH * 0.06);
    ctx.scale(s, s);

    const faceG = ctx.createRadialGradient(0, 0, 14, 0, 0, 130);
    faceG.addColorStop(0, '#c58c65');
    faceG.addColorStop(0.68, '#9b6441');
    faceG.addColorStop(1, '#5d361d');
    ctx.fillStyle = faceG;
    ctx.fillRect(-130, -56, 260, 112);

    // Buzz-cut hairline shadow at top
    ctx.fillStyle = '#111318';
    ctx.beginPath();
    ctx.moveTo(-135, -58);
    ctx.lineTo(135, -58);
    ctx.lineTo(135, -34);
    ctx.quadraticCurveTo(0, -44, -135, -34);
    ctx.closePath();
    ctx.fill();

    // Intense boxer eyes (B-PAN)
    [-44, 44].forEach((ex, idx) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(ex, -2, 24, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ex, -2, 20, 7.8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1c120c';
        ctx.beginPath();
        ctx.arc(ex + (idx === 0 ? 1 : -1), -2, 7.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(251, 191, 36, ${0.75 * eyeGleam})`;
        ctx.beginPath();
        ctx.arc(ex + (idx === 0 ? 1 : -1), -2, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 2, -4.2, 2.2, 0, Math.PI * 2);
        ctx.fill();
    });

    // Heavy straight boxer brows
    ctx.strokeStyle = '#0c0e13';
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-78, -20); ctx.lineTo(-15, -13);
    ctx.moveTo(78, -20); ctx.lineTo(15, -13);
    ctx.stroke();

    // Red boxing glove silhouette raised near right cheek
    const gloveG = ctx.createRadialGradient(-98, 28, 6, -96, 34, 44);
    gloveG.addColorStop(0, '#f87171');
    gloveG.addColorStop(0.5, '#dc2626');
    gloveG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = gloveG;
    ctx.beginPath();
    ctx.ellipse(-98, 34, 38, 30, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawCinematicOpening(ctx, canvasW, canvasH, dpr, elapsedMs, time) {
    const ms = Math.max(0, Math.min(2500, elapsedMs || 0));
    const scaleDpr = dpr || 1;
    const cssH = canvasH / scaleDpr;
    const aspect = canvasW / Math.max(1, canvasH);
    const isPortrait = aspect < 0.95;
    const easeOutCubic = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

    // ACT 3 (1820ms - 2500ms): Flash -> Fighters revealed + Logo slam at top
    if (ms >= 1820) {
        const postMs = ms - 1820;
        const shakeAmt = postMs < 240 ? (1 - postMs / 240) * 6 * scaleDpr : 0;
        const sx = shakeAmt ? Math.sin(postMs * 0.45) * shakeAmt : 0;
        const sy = shakeAmt ? Math.cos(postMs * 0.61) * shakeAmt : 0;

        ctx.save();
        ctx.translate(sx, sy);
        drawTitleSceneResponsive(ctx, canvasW, canvasH, scaleDpr, time);
        ctx.restore();

        // Top logo impact slam (aligns with splash UI header)
        const slamP = easeOutCubic(Math.min(1, postMs / 280));
        const logoScale = 2.25 - 1.25 * slamP;
        const logoY = isPortrait ? canvasH * 0.115 : (cssH <= 480 ? canvasH * 0.12 : canvasH * 0.135);
        const logoX = canvasW * 0.5;
        const baseFontPx = isPortrait
            ? Math.max(28, canvasW * 0.088)
            : (cssH <= 480 ? Math.max(24, canvasH * 0.085) : Math.max(36, Math.min(canvasW * 0.048, 62)));

        if (postMs > 180 && postMs < 620) {
            const ringP = (postMs - 180) / 440;
            ctx.save();
            ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - ringP) * 0.72})`;
            ctx.lineWidth = Math.max(2, (1 - ringP) * 6 * scaleDpr);
            ctx.beginPath();
            ctx.ellipse(logoX, logoY, canvasW * 0.46 * ringP, canvasH * 0.09 * ringP, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        ctx.save();
        ctx.translate(logoX, logoY);
        ctx.scale(logoScale, logoScale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(baseFontPx)}px "Black Ops One", "Noto Sans JP", sans-serif`;
        ctx.lineWidth = Math.max(4, baseFontPx * 0.14);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.strokeText('BACK ALLEY BRAWL', 0, 0);
        const lgGrad = ctx.createLinearGradient(0, -baseFontPx * 0.5, 0, baseFontPx * 0.5);
        lgGrad.addColorStop(0, '#ffffff');
        lgGrad.addColorStop(0.55, '#e2e8f0');
        lgGrad.addColorStop(1, '#ef4444');
        ctx.fillStyle = lgGrad;
        ctx.fillText('BACK ALLEY BRAWL', 0, 0);
        ctx.restore();

        // White-amber flash decaying smoothly
        if (postMs < 460) {
            const flashA = Math.pow(1 - postMs / 460, 1.5) * 0.94;
            ctx.save();
            ctx.fillStyle = `rgba(255, 250, 235, ${flashA})`;
            ctx.fillRect(0, 0, canvasW, canvasH);
            ctx.restore();
        }
        return;
    }

    // ACT 1 & ACT 2 (0 - 1820ms): Alley ignition + sparks + crossing eye cut-ins
    let lightLv = 0;
    let neonAlpha = 0;
    if (ms < 120) {
        lightLv = 0.04;
        neonAlpha = 0;
    } else if (ms < 210) {
        lightLv = 0.38;
        neonAlpha = 0.55;
    } else if (ms < 280) {
        lightLv = 0.12;
        neonAlpha = 0.18;
    } else if (ms < 420) {
        lightLv = 0.65;
        neonAlpha = 0.80;
    } else {
        lightLv = 0.85 + 0.15 * Math.min(1, (ms - 420) / 360);
        neonAlpha = 0.92 + 0.08 * Math.sin(ms * 0.05);
    }

    drawAlleyFullBleedBackdrop(ctx, canvasW, canvasH, time, {
        lightLevel: lightLv,
        neonAlpha: neonAlpha,
        sparkIntensity: ms < 180 ? 0.35 : 1.0
    });

    // ACT 2 (680ms - 1820ms): Crossing Eye Cut-Ins
    if (ms >= 680) {
        const slideP = easeOutCubic(Math.min(1, (ms - 680) / 340));
        const eyeGleam = 0.72 + 0.28 * Math.sin(ms * 0.04);
        const dimA = 0.74 * slideP;

        ctx.save();
        ctx.fillStyle = `rgba(3, 5, 12, ${dimA})`;
        ctx.fillRect(0, 0, canvasW, canvasH);
        ctx.restore();

        const bandW = isPortrait ? canvasW * 0.92 : canvasW * 0.78;
        const bandH = isPortrait ? canvasH * 0.17 : canvasH * 0.24;
        const skew = bandH * 0.32;

        // Left cut-in: Ryuji (slides in from left)
        const ryujiTargetX = isPortrait ? canvasW * 0.48 : canvasW * 0.42;
        const ryujiX = (-bandW * 0.65) + (ryujiTargetX + bandW * 0.65) * slideP;
        const ryujiY = isPortrait ? canvasH * 0.36 : canvasH * 0.35;

        const traceRyujiBand = () => {
            ctx.beginPath();
            ctx.moveTo(ryujiX - bandW * 0.5 + skew, ryujiY - bandH * 0.5);
            ctx.lineTo(ryujiX + bandW * 0.5 + skew, ryujiY - bandH * 0.5);
            ctx.lineTo(ryujiX + bandW * 0.5 - skew, ryujiY + bandH * 0.5);
            ctx.lineTo(ryujiX - bandW * 0.5 - skew, ryujiY + bandH * 0.5);
            ctx.closePath();
        };
        ctx.save();
        traceRyujiBand();
        ctx.save();
        ctx.clip();
        drawOpEyeCutinRyuji(ctx, ryujiX, ryujiY, bandW, bandH, eyeGleam);
        ctx.restore();
        traceRyujiBand();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(2.5, 3.2 * scaleDpr);
        ctx.stroke();
        ctx.restore();

        // Right cut-in: Takeshi / B-PAN (slides in from right)
        const bpanTargetX = isPortrait ? canvasW * 0.52 : canvasW * 0.58;
        const bpanX = (canvasW + bandW * 0.65) - (canvasW + bandW * 0.65 - bpanTargetX) * slideP;
        const bpanY = isPortrait ? canvasH * 0.59 : canvasH * 0.62;

        const traceBpanBand = () => {
            ctx.beginPath();
            ctx.moveTo(bpanX - bandW * 0.5 + skew, bpanY - bandH * 0.5);
            ctx.lineTo(bpanX + bandW * 0.5 + skew, bpanY - bandH * 0.5);
            ctx.lineTo(bpanX + bandW * 0.5 - skew, bpanY + bandH * 0.5);
            ctx.lineTo(bpanX - bandW * 0.5 - skew, bpanY + bandH * 0.5);
            ctx.closePath();
        };
        ctx.save();
        traceBpanBand();
        ctx.save();
        ctx.clip();
        drawOpEyeCutinTakeshi(ctx, bpanX, bpanY, bandW, bandH, eyeGleam);
        ctx.restore();
        traceBpanBand();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = Math.max(2.5, 3.2 * scaleDpr);
        ctx.stroke();
        ctx.restore();

        // Central cross-spark clash once cut-ins meet
        if (ms >= 1020) {
            const clashP = Math.min(1, (ms - 1020) / 780);
            const midY = (ryujiY + bpanY) * 0.5;
            ctx.save();
            ctx.strokeStyle = `rgba(254, 240, 138, ${0.55 + 0.4 * Math.sin(ms * 0.08)})`;
            ctx.lineWidth = Math.max(2, (2.2 + clashP * 2.5) * scaleDpr);
            ctx.beginPath();
            ctx.moveTo(canvasW * 0.1, midY + canvasH * 0.02);
            ctx.lineTo(canvasW * 0.44, midY - canvasH * 0.01);
            ctx.lineTo(canvasW * 0.56, midY + canvasH * 0.012);
            ctx.lineTo(canvasW * 0.9, midY - canvasH * 0.02);
            ctx.stroke();
            ctx.restore();
        }
    }
}

function updateTyrantHeadScale(f) {
    if (f.faceState === 'special') {
        f._tyrAge = (f._tyrAge || 0) + 1;
        const a = f._tyrAge;
        f._tyrHS = a <= 6 ? 1 + 1.65 * (a / 6) : (a <= 12 ? 2.65 - 0.15 * ((a - 6) / 6) : 2.5);
    } else {
        f._tyrAge = 0;
        let h = 1 + ((f._tyrHS || 1) - 1) * 0.72;
        f._tyrHS = (h < 1.02) ? 1 : h;
    }
    return f._tyrHS || 1;
}

function drawTyrant_body(ctx) {
    const t = this.animTime;
    const breath = Math.sin(t * 0.1) * 2.5;
    const isFishFlop = (this.state === 'attack' && (this.attackType === 'special' || this.attackType === 'super'));

    let hipX = -4;
    let hipY = -124 + breath * 0.6;
    let torsoLean = 0.04;
    let lFootX = -16, lFootY = -4;
    let lKneeX = -12, lKneeY = -64;
    let rKneeX = 38, rKneeY = -148 + breath;
    let rFootX = 62, rFootY = -88 + breath;

    let lElbowX = -46, lElbowY = -196 - breath;
    let lHandX = -78, lHandY = -164 + breath;
    let rElbowX = 28, rElbowY = -214 - breath;
    let rHandX = 68, rHandY = -192 + breath;

    if (this.state === 'walk') {
        const cycle = t * 0.28;
        lFootX = -14 + Math.sin(cycle) * 26;
        lKneeY = -62 - Math.abs(Math.cos(cycle)) * 14;
        rKneeX = 36 + Math.cos(cycle) * 14;
        rFootX = 60 + Math.sin(cycle) * 18;
    } else if (this.state === 'crouch') {
        hipY = -92;
        rKneeY = -118; rFootY = -58;
        lElbowY = -158; rElbowY = -168;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(0, 110);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vrT = this.attackVariant || this.attackType || '';
        if (this.attackType === 'light') {
            const ext = (f >= 3 && f <= 11) ? 1 : 0.25;
            if (vrT === 'chainLight') {
                // 伸縮・高速ツッコミ連打（両長腕交互ラッシュ！）
                const alt = (f % 4 < 2) ? 1 : -1;
                torsoLean = 0.34 * ext;
                rElbowX = 58 + ext * 48; rElbowY = -190 + alt * 12;
                rHandX = 82 + ext * 114; rHandY = -168 + alt * 16;
                lElbowX = 36 + ext * 42; lElbowY = -178 - alt * 12;
                lHandX = 64 + ext * 96;  lHandY = -152 - alt * 16;
            } else {
                torsoLean = 0.24 * ext;
                rElbowX = 56 + ext * 44; rElbowY = -194;
                rHandX = 76 + ext * 102; rHandY = -172;
            }
        } else if (this.attackType === 'heavy') {
            const active = (f >= 5 && f <= 17);
            if (vrT === 'comboHeavy') {
                // 長腕・横なぎ鞭打ち（左長腕を大きく前に振り抜く！）
                torsoLean = active ? 0.36 : -0.18;
                lElbowX = active ? 66 : -54; lElbowY = -172;
                lHandX = active ? 186 : -94; lHandY = -148;
                rElbowX = -22; rElbowY = -200; rHandX = -52; rHandY = -178;
            } else if (vrT === 'chainLow') {
                // 怪鳥長脚・低空すくい蹴り（地面スレスレから上へ蹴り上げ！）
                hipY = active ? -104 : -84;
                torsoLean = active ? -0.34 : 0.22;
                rKneeX = active ? 76 : 36; rKneeY = active ? -92 : -44;
                rFootX = active ? 178 : 72; rFootY = active ? -128 : -10;
            } else if (vrT === 'chainFwd') {
                // 鮮魚ビチビチ・低空バタつき突撃（体を前傾うねらせて突貫！）
                const wiggle = Math.sin(f * 1.55);
                hipY = -98 - Math.abs(wiggle) * 18;
                torsoLean = 0.52 + wiggle * 0.24;
                rElbowX = 68; rElbowY = -148 + wiggle * 28;
                rHandX = 166; rHandY = -126 - wiggle * 24;
                lElbowX = 34; lElbowY = -162 - wiggle * 22;
                lHandX = 128; lHandY = -144 + wiggle * 24;
                rKneeX = 54; rKneeY = -88; rFootX = 132; rFootY = -72;
            } else if (vrT === 'heavy2') {
                // 怪鳥・超伸縮ギロチン踵落とし〆（天高く伸ばして叩き落とす！）
                torsoLean = active ? 0.30 : -0.34;
                rKneeX = active ? 82 : 24; rKneeY = active ? -126 : -214;
                rFootX = active ? 196 : 64; rFootY = active ? -48 : -278;
                rHandX = 88; rHandY = -172;
            } else if (vrT === 'comboFinish') {
                // 暴走生物兵器・全肢同時クラッシュ〆（両腕＋長脚フル伸縮！）
                hipY = active ? -136 : -112;
                torsoLean = active ? 0.16 : -0.26;
                rElbowX = active ? 78 : -14; rElbowY = -214;
                rHandX = active ? 204 : 20;  rHandY = -196;
                lElbowX = active ? 68 : -54; lElbowY = -168;
                lHandX = active ? 188 : -86; lHandY = -142;
                rKneeX = active ? 84 : 32;   rKneeY = -118;
                rFootX = active ? 198 : 54;  rFootY = -96;
            } else if (active) {
                torsoLean = -0.22;
                rKneeX = 74; rKneeY = -142;
                rFootX = 188; rFootY = -148;
            }
        } else if (isFishFlop) {
            const flopSpeed = this.attackType === 'super' ? 1.85 : 1.45;
            const flop = Math.sin(f * flopSpeed);
            const flopCos = Math.cos(f * flopSpeed);
            const bounceH = Math.abs(Math.sin(f * 0.65)) * 68;
            ctx.translate(18, -110 - bounceH);
            ctx.rotate(1.18 + flop * 0.68);
            ctx.translate(-18, 110);

            hipX = 0; hipY = -112;
            torsoLean = flop * 0.55;
            lElbowX = -48 + flop * 38; lElbowY = -188 + flopCos * 35;
            lHandX = -88 - flop * 46;  lHandY = -155 - flopCos * 48;
            rElbowX = 48 - flop * 38;  rElbowY = -196 - flopCos * 35;
            rHandX = 92 + flop * 48;   rHandY = -165 + flopCos * 48;
            lKneeX = -32 + flopCos * 36; lKneeY = -58;
            lFootX = -56 - flop * 54;    lFootY = -8 + flopCos * 34;
            rKneeX = 42 - flopCos * 36;  rKneeY = -72;
            rFootX = 72 + flop * 54;     rFootY = -18 - flopCos * 34;

            ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
            ctx.lineWidth = 4;
            for (let i = 0; i < 4; i++) {
                const ang = f * 0.9 + i * 1.57;
                ctx.beginPath();
                ctx.arc(0, -112, 68 + (i % 2) * 22, ang, ang + 0.85);
                ctx.stroke();
            }
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 62;
    const shoulderCenterY = hipY - cosT * 62;
    const skinLight = '#e2e8f0';
    const skinDark = '#cbd5e1';
    const skinBorder = '#475569';

    const drawKungFuLongArm = (sx, sy, ex, ey, hx, hy, isFront) => {
        const giRed = isFront ? '#dc2626' : '#991b1b';
        const skinCol = isFront ? skinLight : skinDark;
        drawRoundedLimb(ctx, sx, sy, ex, ey, 9.5, 8.2, giRed, '#450a0a');
        const cuffX = ex + (hx - ex) * 0.36;
        const cuffY = ey + (hy - ey) * 0.36;
        drawRoundedLimb(ctx, ex, ey, cuffX, cuffY, 8.5, 8.0, '#f8fafc', '#64748b');
        drawRoundedLimb(ctx, cuffX, cuffY, hx, hy, 6.2, 5.2, skinCol, skinBorder);
        ctx.fillStyle = skinCol;
        ctx.strokeStyle = skinBorder;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(hx, hy, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    };

    drawKungFuLongArm(shoulderCenterX - 12, shoulderCenterY + 4, lElbowX, lElbowY, lHandX, lHandY, false);

    const drawKungFuLongLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
        const pantCol = isFront ? '#1e293b' : '#0f172a';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 11.5, 9.5, pantCol, '#020617');
        const shinWrapX = kx + (fx - kx) * 0.72;
        const shinWrapY = ky + (fy - ky) * 0.72;
        drawRoundedLimb(ctx, kx, ky, shinWrapX, shinWrapY, 9.5, 7.5, pantCol, '#020617');
        drawRoundedLimb(ctx, shinWrapX, shinWrapY, fx, fy, 6.8, 5.8, '#f8fafc', '#64748b');
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx - 7, fy - 4);
        ctx.lineTo(fx + 20, fy - 9);
        ctx.lineTo(fx + 14, fy + 6);
        ctx.lineTo(fx - 7, fy + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    };
    drawKungFuLongLeg(hipX - 6, hipY, lKneeX, lKneeY, lFootX, lFootY, false);
    drawKungFuLongLeg(hipX + 6, hipY, rKneeX, rKneeY, rFootX, rFootY, true);

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);
    const giGrad = ctx.createLinearGradient(-16, -66, 18, 8);
    giGrad.addColorStop(0, '#ef4444');
    giGrad.addColorStop(0.55, '#b91c1c');
    giGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = giGrad;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(-16, -64, 32, 70, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-10, -68, 20, 7);
    ctx.strokeRect(-10, -68, 20, 7);
    [-50, -38, -26].forEach(by => {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-5, by, 10, 2.2);
        ctx.beginPath(); ctx.arc(0, by + 1, 2.2, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-17.5, -10, 35, 9);
    ctx.strokeRect(-17.5, -10, 35, 9);

    // Head-only zoom during Tyrant special / super (body & hitbox untouched). Elastic 1.0 -> 2.65 -> 2.5, back to 1.0.
    const hs = updateTyrantHeadScale(this);
    const hT = this.animTime || 0;
    const hJit = hs > 1.5 ? [Math.sin(hT * 3.1) * 1.5, Math.cos(hT * 4.3) * 1.2] : [0, 0];
    const deferHead = hs > 1.05 && typeof ctx.getTransform === 'function' && typeof ctx.setTransform === 'function';
    let headMatrix = null;
    if (deferHead) {
        headMatrix = ctx.getTransform();
    } else {
        drawTyrantHead(ctx, 2 + hJit[0], -88 + hJit[1], hs, this.state === 'hit', this.state === 'attack');
    }
    ctx.restore();

    drawKungFuLongArm(shoulderCenterX + 10, shoulderCenterY + 4, rElbowX, rElbowY, rHandX, rHandY, true);

    if (deferHead && headMatrix) {
        // front-most: draw the enlarged head after arms/shoulders so nothing hides the face
        ctx.save();
        ctx.setTransform(headMatrix);
        drawTyrantHead(ctx, 2 + hJit[0], -88 + hJit[1], hs, this.state === 'hit', this.state === 'attack');
        ctx.restore();
    }
}

function drawIncho_body(ctx) {
    const t = this.animTime;
    const breath = Math.sin(t * 0.11) * 2.2;

    let hipX = -4;
    let hipY = -88 + breath * 0.5;
    let torsoLean = 0.05;
    let lFootX = -24, lFootY = -5;
    let rFootX = 24, rFootY = -5;
    let lHandX = -20, lHandY = -124 + breath;
    let rHandX = 44, rHandY = -132 + breath;

    let showCoinThrow = false;
    let showMoneySlap = false;
    let showLuxuryCar = false;
    let wadAngle = -0.25;

    if (this.state === 'walk') {
        const cycle = t * 0.27;
        const stride = Math.sin(cycle) * 24;
        lFootX = -6 + stride; rFootX = 6 - stride;
        lFootY = -5 - Math.max(0, Math.cos(cycle) * 11);
        rFootY = -5 - Math.max(0, -Math.cos(cycle) * 11);
        hipY = -86 + Math.abs(Math.sin(cycle)) * 4;
    } else if (this.state === 'crouch') {
        hipY = -66; torsoLean = 0.22;
        lHandY = -102; rHandY = -108;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 88);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vrI = this.attackVariant || this.attackType || '';
        if (this.attackType === 'light') {
            showCoinThrow = true;
            const ext = (f >= 3 && f <= 11) ? 1 : 0.25;
            torsoLean = (vrI === 'chainLight' ? 0.34 : 0.22) * ext;
            rHandX = 42 + ext * (vrI === 'chainLight' ? 56 : 44);
            rHandY = vrI === 'chainLight' ? -130 : -138;
            if (vrI === 'chainLight') { lHandX = 18 + ext * 38; lHandY = -124; }
        } else if (this.attackType === 'heavy') {
            const active = (f >= 5 && f <= 17);
            if (vrI === 'comboFinish') {
                // VIP黄金高級車・フルスロットル〆（黄金高級車を瞬間召喚！）
                showLuxuryCar = true;
                showMoneySlap = true;
                torsoLean = 0.32;
                rHandX = 72; rHandY = -146;
                wadAngle = 0.45;
            } else if (vrI === 'chainLow') {
                // 黄金カルテ・足元すくい上げ
                showMoneySlap = true;
                hipY = active ? -82 : -62;
                torsoLean = active ? -0.18 : 0.32;
                rHandX = active ? 86 : 24;
                rHandY = active ? -168 : -74;
                wadAngle = active ? -0.85 : 1.35;
            } else if (vrI === 'chainFwd') {
                // VIP札束・成金タックル突進
                showMoneySlap = true;
                showCoinThrow = active;
                hipY = -82;
                torsoLean = 0.46;
                rHandX = active ? 98 : 34; rHandY = -124;
                lHandX = active ? 62 : 12; lHandY = -128;
                wadAngle = 0.25;
            } else if (vrI === 'heavy2') {
                // 現金一括・札束タワー圧殺〆
                showMoneySlap = true;
                torsoLean = active ? 0.48 : -0.28;
                rHandX = active ? 92 : 4;
                rHandY = active ? -98 : -178;
                wadAngle = active ? 1.45 : -1.05;
            } else {
                showMoneySlap = true;
                torsoLean = active ? 0.38 : -0.18;
                rHandX = active ? 82 : 12;
                rHandY = active ? -128 : -156;
                wadAngle = active ? 0.85 : -0.75;
            }
        } else if (this.attackType === 'special' || this.attackType === 'super') {
            showLuxuryCar = true;
            torsoLean = 0.26;
            rHandX = 64; rHandY = -142;
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 56;
    const shoulderCenterY = hipY - cosT * 56;

    const drawDirectorArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 31, 31, 1, 'arm');
        const coatCol = isFront ? '#ffffff' : '#e2e8f0';
        const skinCol = isFront ? '#f2be9f' : '#d99b78';
        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 14, 12, coatCol, '#64748b');
        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 12, 9.5, coatCol, '#64748b');
        if (isFront) {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#713f12';
            ctx.lineWidth = 1.2;
            ctx.fillRect(hx - 8, hy - 5, 7, 10);
            ctx.strokeRect(hx - 8, hy - 5, 7, 10);
        }
        ctx.fillStyle = skinCol;
        ctx.strokeStyle = '#7c4a2d';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(hx + 5, hy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
    };

    drawDirectorArm(shoulderCenterX - 14, shoulderCenterY + 5, lHandX, lHandY, false);

    const lKnee = solveIK(hipX - 10, hipY, lFootX, lFootY, 40, 40, 1, 'leg');
    const rKnee = solveIK(hipX + 10, hipY, rFootX, rFootY, 40, 40, 1, 'leg');
    [
        [hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false],
        [hipX + 10, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true]
    ].forEach(([hx, hy, kx, ky, fx, fy, isFront]) => {
        const suitCol = isFront ? '#312e81' : '#1e1b4b';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 16, 13, suitCol, '#0f172a');
        drawRoundedLimb(ctx, kx, ky, fx, fy, 13, 10, suitCol, '#0f172a');
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(fx - 10, fy - 7, 27, 12, 4); ctx.fill(); ctx.stroke();
    });

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);

    const bellyGrad = ctx.createRadialGradient(10, -28, 5, 4, -28, 44);
    bellyGrad.addColorStop(0, '#581c87');
    bellyGrad.addColorStop(0.65, '#3b0764');
    bellyGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bellyGrad;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(6, -30, 35, 36, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.fillRect(-26, -10, 60, 8);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.4;
    ctx.fillRect(10, -12, 16, 12);
    ctx.strokeRect(10, -12, 16, 12);

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(8, -62); ctx.lineTo(18, -22); ctx.lineTo(11, -14); ctx.lineTo(4, -22);
    ctx.closePath();
    ctx.fill();

    const coatGrad = ctx.createLinearGradient(-28, -68, 12, 18);
    coatGrad.addColorStop(0, '#ffffff');
    coatGrad.addColorStop(0.6, '#f8fafc');
    coatGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = coatGrad;
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-26, -64);
    ctx.lineTo(4, -64);
    ctx.quadraticCurveTo(10, -24, 4, 14);
    ctx.lineTo(-28, 12);
    ctx.quadraticCurveTo(-34, -26, -26, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#bef264';
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-16, -48, 14, 9);
    ctx.strokeRect(-16, -48, 14, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-18, -40, 18, 14);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(-18, -40, 18, 14);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(6, -54, 14, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(12, -37, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#713f12';
    ctx.font = '900 10px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¥', 12, -33.5);

    drawInchoHead(ctx, 4, -68, 1.0, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    drawDirectorArm(shoulderCenterX + 10, shoulderCenterY + 6, rHandX, rHandY, true);
    drawMoneyWad(ctx, rHandX + 12, rHandY - 4, showMoneySlap ? wadAngle : -0.2, showMoneySlap ? 1.35 : 1.0, showMoneySlap);

    if (showCoinThrow) {
        const f = this.attackFrame;
        const reach = Math.min(1, f / 9) * 145;
        for (let i = 0; i < 6; i++) {
            const cx = rHandX + 18 + reach * ((i + 1) / 6) + Math.sin(f + i) * 6;
            const cy = rHandY - 12 + (i % 3 - 1) * 14;
            ctx.fillStyle = (i % 2 === 0) ? '#facc15' : '#e2e8f0';
            ctx.strokeStyle = '#713f12';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#713f12';
            ctx.font = '900 7px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('500', cx, cy + 2.5);
        }
    }

    if (showMoneySlap && this.attackFrame >= 6 && this.attackFrame <= 17) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(shoulderCenterX + 24, shoulderCenterY, 74, -0.55, 0.55);
        ctx.stroke();
    }

    if (showLuxuryCar) {
        const f = this.attackFrame;
        if (this.attackType === 'special' && f >= 8) {
            const carX = -15 + (f - 8) * 14;
            drawGoldenLuxuryCar(ctx, carX, 0, 1.18, f * 0.8);
        } else if (this.attackType === 'super') {
            const carX1 = ((f * 20) % 340) - 40;
            const carX2 = (((f * 20) + 170) % 340) - 40;
            drawGoldenLuxuryCar(ctx, carX1, -8, 1.12, f * 0.9);
            drawGoldenLuxuryCar(ctx, carX2, 4, 1.28, f * 0.9 + 1.5);
            for (let b = 0; b < 5; b++) {
                const bx = 20 + ((f * 19 + b * 43) % 190);
                const by = -180 + ((f * 11 + b * 37) % 140);
                drawMoneyWad(ctx, bx, by, f * 0.2 + b, 0.75, false);
            }
        }
    }
}

function drawBaby_body(ctx) {
    const t = this.animTime;
    const twitch = Math.sin(t * 0.28) * 1.6;

    let hipX = 2;
    let hipY = -44 + twitch * 0.5;
    let torsoLean = 0.16;
    let bounceY = 0;

    let lFootX = -16, lFootY = -3;
    let rFootX = 18, rFootY = -3;
    let lHandX = -18, lHandY = -66 + twitch;
    let rHandX = 30, rHandY = -68 - twitch;

    let showRattleFlurry = false;
    let showCleaverJump = false;
    let showChainsawRush = false;
    let cleaverAngle = -0.35;
    let rattleAngle = 0.25;

    if (this.state === 'walk') {
        const cycle = t * 0.48;
        const stride = Math.sin(cycle) * 20;
        lFootX = -4 + stride;
        rFootX = 4 - stride;
        lFootY = -3 - Math.max(0, Math.cos(cycle) * 10);
        rFootY = -3 - Math.max(0, -Math.cos(cycle) * 10);
        hipY = -42 - Math.abs(Math.sin(cycle * 2)) * 5;
        torsoLean = 0.28;
    } else if (this.state === 'crouch') {
        hipY = -32;
        torsoLean = 0.34;
        lHandY = -52;
        rHandY = -54;
    } else if (this.state === 'ko') {
        ctx.translate(0, -10);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(0, 45);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vrB = this.attackVariant || this.attackType || '';
        if (this.attackType === 'light') {
            showRattleFlurry = true;
            const ext = (f >= 2 && f <= 10) ? 1 : 0.3;
            if (vrB === 'chainLight') {
                // トゲ鉄球・ハイハイ高速連打
                hipY = -34;
                torsoLean = 0.48 * ext;
                lHandX = 32 + ext * 54;
                lHandY = -56 + Math.sin(f * 2.6) * 16;
                rHandX = 24 + ext * 36;
                rHandY = -54 - Math.sin(f * 2.6) * 12;
                rattleAngle = 1.35 + Math.sin(f * 2.6) * 0.7;
            } else {
                torsoLean = 0.32 * ext;
                lHandX = 26 + ext * 44;
                lHandY = -68 + Math.sin(f * 2.2) * 14;
                rattleAngle = 1.15 + Math.sin(f * 2.2) * 0.55;
            }
        } else if (this.attackType === 'heavy') {
            const active = (f >= 5 && f <= 16);
            if (vrB === 'comboHeavy') {
                // 大肉切り包丁・横なぎ断ち
                showCleaverJump = true;
                torsoLean = active ? 0.46 : -0.22;
                rHandX = active ? 68 : -8;
                rHandY = -62;
                cleaverAngle = active ? 0.25 : -1.25;
            } else if (vrB === 'chainLow') {
                // おむつスライディング・包丁すくい上げ
                showCleaverJump = true;
                hipY = active ? -48 : -28;
                torsoLean = active ? -0.26 : 0.44;
                rHandX = active ? 64 : 18;
                rHandY = active ? -96 : -32;
                cleaverAngle = active ? -0.95 : 1.55;
            } else if (vrB === 'chainFwd' || vrB === 'comboFinish') {
                // 暴走チェーンソー・よちよち突貫 ／ 凶器ミキサー・チェーンソー大暴走〆
                showChainsawRush = true;
                const isFinB = (vrB === 'comboFinish');
                const wave = Math.sin(f * (isFinB ? 2.0 : 1.5));
                bounceY = -Math.abs(Math.sin(f * 0.7)) * (isFinB ? 34 : 16);
                torsoLean = isFinB ? 0.44 : 0.38;
                rHandX = 56 + wave * (isFinB ? 28 : 16);
                rHandY = -60 + bounceY + Math.cos(f * 1.8) * 12;
                lHandX = 40 - wave * 18;
                lHandY = -58 + bounceY;
            } else if (vrB === 'heavy2') {
                // 怪力ジャンプ・ギロチン大包丁〆
                showCleaverJump = true;
                bounceY = active ? -46 * Math.sin(((f - 4) / 13) * Math.PI) : -14;
                torsoLean = active ? 0.52 : -0.34;
                rHandX = active ? 68 : -10;
                rHandY = (active ? -48 : -108) + bounceY;
                cleaverAngle = active ? 1.65 : -1.05;
            } else {
                showCleaverJump = true;
                bounceY = active ? -36 * Math.sin(((f - 4) / 12) * Math.PI) : -12;
                torsoLean = active ? 0.42 : -0.25;
                rHandX = active ? 58 : -6;
                rHandY = (active ? -58 : -96) + bounceY;
                cleaverAngle = active ? 1.42 : -0.85;
            }
        } else if (this.attackType === 'special' || this.attackType === 'super') {
            showChainsawRush = true;
            const wave = Math.sin(f * 1.65);
            bounceY = -Math.abs(Math.sin(f * 0.65)) * 28;
            torsoLean = 0.36;
            rHandX = 48 + wave * 24;
            rHandY = -62 + bounceY + Math.cos(f * 1.65) * 12;
            lHandX = 36 - wave * 20;
            lHandY = -58 + bounceY;
        }
    }

    ctx.save();
    ctx.translate(0, bounceY);

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 34;
    const shoulderCenterY = hipY - cosT * 34;

    const rotAura = ctx.createRadialGradient(hipX, hipY - 25, 6, hipX, hipY - 25, 58);
    rotAura.addColorStop(0, 'rgba(132, 204, 22, 0.28)');
    rotAura.addColorStop(0.6, 'rgba(88, 28, 135, 0.16)');
    rotAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rotAura;
    ctx.beginPath();
    ctx.ellipse(hipX, hipY - 25, 54, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawHulkingBabyZombieArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 25, 25, 1, 'arm');
        const skinCol = isFront ? '#84cc16' : '#4d7c0f';
        const darkSkin = '#1a2e05';

        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 13.5, 11.5, skinCol, darkSkin);
        ctx.strokeStyle = '#581c87';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2);
        ctx.quadraticCurveTo((sx + elbow.jx) * 0.5 + 4, (sy + elbow.jy) * 0.5 - 3, elbow.jx, elbow.jy);
        ctx.stroke();

        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 11.5, 9.5, skinCol, darkSkin);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        const mx = (elbow.jx + hx) * 0.5;
        const my = (elbow.jy + hy) * 0.5;
        ctx.moveTo(mx - 4, my - 3); ctx.lineTo(mx + 4, my + 3);
        ctx.stroke();

        ctx.fillStyle = skinCol;
        ctx.strokeStyle = darkSkin;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hx, hy, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    };

    drawHulkingBabyZombieArm(shoulderCenterX - 11, shoulderCenterY + 3, lHandX, lHandY, false);
    drawSpikedBabyRattle(ctx, lHandX + 4, lHandY - 2, rattleAngle, showRattleFlurry ? 1.18 : 0.92);

    const lKnee = solveIK(hipX - 8, hipY, lFootX, lFootY, 21, 21, 1, 'leg');
    const rKnee = solveIK(hipX + 8, hipY, rFootX, rFootY, 21, 21, 1, 'leg');
    [
        [hipX - 8, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false],
        [hipX + 8, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true]
    ].forEach(([hx, hy, kx, ky, fx, fy, isFront]) => {
        const legCol = isFront ? '#65a30d' : '#3f6212';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 10.5, 8.5, legCol, '#1a2e05');
        drawRoundedLimb(ctx, kx, ky, fx, fy, 8.5, 6.5, legCol, '#1a2e05');
        ctx.fillStyle = legCol;
        ctx.strokeStyle = '#1a2e05';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(fx + 3, fy - 2, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    });

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);

    const torsoGrad = ctx.createRadialGradient(3, -18, 3, 0, -18, 26);
    torsoGrad.addColorStop(0, '#a3e635');
    torsoGrad.addColorStop(0.6, '#65a30d');
    torsoGrad.addColorStop(1, '#365314');
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(2, -18, 20, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(-5, -18, 7, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    [-23, -18, -13].forEach(ry => {
        ctx.moveTo(-10, ry); ctx.lineTo(0, ry + 1);
    });
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-18, -8, 38, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, -5, 9, 4);

    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(5, -31, 13, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(8, -24, 4.5, 0, Math.PI * 2);
    ctx.fill();

    drawBabyZombieHead(ctx, 4, -38, 1.0, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    drawHulkingBabyZombieArm(shoulderCenterX + 9, shoulderCenterY + 4, rHandX, rHandY, true);

    if (showChainsawRush) {
        const f = this.attackFrame;
        drawZombieChainsaw(ctx, rHandX, rHandY, 0.08 + Math.sin(f * 1.5) * 0.22, 1.08, f);
        if (this.attackType === 'super') {
            for (let w = 0; w < 3; w++) {
                const wx = 45 + ((f * 18 + w * 45) % 130);
                const wy = -95 + Math.sin(f * 0.8 + w * 2) * 35;
                drawZombieCleaver(ctx, wx, wy, f * 0.65 + w, 0.88);
            }
        }
    } else {
        drawZombieCleaver(ctx, rHandX + 4, rHandY, cleaverAngle, showCleaverJump ? 1.22 : 0.96);
    }

    if (showRattleFlurry && this.attackFrame >= 2 && this.attackFrame <= 11) {
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(shoulderCenterX + 35, shoulderCenterY, 46, -0.65, 0.65);
        ctx.stroke();
    }
    if (showCleaverJump && this.attackFrame >= 5 && this.attackFrame <= 16) {
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.88)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(shoulderCenterX + 26, shoulderCenterY - 12, 68, -0.75, 0.75);
        ctx.stroke();
    }

    ctx.restore();
}

const DRAGON_BODY_SCALE = 1.22;
const DRAGON_HEAD_PIVOT_X = 18;
const DRAGON_HEAD_PIVOT_Y = -74;
const DRAGON_HEAD_SCALE = 1.04;

function resolveDragonBodyPose(fighter) {
    const t = (fighter && typeof fighter.animTime === 'number') ? fighter.animTime : 0;
    const isAirborne = fighter ? (!fighter.isGrounded || !!fighter.isFlying) : false;
    const fsHint = fighter ? (fighter.faceState || '') : '';
    const wingFlap = Math.sin(t * (isAirborne ? 0.42 : 0.14)) * ((fsHint === 'ko' || fsHint === 'down') ? 0.18 : 1);
    const breath = Math.sin(t * 0.11) * 2.4;

    let hipX = -6;
    let hipY = -96 + breath * 0.5;
    let torsoLean = isAirborne ? 0.24 : 0.16;
    let headTilt = 0;
    let jawOpen = isAirborne ? 0.35 : 0.2;

    let lFootX = -24, lFootY = isAirborne ? -22 + wingFlap * 6 : -4;
    let rFootX = 24, rFootY = isAirborne ? -28 - wingFlap * 6 : -4;
    let lHandX = 24, lHandY = -124 + breath;
    let rHandX = 48, rHandY = -132 - breath;

    let showClawSlash = false;
    let showCrunchBite = false;
    let showFireBreath = false;
    let breathKind = null;

    const st = fighter ? (fighter.state || 'idle') : 'idle';
    const isKo = (st === 'ko');

    if (st === 'walk' && !isAirborne) {
        const cycle = t * 0.26;
        const stride = Math.sin(cycle) * 26;
        lFootX = -6 + stride;
        rFootX = 6 - stride;
        lFootY = -4 - Math.max(0, Math.cos(cycle) * 12);
        rFootY = -4 - Math.max(0, -Math.cos(cycle) * 12);
        hipY = -94 + Math.abs(Math.sin(cycle)) * 4;
    } else if (st === 'crouch') {
        hipY = -74;
        torsoLean = 0.28;
        lHandY = -105;
        rHandY = -108;
    } else if (st === 'attack' && fighter) {
        const f = fighter.attackFrame || 0;
        const vr = fighter.attackVariant || fighter.attackType;
        if (vr === 'airLight') {
            showClawSlash = true;
            torsoLean = 0.52;
            jawOpen = 0.95;
            rHandX = 76; rHandY = -98;
            lHandX = 56; lHandY = -92;
        } else if (vr === 'airHeavy') {
            if (f < 5) {
                torsoLean = 0.20 + f * 0.03;
                headTilt = -0.06 + f * 0.05;
                jawOpen = 0.55 + f * 0.14;
                rHandX = 32; rHandY = -118;
                lHandX = 16; lHandY = -112;
            } else {
                torsoLean = 0.34;
                headTilt = 0.22; // Diagonal-down aim (~0.56 rad) from mouth toward ground opponent
                jawOpen = f <= 18 ? 1.25 : Math.max(0.45, 1.25 - (f - 18) * 0.14);
                showFireBreath = (f <= 20);
                breathKind = 'air';
                rHandX = 28; rHandY = -112;
                lHandX = 14; lHandY = -108;
            }
        } else if (vr === 'fwdHeavy') {
            if (f < 9) {
                torsoLean = -0.10;
                headTilt = -0.05;
                jawOpen = 0.65;
                rHandX = 28; rHandY = -132;
                lHandX = 14; lHandY = -126;
            } else {
                torsoLean = 0.40;
                headTilt = isAirborne ? 0.14 : -0.28;
                jawOpen = f <= 20 ? 1.15 : 0.55;
                showFireBreath = (f <= 22);
                breathKind = 'rush';
                rHandX = 28; rHandY = -114;
                lHandX = 14; lHandY = -110;
            }
        } else if (vr === 'lowHeavy' || vr === 'chainLow') {
            const actD = (f >= 4 && f <= 17);
            torsoLean = (vr === 'chainLow' && actD) ? -0.34 : -0.24;
            hipY = (vr === 'chainLow' && actD) ? -104 : -74;
            jawOpen = 0.85;
            rHandX = actD ? 68 : 18; rHandY = actD ? -156 : -110;
        } else if (vr === 'chainFwd') {
            // 紅蓮翼・低空ブレス突進（前傾しながら紅蓮ブレス放射！）
            torsoLean = 0.46;
            headTilt = -0.18;
            jawOpen = (f >= 4 && f <= 19) ? 1.18 : 0.62;
            showFireBreath = (f >= 4 && f <= 20);
            breathKind = 'rush';
            rHandX = 68; rHandY = -114;
            lHandX = 46; lHandY = -110;
        } else if (vr === 'comboFinish') {
            // 焦土紅蓮・古龍メガブレス〆（全身を大きく反らして特大紅蓮ブレス！）
            torsoLean = f < 5 ? -0.24 : 0.42;
            headTilt = f < 5 ? -0.12 : -0.20;
            jawOpen = f < 5 ? 0.8 : 1.35;
            showFireBreath = (f >= 4 && f <= 24);
            breathKind = 'super';
            rHandX = 62; rHandY = -126;
            lHandX = 42; lHandY = -120;
        } else if (vr === 'heavy2') {
            // 古龍の激昂・爆炎メテオスタンプ〆
            const actH2 = (f >= 6 && f <= 17);
            hipY = actH2 ? -86 : -122;
            torsoLean = actH2 ? 0.50 : -0.28;
            jawOpen = actH2 ? 1.15 : 0.85;
            rHandX = actH2 ? 84 : 20; rHandY = actH2 ? -88 : -168;
            lHandX = actH2 ? 68 : 8;  lHandY = actH2 ? -84 : -162;
        } else if (fighter.attackType === 'light') {
            showClawSlash = true;
            const ext = (f >= 3 && f <= 11) ? 1 : 0.3;
            torsoLean = (vr === 'chainLight' ? 0.42 : 0.32) * ext;
            jawOpen = 0.85 * ext;
            rHandX = 44 + ext * (vr === 'chainLight' ? 64 : 52);
            rHandY = -134 + Math.sin(f * 1.9) * 16;
            if (vr === 'chainLight') {
                lHandX = 34 + ext * 52;
                lHandY = -120 - Math.sin(f * 1.9) * 14;
            }
        } else if (fighter.attackType === 'heavy') {
            showCrunchBite = true;
            const windup = f < 6;
            const snap = (f >= 6 && f <= 16);
            torsoLean = windup ? -0.15 : (snap ? 0.48 : 0.22);
            jawOpen = windup ? 1.25 : (snap ? 0.12 : 0.45);
            rHandX = snap ? 78 : 22;
            rHandY = snap ? -118 : -148;
            lHandX = snap ? 62 : 12;
            lHandY = snap ? -112 : -142;
        } else if (fighter.attackType === 'special' || fighter.attackType === 'super') {
            if (f < 11 && fighter.attackType === 'special') {
                torsoLean = -0.18;
                headTilt = -0.06;
                jawOpen = 0.55 + (f / 11) * 0.3;
            } else {
                const isSup = (fighter.attackType === 'super');
                torsoLean = 0.36;
                headTilt = isAirborne ? (isSup ? 0.18 : 0.16) : (isSup ? -0.22 : -0.24);
                jawOpen = isSup
                    ? (f <= 33 ? 1.30 : Math.max(0.5, 1.30 - (f - 33) * 0.10))
                    : (f <= 26 ? 1.25 : Math.max(0.45, 1.25 - (f - 26) * 0.10));
                showFireBreath = isSup ? (f <= 37) : (f <= 29);
                breathKind = isSup ? 'super' : 'special';
                rHandX = isSup ? 24 : 26;
                rHandY = isSup ? -116 : -114;
                lHandX = isSup ? 10 : 12;
                lHandY = isSup ? -112 : -110;
            }
        }
    }

    return {
        t, isAirborne, wingFlap, breath,
        hipX, hipY, torsoLean, headTilt, jawOpen,
        lFootX, lFootY, rFootX, rFootY, lHandX, lHandY, rHandX, rHandY,
        showClawSlash, showCrunchBite, showFireBreath, breathKind, isKo
    };
}

function computeDragonMouthPose(pose, fighter, faceStateOverride = null) {
    const fs = faceStateOverride
        || (_activeHeadExprCtx && _activeHeadExprCtx.faceState)
        || (typeof resolveFighterFaceState === 'function' ? resolveFighterFaceState(fighter, fighter && fighter.state) : ((fighter && fighter.faceState) || 'normal'));
    const effJaw = resolveDragonEffectiveJawOpen(pose.jawOpen, fs);
    const ja = effJaw * 0.52;
    const upperX = 34;
    const upperY = -15 - effJaw * 2.5;
    const lowerX = 2 + 30 * Math.cos(ja) + 2 * Math.sin(ja);
    const lowerY = -11 + 30 * Math.sin(ja) - 2 * Math.cos(ja);
    const headMouthX = (upperX + lowerX) * 0.5;
    const headMouthY = (upperY + lowerY) * 0.5;

    // 1. Head scale (1.04) -> rotate(headTilt) -> translate(18, -74)
    const sx = headMouthX * DRAGON_HEAD_SCALE;
    const sy = headMouthY * DRAGON_HEAD_SCALE;
    const cosH = Math.cos(pose.headTilt || 0);
    const sinH = Math.sin(pose.headTilt || 0);
    const tx = DRAGON_HEAD_PIVOT_X + sx * cosH - sy * sinH;
    const ty = DRAGON_HEAD_PIVOT_Y + sx * sinH + sy * cosH;

    // 2. Rotate(torsoLean) -> translate(hipX, hipY)
    const cosT = Math.cos(pose.torsoLean);
    const sinT = Math.sin(pose.torsoLean);
    let bodyX = pose.hipX + tx * cosT - ty * sinT;
    let bodyY = pose.hipY + tx * sinT + ty * cosT;
    let aimAngle = pose.torsoLean + (pose.headTilt || 0);

    let rHandBodyX = pose.rHandX;
    let rHandBodyY = pose.rHandY;
    if (pose.isKo) {
        const kbx = bodyY + 95, kby = -bodyX - 18;
        bodyX = kbx; bodyY = kby;
        const khx = rHandBodyY + 95, khy = -rHandBodyX - 18;
        rHandBodyX = khx; rHandBodyY = khy;
        aimAngle -= Math.PI / 2;
    }

    // 3. Body scale (1.22) -> Fighter-local pre-facing coordinates
    const localX = bodyX * DRAGON_BODY_SCALE;
    const localY = bodyY * DRAGON_BODY_SCALE;
    const rHandLocalX = rHandBodyX * DRAGON_BODY_SCALE;
    const rHandLocalY = rHandBodyY * DRAGON_BODY_SCALE;

    // 4. World coordinates (translate(fighter.x, renderY) + scale(facing, 1))
    const fx = (fighter && typeof fighter.x === 'number') ? fighter.x : 0;
    const fy = (fighter && typeof fighter.y === 'number') ? fighter.y : 0;
    const gY = (typeof GROUND_Y === 'number') ? GROUND_Y : fy;
    const renderY = Math.min(gY, fy);
    const facing = (fighter && fighter.facing === -1) ? -1 : 1;
    const worldX = fx + facing * localX;
    const worldY = renderY + localY;
    const rHandWorldX = fx + facing * rHandLocalX;
    const rHandWorldY = renderY + rHandLocalY;
    const dirWorldX = facing * Math.cos(aimAngle);
    const dirWorldY = Math.sin(aimAngle);
    const worldAngle = Math.atan2(dirWorldY, dirWorldX);

    return {
        headMouthX, headMouthY, effJaw,
        bodyX, bodyY, localX, localY, worldX, worldY,
        aimAngle, worldAngle, dirWorldX, dirWorldY, facing, renderY,
        rHandBodyX, rHandBodyY, rHandLocalX, rHandLocalY, rHandWorldX, rHandWorldY,
        isBreathing: !!pose.showFireBreath,
        breathKind: pose.breathKind
    };
}

function getDragonMouthWorld(fighter) {
    return computeDragonMouthPose(resolveDragonBodyPose(fighter), fighter);
}

function drawDragon_body(ctx) {
    const pose = resolveDragonBodyPose(this);
    const {
        t, isAirborne, wingFlap, breath,
        hipX, hipY, torsoLean, headTilt, jawOpen,
        lFootX, lFootY, rFootX, rFootY, lHandX, lHandY, rHandX, rHandY,
        showClawSlash, showCrunchBite, showFireBreath, breathKind, isKo
    } = pose;

    const mouthPose = computeDragonMouthPose(pose, this, _curFaceState());
    this._dragonMouth = mouthPose;
    if (_activeHeadExprCtx && _activeHeadExprCtx.id === 'dragon') {
        _activeHeadExprCtx.isDragonBreath = showFireBreath;
    }

    ctx.save();
    ctx.scale(DRAGON_BODY_SCALE, DRAGON_BODY_SCALE);

    if (isKo) {
        ctx.translate(0, -18);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(0, 95);
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 60;
    const shoulderCenterY = hipY - cosT * 60;

    if (this.isFlying) {
        ctx.save();
        const pulse = Math.sin(t * 0.35) * 6;
        const shieldGrad = ctx.createRadialGradient(0, hipY - 18, 12, 0, hipY - 18, 92 + pulse);
        shieldGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
        shieldGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.28)');
        shieldGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = shieldGrad;
        ctx.beginPath();
        ctx.ellipse(0, hipY - 18, 86 + pulse, 78 + pulse * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.ellipse(0, hipY - 18, 78 + pulse * 0.5, 70 + pulse * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    const drawDragonWing = (anchorX, anchorY, flapVal, scaleMul, isBackWing) => {
        ctx.save();
        ctx.translate(anchorX, anchorY);
        ctx.scale(scaleMul, scaleMul);
        ctx.rotate(-0.35 + flapVal * (isAirborne ? 0.55 : 0.22));

        ctx.strokeStyle = isBackWing ? '#7f1d1d' : '#b91c1c';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-48, -58);
        ctx.lineTo(-108, -36);
        ctx.stroke();

        const memGrad = ctx.createLinearGradient(-15, -55, -95, 35);
        memGrad.addColorStop(0, isBackWing ? '#991b1b' : '#ea580c');
        memGrad.addColorStop(0.55, isBackWing ? '#450a0a' : '#991b1b');
        memGrad.addColorStop(1, '#18181b');
        ctx.fillStyle = memGrad;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-48, -58);
        ctx.lineTo(-108, -36);
        ctx.quadraticCurveTo(-84, -8, -88, 16);
        ctx.quadraticCurveTo(-58, 2, -52, 26);
        ctx.quadraticCurveTo(-28, 10, -8, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-48, -58); ctx.lineTo(-88, 16);
        ctx.moveTo(-48, -58); ctx.lineTo(-52, 26);
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-46, -58); ctx.lineTo(-54, -72); ctx.lineTo(-40, -62);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    };

    drawDragonWing(shoulderCenterX - 14, shoulderCenterY - 8, wingFlap, 0.92, true);

    const tailWave = Math.sin(t * 0.16) * 12;
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX - 12, hipY - 4);
    ctx.quadraticCurveTo(hipX - 58, hipY + 12 + tailWave * 0.5, hipX - 96, hipY - 18 + tailWave);
    ctx.stroke();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const tx = hipX - 96, ty = hipY - 18 + tailWave;
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 18, ty - 9);
    ctx.lineTo(tx - 12, ty);
    ctx.lineTo(tx - 18, ty + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const drawDragonArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 33, 33, 1, 'arm');
        const scaleCol = isFront ? '#dc2626' : '#991b1b';
        const borderCol = '#450a0a';
        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 14, 11.5, scaleCol, borderCol);
        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 11.5, 9.5, scaleCol, borderCol);
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2;
        [-5, 0, 5].forEach(cy => {
            ctx.beginPath();
            ctx.moveTo(hx + 4, hy + cy - 2);
            ctx.lineTo(hx + 18, hy + cy + 2);
            ctx.lineTo(hx + 4, hy + cy + 3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        });
    };

    drawDragonArm(shoulderCenterX - 14, shoulderCenterY + 5, lHandX, lHandY, false);

    const lKnee = solveIK(hipX - 10, hipY, lFootX, lFootY, 44, 44, 1, 'leg');
    const rKnee = solveIK(hipX + 10, hipY, rFootX, rFootY, 44, 44, 1, 'leg');
    [
        [hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false],
        [hipX + 10, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true]
    ].forEach(([hx, hy, kx, ky, fx, fy, isFront]) => {
        const col = isFront ? '#b91c1c' : '#7f1d1d';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 16, 12.5, col, '#270505');
        drawRoundedLimb(ctx, kx, ky, fx, fy, 12, 9, col, '#270505');
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(fx + 6, fy - 4); ctx.lineTo(fx + 22, fy + 2); ctx.lineTo(fx + 5, fy + 3);
        ctx.moveTo(fx, fy - 3);     ctx.lineTo(fx + 15, fy + 4); ctx.lineTo(fx - 2, fy + 4);
        ctx.fill();
        ctx.stroke();
    });

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);

    const bodyGrad = ctx.createLinearGradient(-26, -70, 26, 8);
    bodyGrad.addColorStop(0, '#ef4444');
    bodyGrad.addColorStop(0.55, '#b91c1c');
    bodyGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#270505';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-25, -68, 52, 66, 14);
    ctx.fill();
    ctx.stroke();

    const bellyGrad = ctx.createLinearGradient(0, -64, 24, -4);
    bellyGrad.addColorStop(0, '#fef08a');
    bellyGrad.addColorStop(0.5, '#f59e0b');
    bellyGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = bellyGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(0, -62, 24, 56, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let by = -52; by <= -14; by += 9.5) {
        ctx.moveTo(1, by); ctx.lineTo(23, by);
    }
    ctx.stroke();

    drawRoundedLimb(ctx, 4, -62, 16, -82, 15, 13, '#b91c1c', '#450a0a');
    ctx.save();
    ctx.translate(DRAGON_HEAD_PIVOT_X, DRAGON_HEAD_PIVOT_Y);
    if (headTilt) ctx.rotate(headTilt);
    drawDragonHead(ctx, 0, 0, DRAGON_HEAD_SCALE, this.state === 'hit', jawOpen);
    ctx.restore();
    ctx.restore();

    drawDragonWing(shoulderCenterX - 4, shoulderCenterY - 2, wingFlap, 1.06, false);
    drawDragonArm(shoulderCenterX + 12, shoulderCenterY + 5, rHandX, rHandY, true);

    if (showClawSlash && this.attackFrame >= 3 && this.attackFrame <= 11) {
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
        ctx.lineWidth = 4.5;
        [-10, 0, 10].forEach(offsetY => {
            ctx.beginPath();
            ctx.arc(shoulderCenterX + 36, shoulderCenterY + offsetY, 54, -0.55, 0.55);
            ctx.stroke();
        });
    }

    if (showCrunchBite && this.attackFrame >= 6 && this.attackFrame <= 17) {
        const f = this.attackFrame;
        const biteClamp = f >= 9 ? 0.08 : 0.85;
        const bx = shoulderCenterX + 76;
        const by = shoulderCenterY - 18;
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx - 32, by - 14 - biteClamp * 28);
        for (let i = 0; i < 5; i++) {
            ctx.lineTo(bx - 24 + i * 12, by + 4 - biteClamp * 22);
            ctx.lineTo(bx - 18 + i * 12, by - 14 - biteClamp * 28);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 32, by + 14 + biteClamp * 28);
        for (let i = 0; i < 5; i++) {
            ctx.lineTo(bx - 24 + i * 12, by - 4 + biteClamp * 22);
            ctx.lineTo(bx - 18 + i * 12, by + 14 + biteClamp * 28);
        }
        ctx.stroke();
        ctx.restore();
    }

    if (showFireBreath) {
        const f = this.attackFrame || 0;
        let reach, endHalfW;
        if (breathKind === 'air') {
            const grow = Math.min(1, Math.max(0.3, (f - 4) / 3));
            const taper = f <= 16 ? 1 : Math.max(0.25, 1 - (f - 16) * 0.18);
            reach = 235 * grow * taper;
            endHalfW = (34 + Math.sin(t * 0.9) * 4) * taper;
        } else if (breathKind === 'special') {
            const grow = Math.min(1, Math.max(0.3, (f - 10) / 3));
            const taper = f <= 24 ? 1 : Math.max(0.25, 1 - (f - 24) * 0.15);
            reach = 210 * grow * taper;
            endHalfW = (38 + Math.sin(t * 0.85) * 5) * taper;
        } else if (breathKind === 'super') {
            const grow = Math.min(1, Math.max(0.4, (f + 2) / 5));
            const taper = f <= 32 ? 1 : Math.max(0.25, 1 - (f - 32) * 0.15);
            reach = 255 * grow * taper;
            endHalfW = (48 + Math.sin(t * 1.1) * 6) * taper;
        } else {
            const grow = Math.min(1, Math.max(0.35, (f - 8) / 3));
            const taper = f <= 19 ? 1 : Math.max(0.25, 1 - (f - 19) * 0.22);
            reach = 155 * grow * taper;
            endHalfW = (28 + Math.sin(t * 0.9) * 3) * taper;
        }
        const muzzleR = Math.max(8, 20 * Math.min(1, reach / 140));

        ctx.save();
        ctx.translate(mouthPose.bodyX, mouthPose.bodyY);
        ctx.rotate(mouthPose.aimAngle);

        // 1. 口内〜口元のマグマ閃光
        const muzzleGrad = ctx.createRadialGradient(2, 0, 1, 2, 0, muzzleR);
        muzzleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        muzzleGrad.addColorStop(0.4, 'rgba(254, 240, 138, 0.85)');
        muzzleGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = muzzleGrad;
        ctx.beginPath();
        ctx.arc(2, 0, muzzleR, 0, Math.PI * 2);
        ctx.fill();

        // 2. ブレス外郭の炎コーン（口先端 (0, ±6) を起点に一直線に噴射）
        const fireGrad = ctx.createLinearGradient(0, 0, reach + endHalfW, 0);
        fireGrad.addColorStop(0, '#ffffff');
        fireGrad.addColorStop(0.18, '#fef08a');
        fireGrad.addColorStop(0.55, '#f97316');
        fireGrad.addColorStop(0.85, '#dc2626');
        fireGrad.addColorStop(1, 'rgba(127, 29, 29, 0.12)');
        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(reach, -endHalfW);
        ctx.arc(reach, 0, endHalfW, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();

        // 3. 中心の白熱ジェットコア
        const coreReach = reach * 0.82;
        const coreHalfW = endHalfW * 0.36;
        const coreGrad = ctx.createLinearGradient(0, 0, coreReach + coreHalfW, 0);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        coreGrad.addColorStop(0.45, 'rgba(254, 249, 195, 0.88)');
        coreGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.moveTo(0, -2.8);
        ctx.lineTo(coreReach, -coreHalfW);
        ctx.arc(coreReach, 0, coreHalfW, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.lineTo(0, 2.8);
        ctx.closePath();
        ctx.fill();

        // 4. ブレス方向に沿って飛ぶ火炎球＆熱気スパーク
        for (let i = 0; i < 8; i++) {
            const prog = ((f * 15 + i * 19) % 100) / 100;
            const fx = 8 + prog * Math.max(12, reach - 12);
            const fy = Math.sin(f * 0.7 + i * 1.5) * (4 + prog * endHalfW * 0.65);
            const rad = 4.5 + (i % 3) * 3.8;
            ctx.fillStyle = (i % 2 === 0) ? 'rgba(254, 240, 138, 0.92)' : 'rgba(249, 115, 22, 0.85)';
            ctx.beginPath();
            ctx.arc(fx, fy, rad, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        for (let s = 0; s < 4; s++) {
            const sp = ((f * 11 + s * 23) % 100) / 100;
            const sx = 12 + sp * Math.max(16, reach * 0.86);
            const sy = ((s % 2 === 0) ? 1 : -1) * (3 + sp * endHalfW * 0.55);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + 14, sy * 1.08);
            ctx.stroke();
        }
        ctx.restore();

        this._dragonLastBreath = {
            originWorldX: mouthPose.worldX,
            originWorldY: mouthPose.worldY,
            tipWorldX: mouthPose.worldX + mouthPose.dirWorldX * reach * DRAGON_BODY_SCALE,
            tipWorldY: mouthPose.worldY + mouthPose.dirWorldY * reach * DRAGON_BODY_SCALE,
            worldAngle: mouthPose.worldAngle,
            aimAngle: mouthPose.aimAngle,
            reachBody: reach,
            breathKind
        };
    } else {
        this._dragonLastBreath = null;
    }

    ctx.restore();

    if (this.flightFuel < this.maxFlightFuel || isAirborne) {
        ctx.save();
        ctx.scale(this.facing, 1);
        const barW = 74, barH = 6;
        const barY = -225;
        ctx.fillStyle = 'rgba(9, 10, 15, 0.85)';
        ctx.strokeStyle = this.isFlying ? '#38bdf8' : '#fb923c';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-barW / 2, barY, barW, barH);
        ctx.strokeRect(-barW / 2, barY, barW, barH);
        const fillW = (this.flightFuel / this.maxFlightFuel) * barW;
        ctx.fillStyle = this.isFlying ? '#38bdf8' : '#fbbf24';
        ctx.fillRect(-barW / 2, barY, fillW, barH);
        ctx.font = '900 9px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = this.isFlying ? '#7dd3fc' : '#fed7aa';
        ctx.fillText(this.isFlying ? '🪽 FLIGHT (無敵)' : '🪽 FLIGHT', 0, barY - 3);
        ctx.restore();
    }
}

// BACTERIA (バクテリア): Non-Humanoid Multiplying Bacteria & Virus Colony with Extending Bio-Tentacles & Life-Drain
function drawBacteria_body(ctx) {
    const t = this.animTime;
    const pulse = Math.sin(t * 0.12) * 5;
    const squishY = (this.state === 'crouch') ? 0.68 : 1.0;

    ctx.save();
    if (this.state === 'ko') {
        ctx.scale(1.45, 0.32);
    } else {
        ctx.scale(1.0, squishY);
    }

    // 1. Spreading Toxic Bio-Film Slime Pool on Ground (地面に広がるバクテリア粘膜コロニー培地)
    const poolGrad = ctx.createRadialGradient(0, -10, 8, 0, -8, 78 + pulse);
    poolGrad.addColorStop(0, '#4ade80');
    poolGrad.addColorStop(0.55, '#059669');
    poolGrad.addColorStop(0.85, '#3b0764');
    poolGrad.addColorStop(1, 'rgba(6, 78, 59, 0)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(0, -8, 76 + pulse, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Background Wriggling Flagella & Bio-Tentacles (うごめく背面の鞭毛・触手群)
    for (let i = 0; i < 5; i++) {
        const wave = Math.sin(t * 0.15 + i * 1.3);
        const baseX = -18 + i * 9;
        const baseY = -45 - (i % 2) * 28;
        const tipX = baseX + (-42 + i * 22) + wave * 24;
        const tipY = baseY - 48 + Math.cos(t * 0.14 + i) * 18;

        ctx.strokeStyle = (i % 2 === 0) ? '#10b981' : '#a855f7';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(baseX + wave * 18, (baseY + tipY) * 0.5, tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = '#bef264';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // 3. Main Non-Humanoid Amorphous Multiplying Bacteria & Virus Colony Mass (非人型のバクテリア・ウイルス集合体ボディ)
    const outerHalo = ctx.createRadialGradient(0, -76, 12, 0, -76, 78 + pulse);
    outerHalo.addColorStop(0, 'rgba(163, 230, 53, 0.55)');
    outerHalo.addColorStop(0.6, 'rgba(16, 185, 129, 0.32)');
    outerHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.ellipse(0, -76, 72 + pulse, 78 - pulse * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Multiplying Colony Sacs (分裂・増殖しながらうごめく大小14個のバクテリア細胞嚢胞)
    const colonyNodes = [
        { x: -28, y: -26, r: 24, c1: '#84cc16', c2: '#15803d' },
        { x: 26,  y: -24, r: 25, c1: '#34d399', c2: '#065f46' },
        { x: 0,   y: -34, r: 30, c1: '#a3e635', c2: '#166534' },
        { x: -34, y: -58, r: 22, c1: '#c084fc', c2: '#581c87' },
        { x: 30,  y: -60, r: 23, c1: '#4ade80', c2: '#14532d' },
        { x: -12, y: -66, r: 28, c1: '#bef264', c2: '#15803d' },
        { x: 14,  y: -72, r: 26, c1: '#2dd4bf', c2: '#115e59' },
        { x: -24, y: -94, r: 21, c1: '#a3e635', c2: '#3f6212' },
        { x: 20,  y: -98, r: 22, c1: '#c084fc', c2: '#4c1d95' },
        { x: 0,   y: -102,r: 25, c1: '#86efac', c2: '#166534' },
        { x: -6,  y: -126,r: 19, c1: '#d9f99d', c2: '#365314' },
        { x: 12,  y: -122,r: 17, c1: '#34d399', c2: '#064e3b' }
    ];

    colonyNodes.forEach((n, idx) => {
        const ox = n.x + Math.sin(t * 0.14 + idx * 1.1) * 4.5;
        const oy = n.y + Math.cos(t * 0.16 + idx * 0.9) * 4.5;
        const rad = n.r + Math.sin(t * 0.2 + idx) * 2.5;

        const cellGrad = ctx.createRadialGradient(ox - rad * 0.3, oy - rad * 0.3, 2, ox, oy, rad);
        cellGrad.addColorStop(0, '#f7fee7');
        cellGrad.addColorStop(0.35, n.c1);
        cellGrad.addColorStop(0.85, n.c2);
        cellGrad.addColorStop(1, '#022c22');

        ctx.fillStyle = cellGrad;
        ctx.strokeStyle = 'rgba(217, 249, 157, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Microscopic Rod-Shaped Bacilli (桿菌) & DNA Helices floating inside each translucent cell
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(t * 0.04 + idx);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-rad * 0.35, 0);
        ctx.lineTo(rad * 0.35, 0);
        ctx.stroke();
        ctx.restore();
    });

    // Viral Spike Proteins (ウイルス特有のスパイクタンパク質突起) around the colony perimeter
    for (let s = 0; s < 14; s++) {
        const ang = (s / 14) * Math.PI * 1.4 - Math.PI * 1.2 + Math.sin(t * 0.05) * 0.1;
        const rInner = 42 + (s % 3) * 6;
        const rOuter = rInner + 14;
        const cx = Math.cos(ang) * rInner;
        const cy = -74 + Math.sin(ang) * (rInner * 1.15);
        const tx = Math.cos(ang) * rOuter;
        const ty = -74 + Math.sin(ang) * (rOuter * 1.15);

        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = (s % 2 === 0) ? '#f43f5e' : '#eab308';
        ctx.beginPath();
        ctx.ellipse(tx, ty, 4, 2.5, ang, 0, Math.PI * 2);
        ctx.fill();
    }

    // Multiple Creepy Shifting Bio-Nucleus Eyes Embedded Across the Colony (集合体の中でギョロつく複数の核眼球)
    const eyes = [
        { x: 16,  y: -102, r: 7.5 },
        { x: 24,  y: -68,  r: 9.0 },
        { x: -4,  y: -82,  r: 6.5 },
        { x: 8,   y: -42,  r: 7.0 },
        { x: -16, y: -56,  r: 5.5 }
    ];
    eyes.forEach((e, idx) => {
        const ex = e.x + Math.sin(t * 0.12 + idx) * 2;
        const ey = e.y + Math.cos(t * 0.12 + idx) * 2;
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ey, this.state === 'attack' ? e.r * 1.18 : e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Slit / round bio-pupil looking forward
        ctx.fillStyle = this.state === 'hit' ? '#ef4444' : '#dc2626';
        ctx.beginPath();
        ctx.arc(ex + 2.2, ey, e.r * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(ex + 2.5, ey, e.r * 0.24, 0, Math.PI * 2);
        ctx.fill();
    });

    // 4. Extending Predatory Bio-Tentacles for Attacks & Life-Drain! (攻撃時に伸びる触手とHP吸収エフェクト)
    if (this.state === 'attack') {
        const f = this.attackFrame;
        const vrBa = this.attackVariant || this.attackType || '';
        if (this.attackType === 'light') {
            // 【弱／連撃】鞭毛触手ラッシュ：鋭いバイオ触手が高速伸縮！（chainLightは5本同時！）
            const ext = Math.sin(Math.min(1, f / 10) * Math.PI);
            const reach = 35 + ext * (vrBa === 'chainLight' ? 185 : 155);
            const offsets = (vrBa === 'chainLight') ? [-34, -17, 0, 17, 34] : [-22, 0, 22];
            offsets.forEach((offsetY, i) => {
                const startY = -78 + offsetY;
                const endX = reach;
                const endY = startY + Math.sin(f * 1.6 + i * 1.8) * 18;
                ctx.strokeStyle = (i % 2 === 1) ? '#a3e635' : '#10b981';
                ctx.lineWidth = Math.max(4.5, 9 - (i % 3) * 1.5);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(15, startY);
                ctx.quadraticCurveTo(reach * 0.5, startY - 18 + i * 10, endX, endY);
                ctx.stroke();

                ctx.fillStyle = '#f43f5e';
                ctx.beginPath();
                ctx.moveTo(endX + 12, endY);
                ctx.lineTo(endX - 4, endY - 6);
                ctx.lineTo(endX - 4, endY + 6);
                ctx.closePath();
                ctx.fill();
            });
        } else if (this.attackType === 'heavy') {
            const active = (f >= 5 && f <= 18);
            if (vrBa === 'chainLow') {
                // 変異粘液・地下胞子リフト（地面のバイオ粘膜から3本触手＆胞子が上へ噴出！）
                const hLift = active ? 132 : 34;
                for (let i = 0; i < 3; i++) {
                    const bx = 68 + i * 36;
                    ctx.strokeStyle = (i === 1) ? '#a855f7' : '#84cc16';
                    ctx.lineWidth = 10;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(bx, -6);
                    ctx.quadraticCurveTo(bx - 16 + i * 14, -hLift * 0.5, bx + 12, -hLift);
                    ctx.stroke();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath(); ctx.arc(bx + 12, -hLift, 8, 0, Math.PI * 2); ctx.fill();
                }
            } else if (vrBa === 'comboFinish') {
                // 寄生触手・生命吸収バイオドレイン〆（6本触手＋緑の生命吸収粒子！）
                const reach = active ? 235 : 85;
                for (let i = 0; i < 6; i++) {
                    const sy = -112 + i * 16;
                    const wave = Math.sin(f * 1.1 + i * 1.2) * 20;
                    ctx.strokeStyle = (i % 2 === 0) ? '#4ade80' : '#a855f7';
                    ctx.lineWidth = 9 - (i % 3) * 1.5;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(18, sy);
                    ctx.quadraticCurveTo(reach * 0.5, sy + wave, reach, -78 + (i - 2.5) * 14);
                    ctx.stroke();
                }
                if (active) {
                    ctx.fillStyle = '#4ade80';
                    for (let p = 0; p < 6; p++) {
                        const orbX = reach - ((f * 12 + p * 34) % reach);
                        ctx.beginPath(); ctx.arc(orbX, -78 + Math.sin(p * 2 + f) * 22, 6.5, 0, Math.PI * 2); ctx.fill();
                    }
                }
            } else if (vrBa === 'heavy2') {
                // 致死性パンデミック・胞子大破裂〆
                const rad = active ? 52 + (f % 5) * 12 : 24;
                const spG = ctx.createRadialGradient(135, -82, 8, 135, -82, rad);
                spG.addColorStop(0, '#fef08a');
                spG.addColorStop(0.5, 'rgba(168, 85, 247, 0.85)');
                spG.addColorStop(1, 'rgba(16, 185, 129, 0)');
                ctx.fillStyle = spG;
                ctx.beginPath(); ctx.arc(135, -82, rad, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 10;
                ctx.beginPath(); ctx.moveTo(20, -82); ctx.lineTo(135, -82); ctx.stroke();
            } else {
                // 【強／中継／突貫】捕食触手ドリル穿ち
                const reach = active ? (vrBa === 'chainFwd' ? 235 : 215) : 75;
                for (let i = 0; i < 4; i++) {
                    const spiral = Math.sin(f * 0.95 + i * 1.57) * (vrBa === 'chainFwd' ? 30 : 24);
                    ctx.strokeStyle = (i % 2 === 0) ? '#84cc16' : '#a855f7';
                    ctx.lineWidth = 12 - i * 1.5;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(18, -76);
                    ctx.bezierCurveTo(
                        reach * 0.35, -76 + spiral,
                        reach * 0.7,  -76 - spiral,
                        reach,        -76 + spiral * 0.35
                    );
                    ctx.stroke();
                }
                if (active) {
                    ctx.fillStyle = 'rgba(163, 230, 53, 0.85)';
                    ctx.beginPath();
                    ctx.arc(reach, -76, 18 + (f % 4) * 4, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (this.attackType === 'special' || this.attackType === 'super') {
            // 【崩・超必殺】寄生触手・生命吸収ドレイン：無数の吸盤付き触手が伸びて敵の体力を吸い取る！
            const isSup = this.attackType === 'super';
            const reach = isSup ? 255 : Math.min(230, f * 14);
            const tentacleCount = isSup ? 7 : 4;
            for (let i = 0; i < tentacleCount; i++) {
                const sy = -115 + (i / Math.max(1, tentacleCount - 1)) * 75;
                const wave = Math.sin(f * 1.1 + i * 1.3) * 26;
                const ty = -85 + Math.cos(f * 0.9 + i) * 38;

                ctx.strokeStyle = (i % 2 === 0) ? '#10b981' : '#c084fc';
                ctx.lineWidth = isSup ? 11 : 9;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(14, sy);
                ctx.quadraticCurveTo(reach * 0.5, sy + wave, reach, ty);
                ctx.stroke();

                // Leech-like Bio-Sucker Mouth at Tentacle Tip
                ctx.fillStyle = '#be123c';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(reach, ty, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Glowing Red/Green Life-Force Orbs Being Sucked Back into Bacteria Colony! (体力吸収の光の玉)
                const drainProg = 1.0 - (((f * 9 + i * 25) % 100) / 100);
                const orbX = 16 + drainProg * (reach - 16);
                const orbY = sy + (ty - sy) * drainProg + Math.sin(drainProg * Math.PI) * (wave * 0.4);
                ctx.fillStyle = '#4ade80';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(orbX, orbY, 5.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }
    }

    ctx.restore();
}

function drawMaou_body(ctx) {
    const t = this.animTime;
    const breath = Math.sin(t * 0.09) * 2.5;

    ctx.save();
    ctx.scale(1.88, 1.88);

    let hipX = 0;
    let hipY = -98 + breath * 0.5;
    let torsoLean = 0.08;
    let lFootX = -26, lFootY = -5;
    let rFootX = 28, rFootY = -5;
    let lHandX = -24, lHandY = -132 + breath;
    let rHandX = 42, rHandY = -138 + breath;
    let kanaboAngle = 0.35;

    if (this.state === 'walk') {
        const cycle = t * 0.22;
        const stride = Math.sin(cycle) * 26;
        lFootX = -6 + stride;
        rFootX = 6 - stride;
        lFootY = -5 - Math.max(0, Math.cos(cycle) * 12);
        rFootY = -5 - Math.max(0, -Math.cos(cycle) * 12);
    } else if (this.state === 'crouch') {
        hipY = -74;
        torsoLean = 0.2;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(0, 95);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vrM = this.attackVariant || this.attackType || '';
        if (this.attackType === 'light') {
            const ext = (f >= 3 && f <= 11) ? 1 : 0.25;
            torsoLean = (vrM === 'chainLight' ? 0.36 : 0.25) * ext;
            lHandX = 32 + ext * (vrM === 'chainLight' ? 60 : 48);
            lHandY = -136 + (vrM === 'chainLight' ? Math.sin(f * 2.0) * 14 : 0);
            rHandX = 42 + ext * (vrM === 'chainLight' ? 46 : 32);
            rHandY = -142 - (vrM === 'chainLight' ? Math.sin(f * 2.0) * 14 : 0);
        } else if (this.attackType === 'heavy') {
            const active = (f >= 5 && f <= 17);
            if (vrM === 'chainLow') {
                // 奈落の業火・大金棒すくい上げ（低く構えて上へ豪快に跳ね上げ！）
                hipY = active ? -104 : -78;
                torsoLean = active ? -0.20 : 0.34;
                rHandX = active ? 68 : 22;
                rHandY = active ? -168 : -84;
                kanaboAngle = active ? 0.42 : 1.98;
            } else if (vrM === 'chainFwd') {
                // 魔王覇気・黒雷突貫クラッシュ（大金棒を水平に突き出して突貫！）
                hipY = -92;
                torsoLean = 0.44;
                rHandX = active ? 76 : 26;
                rHandY = -124;
                kanaboAngle = 1.56;
            } else if (vrM === 'heavy2') {
                // 鬼神・大金棒天地粉砕〆（天高く振り上げて真下へ叩き落とす！）
                torsoLean = active ? 0.48 : -0.34;
                rHandX = active ? 72 : -4;
                rHandY = active ? -96 : -184;
                kanaboAngle = active ? 1.88 : -0.95;
            } else if (vrM === 'comboFinish') {
                // 魔王降臨・獄炎黒雷メテオ〆（両腕全開＋大金棒フルスイング！）
                hipY = active ? -108 : -94;
                torsoLean = active ? 0.42 : -0.28;
                lHandX = active ? 58 : -32; lHandY = active ? -148 : -154;
                rHandX = active ? 74 : 4;   rHandY = active ? -118 : -174;
                kanaboAngle = active ? 1.52 : -0.82;
            } else if (active) {
                torsoLean = 0.38;
                rHandX = 62; rHandY = -112;
                kanaboAngle = 1.48;
            } else {
                torsoLean = -0.22;
                rHandX = 12; rHandY = -162;
                kanaboAngle = -0.65;
            }
        } else if (this.attackType === 'special' || this.attackType === 'super') {
            const wave = Math.sin(f * 1.3);
            torsoLean = 0.34;
            rHandX = 56 + wave * 22;
            rHandY = -118 + Math.cos(f * 1.3) * 18;
            kanaboAngle = 1.25 + wave * 0.55;
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 64;
    const shoulderCenterY = hipY - cosT * 64;

    // Tattered Dark Crimson-Lined Demon King Cape
    const capeGrad = ctx.createLinearGradient(shoulderCenterX - 30, shoulderCenterY, -78, -5);
    capeGrad.addColorStop(0, '#09090b');
    capeGrad.addColorStop(0.7, '#270505');
    capeGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = capeGrad;
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    // physics-ish cape follow: trails behind forward motion + idle flutter, flares when enraged
    const capeVel = -((this.vx || 0) * (this.facing || 1));
    const capeTarget = Math.max(-22, Math.min(22, capeVel * 2.6)) + ((this.state === 'attack') ? -8 : 0);
    this._capeSway = (this._capeSway || 0) + (capeTarget - (this._capeSway || 0)) * 0.12;
    const cs = this._capeSway + Math.sin(t * 0.13) * 3.5;
    ctx.beginPath();
    ctx.moveTo(shoulderCenterX - 24, shoulderCenterY);
    ctx.quadraticCurveTo(-68 + cs * 0.5, hipY - 10, -78 + cs, -6);
    ctx.lineTo(-48 + cs * 0.8 + Math.sin(t * 0.17) * 2, -16);
    ctx.lineTo(-28 + cs * 0.5, -4 + Math.sin(t * 0.21) * 1.5);
    ctx.lineTo(12, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const drawDemonArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 35, 35, 1, 'arm');
        const skin = isFront ? '#b91c1c' : '#7f1d1d';
        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 15, 12.5, skin, '#270505');
        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 12.5, 10, skin, '#270505');
        // Spiked Gold-Trimmed Demon Pauldron (Shoulder Armor)
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sy - 2, 15.5, Math.PI * 0.8, Math.PI * 2.1);
        ctx.fill();
        ctx.stroke();
        // Gold Pauldron Spike
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(sx - 5, sy - 14); ctx.lineTo(sx, sy - 26); ctx.lineTo(sx + 6, sy - 14);
        ctx.closePath();
        ctx.fill();
    };

    drawDemonArm(shoulderCenterX - 16, shoulderCenterY + 5, lHandX, lHandY, false);

    const lKnee = solveIK(hipX - 10, hipY, lFootX, lFootY, 46, 46, 1, 'leg');
    const rKnee = solveIK(hipX + 10, hipY, rFootX, rFootY, 46, 46, 1, 'leg');
    [
        [hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY],
        [hipX + 10, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY]
    ].forEach(([hx, hy, kx, ky, fx, fy]) => {
        drawRoundedLimb(ctx, hx, hy, kx, ky, 16, 13, '#18181b', '#450a0a');
        drawRoundedLimb(ctx, kx, ky, fx, fy, 13, 10, '#27272a', '#fbbf24');
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.2;
        ctx.fillRect(fx - 10, fy - 6, 28, 12);
        ctx.strokeRect(fx - 10, fy - 6, 28, 12);
    });

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);
    const torsoGrad = ctx.createLinearGradient(-26, -72, 28, 0);
    torsoGrad.addColorStop(0, '#dc2626');
    torsoGrad.addColorStop(0.5, '#991b1b');
    torsoGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#270505';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-26, -72, 54, 66, 12);
    ctx.fill();
    ctx.stroke();

    // Glowing Magma Pectoral & Abdominal Scars on Maou's Chest
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -50); ctx.lineTo(18, -50);
    ctx.moveTo(2, -62); ctx.lineTo(2, -20);
    ctx.stroke();

    // Tiger-Pelt & Gold Demon Waist Tassets
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-27, -14, 56, 11);
    ctx.fillStyle = '#18181b';
    [-18, -6, 6, 18].forEach(tx => ctx.fillRect(tx, -14, 4, 11));

    drawDemonBossHead(ctx, 3, -76, 1.0, this.state === 'attack');
    ctx.restore();

    drawDemonKanabo(ctx, rHandX, rHandY, kanaboAngle, 1.05);
    drawDemonArm(shoulderCenterX + 14, shoulderCenterY + 5, rHandX, rHandY, true);

    if (this.state === 'attack' && (this.attackType === 'special' || this.attackType === 'super') && this.attackFrame >= 10) {
        const f = this.attackFrame;
        const pillarGrad = ctx.createLinearGradient(72, -165, 72, 0);
        pillarGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
        pillarGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.65)');
        pillarGrad.addColorStop(1, 'rgba(127, 29, 29, 0.9)');
        ctx.fillStyle = pillarGrad;
        ctx.beginPath();
        ctx.ellipse(72, -65, 32 + (f % 6) * 6, 95, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function drawGallo_body(ctx) {
    const t = this.animTime;
    const breath = Math.sin(t * 0.12) * 2.2;

    let isSquatting = (this.state === 'crouch');
    let hipX = -4;
    let hipY = isSquatting ? -64 : -94 + breath * 0.6;
    let torsoLean = isSquatting ? 0.22 : 0.08;
    let beakOpen = isSquatting ? 0.45 : 0.22;

    let lFootX = -26, lFootY = -4;
    let rFootX = 28, rFootY = -4;

    if (this.state === 'walk') {
        const cycle = t * 0.28;
        const stride = Math.sin(cycle) * 30;
        lFootX = -6 + stride;
        rFootX = 6 - stride;
        lFootY = -4 - Math.max(0, Math.cos(cycle) * 15);
        rFootY = -4 - Math.max(0, -Math.cos(cycle) * 15);
        hipY = -90 + Math.abs(Math.sin(cycle)) * 6;
    } else if (this.state === 'jump') {
        lFootX = -18; lFootY = -24;
        rFootX = 24; rFootY = -30;
        beakOpen = 0.65;
    } else if (this.state === 'hit') {
        torsoLean = -0.32;
        beakOpen = 0.9;
    } else if (this.state === 'dizzy') {
        const sway = Math.sin(t * 0.22);
        torsoLean = sway * 0.25;
        beakOpen = 0.5;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(0, 95);
    }

    const vrG = this.attackVariant || this.attackType || '';
    if (this.state === 'attack') {
        const f = this.attackFrame;
        beakOpen = 0.95;
        if (this.attackType === 'light') {
            const ext = (f >= 3 && f <= 11) ? 1 : 0.2;
            torsoLean = (vrG === 'chainLight' ? 0.44 : 0.26) * ext;
            if (vrG === 'chainLight') hipY = -84;
        } else if (this.attackType === 'heavy') {
            const active = (f >= 6 && f <= 18);
            if (vrG === 'chainLow') {
                // デッドリフト・バーベルすくい上げ
                hipY = active ? -102 : -52;
                torsoLean = active ? -0.18 : 0.44;
            } else if (vrG === 'chainFwd') {
                // ランジスクワット・バーベル突貫
                hipY = -68;
                torsoLean = 0.42;
                rFootX = 52; lFootX = -42;
            } else if (vrG === 'heavy2') {
                // オーバーヘッドプレス叩きつけ〆
                hipY = active ? -76 : -106;
                torsoLean = active ? 0.44 : -0.22;
            } else if (vrG === 'comboFinish') {
                // バーベル満塁フルスイング〆
                hipY = active ? -96 : -84;
                torsoLean = active ? 0.48 : -0.34;
                rFootX = active ? 48 : 24; lFootX = -34;
            } else {
                torsoLean = active ? 0.36 : -0.18;
            }
        } else if (this.attackType === 'special') {
            if (f < 15) {
                hipY = -56;
                torsoLean = 0.26;
            } else {
                hipY = -106;
                torsoLean = -0.1;
            }
        } else if (this.attackType === 'super') {
            const wave = Math.sin(f * 1.4);
            hipY = -78 + wave * 24;
            torsoLean = 0.18 + wave * 0.15;
            rFootX = 38 + Math.max(0, wave) * 52;
            rFootY = -6 - Math.max(0, wave) * 75;
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 58;
    const shoulderCenterY = hipY - cosT * 58;

    let barbellX = shoulderCenterX - 4;
    let barbellY = shoulderCenterY - 6;
    let barbellAngle = torsoLean * 0.4 - 0.06;
    let barbellFlex = isSquatting ? 0.75 : (0.35 + Math.sin(t * 0.12) * 0.14);

    let lHandX = barbellX - Math.cos(barbellAngle) * 46;
    let lHandY = barbellY - Math.sin(barbellAngle) * 46 + 2;
    let rHandX = barbellX + Math.cos(barbellAngle) * 42;
    let rHandY = barbellY + Math.sin(barbellAngle) * 42 + 2;

    if (this.state === 'attack') {
        const f = this.attackFrame;
        if (this.attackType === 'light') {
            const ext = (f >= 4 && f <= 11) ? 1 : 0.25;
            rHandX = shoulderCenterX + 34 + ext * 58;
            rHandY = shoulderCenterY + 2;
        } else if (this.attackType === 'heavy') {
            const active = (f >= 6 && f <= 18);
            if (vrG === 'comboHeavy') {
                // 200kgバーベル・ボディプッシュ（前方へ水平突き出し！）
                barbellX = active ? shoulderCenterX + 58 : shoulderCenterX - 4;
                barbellY = shoulderCenterY + 12;
                barbellAngle = 0.08;
                barbellFlex = active ? -0.6 : 0.5;
            } else if (vrG === 'chainLow') {
                // デッドリフト・バーベルすくい上げ（地面から上へ跳ね上げ！）
                barbellX = active ? shoulderCenterX + 50 : shoulderCenterX + 12;
                barbellY = active ? shoulderCenterY - 34 : -26;
                barbellAngle = active ? -0.45 : 0.22;
                barbellFlex = active ? -0.8 : 0.9;
            } else if (vrG === 'chainFwd') {
                // ランジスクワット・バーベル突貫（前傾肩担ぎ突進！）
                barbellX = shoulderCenterX + 26;
                barbellY = shoulderCenterY - 6;
                barbellAngle = 0.24;
                barbellFlex = 0.95;
            } else if (vrG === 'heavy2') {
                // オーバーヘッドプレス叩きつけ〆（頭上から真下へ振り下ろし！）
                barbellX = active ? shoulderCenterX + 62 : shoulderCenterX - 6;
                barbellY = active ? shoulderCenterY + 34 : shoulderCenterY - 62;
                barbellAngle = active ? 0.65 : -0.20;
                barbellFlex = active ? -0.9 : 0.85;
            } else if (vrG === 'comboFinish') {
                // 筋肉鶏王・バーベル満塁フルスイング〆（大きく振り抜く！）
                barbellX = active ? shoulderCenterX + 76 : shoulderCenterX - 32;
                barbellY = active ? shoulderCenterY - 8 : shoulderCenterY - 18;
                barbellAngle = active ? 0.14 : -0.58;
                barbellFlex = active ? -1.0 : 0.85;
            } else {
                barbellX = active ? shoulderCenterX + 46 : shoulderCenterX - 14;
                barbellY = active ? shoulderCenterY + 6 : shoulderCenterY - 14;
                barbellAngle = active ? 0.38 : -0.32;
                barbellFlex = active ? -0.5 : 0.6;
            }
            lHandX = barbellX - Math.cos(barbellAngle) * 36;
            lHandY = barbellY - Math.sin(barbellAngle) * 36;
            rHandX = barbellX + Math.cos(barbellAngle) * 36;
            rHandY = barbellY + Math.sin(barbellAngle) * 36;
        } else if (this.attackType === 'special') {
            barbellFlex = (f < 15) ? 1.15 : -0.55;
            lHandX = barbellX - Math.cos(barbellAngle) * 46;
            lHandY = barbellY - Math.sin(barbellAngle) * 46 + 2;
            rHandX = barbellX + Math.cos(barbellAngle) * 42;
            rHandY = barbellY + Math.sin(barbellAngle) * 42 + 2;
        } else if (this.attackType === 'super') {
            const wave = Math.sin(f * 1.4);
            barbellX = shoulderCenterX + 24 + Math.abs(wave) * 34;
            barbellY = shoulderCenterY - 4;
            barbellAngle = wave * 0.4;
            lHandX = barbellX - Math.cos(barbellAngle) * 38;
            lHandY = barbellY - Math.sin(barbellAngle) * 38;
            rHandX = barbellX + Math.cos(barbellAngle) * 38;
            rHandY = barbellY + Math.sin(barbellAngle) * 38;
        }
    }

    const drawMuscularGalloArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 35, 35, 1, 'arm');
        const baseSkin = isFront ? '#c68252' : '#9c5f36';
        const highlightSkin = isFront ? '#e09f70' : '#b87649';
        const outlineCol = '#5c3116';

        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 15.5, 13, baseSkin, outlineCol);

        const deltoidGrad = ctx.createRadialGradient(sx + 2, sy - 2, 2, sx, sy, 17);
        deltoidGrad.addColorStop(0, highlightSkin);
        deltoidGrad.addColorStop(0.7, baseSkin);
        deltoidGrad.addColorStop(1, outlineCol);
        ctx.fillStyle = deltoidGrad;
        ctx.beginPath();
        ctx.arc(sx, sy + 2, 14.5, 0, Math.PI * 2);
        ctx.fill();

        const midBx = (sx + elbow.jx) * 0.52;
        const midBy = (sy + elbow.jy) * 0.52 - 3;
        ctx.fillStyle = highlightSkin;
        ctx.beginPath();
        ctx.ellipse(midBx, midBy, 11, 7.5, Math.atan2(elbow.jy - sy, elbow.jx - sx), 0, Math.PI * 2);
        ctx.fill();

        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 13.5, 10, highlightSkin, outlineCol);

        ctx.strokeStyle = isFront ? 'rgba(92, 49, 22, 0.65)' : 'rgba(67, 32, 12, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx + 3, sy + 4);
        ctx.quadraticCurveTo(midBx + 4, midBy - 2, elbow.jx, elbow.jy - 2);
        ctx.quadraticCurveTo((elbow.jx + hx) * 0.5 - 3, (elbow.jy + hy) * 0.5 - 4, hx - 2, hy);
        ctx.stroke();

        ctx.fillStyle = highlightSkin;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(hx - 10, hy - 9, 20, 17, 6);
        ctx.fill();
        ctx.stroke();
    };

    drawMuscularGalloArm(shoulderCenterX - 18, shoulderCenterY + 6, lHandX, lHandY, false);

    // Layered Fluffy White Rooster Tail Feathers
    const tailGrad = ctx.createLinearGradient(hipX - 65, hipY - 50, hipX - 15, hipY + 10);
    tailGrad.addColorStop(0, '#ffffff');
    tailGrad.addColorStop(0.65, '#e2e8f0');
    tailGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = tailGrad;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(hipX - 18, hipY - 12);
    ctx.quadraticCurveTo(hipX - 58, hipY - 56, hipX - 64, hipY - 26);
    ctx.quadraticCurveTo(hipX - 48, hipY - 24, hipX - 42, hipY - 16);
    ctx.quadraticCurveTo(hipX - 70, hipY - 34, hipX - 66, hipY - 8);
    ctx.quadraticCurveTo(hipX - 50, hipY - 8, hipX - 44, hipY - 2);
    ctx.quadraticCurveTo(hipX - 64, hipY - 10, hipX - 52, hipY + 10);
    ctx.quadraticCurveTo(hipX - 34, hipY + 8, hipX - 18, hipY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const lKnee = solveIK(hipX - 10, hipY, lFootX, lFootY, 44, 44, 1, 'leg');
    const rKnee = solveIK(hipX + 12, hipY, rFootX, rFootY, 44, 44, 1, 'leg');
    const drawBirdLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
        const thighFill = isFront ? '#ffffff' : '#e2e8f0';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 17.5, 12.5, thighFill, '#64748b');
        ctx.fillStyle = thighFill;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(kx, ky, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        const shankFill = isFront ? '#eab308' : '#ca8a04';
        drawRoundedLimb(ctx, kx, ky, fx, fy, 9, 6.5, shankFill, '#713f12');
        ctx.strokeStyle = shankFill;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, fy); ctx.lineTo(fx - 15, fy + 3);
        ctx.moveTo(fx, fy); ctx.lineTo(fx + 21, fy + 3);
        ctx.moveTo(fx, fy + 1); ctx.lineTo(fx + 15, fy + 6);
        ctx.stroke();
    };
    drawBirdLeg(hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
    drawBirdLeg(hipX + 12, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

    const barbellInFront = (this.state === 'attack' && (this.attackType === 'heavy' || this.attackType === 'super'));
    if (!barbellInFront) {
        drawHeavyBarbell(ctx, barbellX, barbellY, barbellAngle, 0.94, barbellFlex);
    }

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);

    const shortsGrad = ctx.createLinearGradient(-26, -16, 26, 15);
    shortsGrad.addColorStop(0, '#1e3a8a');
    shortsGrad.addColorStop(0.5, '#2563eb');
    shortsGrad.addColorStop(1, '#172554');
    ctx.fillStyle = shortsGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-26, -16, 54, 26, 6); ctx.fill(); ctx.stroke();

    const chestGrad = ctx.createLinearGradient(-24, -70, 26, 0);
    chestGrad.addColorStop(0, '#e09f70');
    chestGrad.addColorStop(0.5, '#c68252');
    chestGrad.addColorStop(1, '#7c4927');
    ctx.fillStyle = chestGrad;
    ctx.beginPath(); ctx.roundRect(-25, -68, 52, 56, 12); ctx.fill();

    ctx.fillStyle = 'rgba(76, 33, 10, 0.52)';
    ctx.beginPath(); ctx.roundRect(-6, -61, 19, 16, 4); ctx.fill();
    for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.roundRect(-5, -42 + r * 10, 8, 8, 2.5);
        ctx.roundRect(5, -42 + r * 10, 8, 8, 2.5);
        ctx.fill();
    }

    const vestGradL = ctx.createLinearGradient(-27, -70, -2, -10);
    vestGradL.addColorStop(0, '#3b82f6');
    vestGradL.addColorStop(0.5, '#1d4ed8');
    vestGradL.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = vestGradL;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-26, -66); ctx.lineTo(-4, -69); ctx.lineTo(-4, -10); ctx.lineTo(-26, -12);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    const vestGradR = ctx.createLinearGradient(11, -70, 28, -10);
    vestGradR.addColorStop(0, '#2563eb');
    vestGradR.addColorStop(1, '#172554');
    ctx.fillStyle = vestGradR;
    ctx.beginPath();
    ctx.moveTo(11, -69); ctx.lineTo(27, -65); ctx.lineTo(27, -12); ctx.lineTo(11, -10);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-22, -50, 13, 14);
    ctx.strokeRect(14, -50, 10, 14);

    drawRoosterHead(ctx, 4, -68, 1.02, beakOpen);
    ctx.restore();

    if (barbellInFront) {
        drawHeavyBarbell(ctx, barbellX, barbellY, barbellAngle, 0.94, barbellFlex);
    }

    drawMuscularGalloArm(shoulderCenterX + 16, shoulderCenterY + 6, rHandX, rHandY, true);
}

function drawSayuri_body(ctx) {
    const t = this.animTime;
    const breath = Math.sin(t * 0.11) * 2.0;

    let hipX = 0;
    let hipY = -98 + breath * 0.5;
    let torsoLean = 0.06;
    let lFootX = -22, lFootY = -5;
    let rFootX = 24, rFootY = -5;
    let lHandX = -28, lHandY = -128 + breath;
    let rHandX = 48, rHandY = -142 + breath;

    let poleX = -28, poleY = -96;
    let poleAngle = -0.08;
    let poleSwing = Math.sin(t * 0.1) * 0.3;
    let showStethoscopeWhip = false;
    let showSyringe = false;
    let syringeScale = 1.0;
    let syringeX = 56, syringeY = -138, syringeAng = 0;

    if (this.state === 'walk') {
        const cycle = t * 0.27;
        const stride = Math.sin(cycle) * 28;
        lFootX = -4 + stride; rFootX = 4 - stride;
        lFootY = -5 - Math.max(0, Math.cos(cycle) * 13);
        rFootY = -5 - Math.max(0, -Math.cos(cycle) * 13);
        poleSwing = Math.cos(cycle) * 0.8;
    } else if (this.state === 'crouch') {
        hipY = -74; torsoLean = 0.16;
        poleX = 28; poleY = -88; poleAngle = 0.22;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vr = this.attackVariant || this.attackType;
        if (this.attackType === 'light') {
            showStethoscopeWhip = true;
            const ext = (f >= 3 && f <= 13) ? 1 : 0.25;
            if (vr === 'chainLight') {
                // 聴診器・引き戻し連打（鋭く前傾スナップ！）
                hipY = -92; torsoLean = 0.36 * ext;
                rHandX = 56 + ext * 38; rHandY = -136;
                lHandX = 12; lHandY = -132;
            } else {
                torsoLean = 0.24 * ext;
                rHandX = 48 + ext * 32; rHandY = -146;
            }
        } else if (this.attackType === 'heavy') {
            const active = (f >= 6 && f <= 19);
            if (vr === 'comboFinish') {
                // 特大注射器・強制鎮静フィニッシュ！
                showSyringe = true;
                syringeScale = 1.42;
                if (active) {
                    torsoLean = 0.44;
                    rHandX = 76; rHandY = -136;
                    syringeX = 96; syringeY = -136; syringeAng = 0.02;
                } else {
                    torsoLean = -0.22;
                    rHandX = 14; rHandY = -138;
                    syringeX = 26; syringeY = -138; syringeAng = -0.14;
                }
            } else if (vr === 'chainLow') {
                // 点滴スタンド・すくい上げ（低姿勢から上へ跳ね上げ！）
                hipY = active ? -84 : -64;
                torsoLean = active ? -0.18 : 0.32;
                rHandX = active ? 66 : 32; rHandY = active ? -156 : -88;
                lHandX = active ? 42 : 16; lHandY = active ? -134 : -96;
                poleX = active ? 82 : 34; poleY = active ? -150 : -80;
                poleAngle = active ? 0.55 : 1.75; poleSwing = active ? 1.6 : 0.4;
            } else if (vr === 'chainFwd') {
                // 緊急コール・点滴突貫（前傾ステップ突き！）
                hipY = -88;
                torsoLean = active ? 0.46 : -0.10;
                rHandX = active ? 82 : 18; rHandY = -128;
                lHandX = active ? 44 : 6;  lHandY = -124;
                poleX = active ? 96 : 26; poleY = -126;
                poleAngle = 1.55; poleSwing = active ? 2.0 : 0.3;
            } else if (vr === 'heavy2') {
                // 点滴棒・脳天叩き割り（大きく振りかぶって真下へ叩きつけ！）
                torsoLean = active ? 0.48 : -0.34;
                rHandX = active ? 72 : -8; rHandY = active ? -112 : -178;
                lHandX = active ? 44 : -18; lHandY = active ? -116 : -172;
                poleX = active ? 86 : -12; poleY = active ? -104 : -184;
                poleAngle = active ? 1.85 : -0.45; poleSwing = active ? 2.2 : 0.2;
            } else if (active) {
                torsoLean = 0.38;
                rHandX = 64; rHandY = -132;
                lHandX = 42; lHandY = -126;
                poleX = 78; poleY = -124; poleAngle = 1.28; poleSwing = 1.8;
            } else {
                torsoLean = -0.24;
                poleX = -26; poleY = -130; poleAngle = -0.65;
            }
        } else if (this.attackType === 'special') {
            showSyringe = true;
            syringeScale = 1.15;
            if (f < 15) {
                torsoLean = -0.25; rHandX = 12; rHandY = -138;
                syringeX = 24; syringeY = -138; syringeAng = -0.15;
            } else {
                torsoLean = 0.42; rHandX = 72; rHandY = -136;
                syringeX = 88; syringeY = -136; syringeAng = 0.04;
            }
        } else if (this.attackType === 'super') {
            if (f < 22) {
                const wave = Math.sin(f * 1.6);
                torsoLean = 0.3;
                rHandX = 58 + wave * 25; rHandY = -138 + wave * 18;
                poleX = 78 + wave * 32; poleY = -128; poleAngle = 1.1 + wave * 0.55;
            } else {
                showSyringe = true; syringeScale = 1.65;
                torsoLean = 0.46; rHandX = 76; rHandY = -134;
                syringeX = 98; syringeY = -134; syringeAng = 0;
            }
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 62;
    const shoulderCenterY = hipY - cosT * 62;

    const drawNurseArm = (sx, sy, ex, ey, hx, hy, isFront) => {
        const skinFill = isFront ? '#fde0cb' : '#e5b598';
        const skinStroke = '#a66e4e';
        drawRoundedLimb(ctx, sx, sy, ex, ey, 9.5, 8, skinFill, skinStroke);
        const slvX = sx + (ex - sx) * 0.64;
        const slvY = sy + (ey - sy) * 0.64;
        drawRoundedLimb(ctx, sx, sy, slvX, slvY, 11.5, 9.5, '#f8fafc', '#64748b');
        drawRoundedLimb(ctx, ex, ey, hx, hy, 8, 6.2, skinFill, skinStroke);

        const gloveGrad = ctx.createRadialGradient(hx + 2, hy - 2, 1, hx, hy, 9);
        gloveGrad.addColorStop(0, '#bae6fd');
        gloveGrad.addColorStop(0.5, '#38bdf8');
        gloveGrad.addColorStop(1, '#0284c7');
        ctx.fillStyle = gloveGrad;
        ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill();
    };

    if (!(this.state === 'attack' && (this.attackType === 'heavy' || (this.attackType === 'super' && this.attackFrame < 22)))) {
        drawIVPoleWeapon(ctx, poleX, poleY, poleAngle, 0.92, poleSwing);
    }

    const lElbow = solveIK(shoulderCenterX - 15, shoulderCenterY + 5, lHandX, lHandY, 33, 33, 1, 'arm');
    drawNurseArm(shoulderCenterX - 15, shoulderCenterY + 5, lElbow.jx, lElbow.jy, lHandX, lHandY, false);

    const lKnee = solveIK(hipX - 8, hipY, lFootX, lFootY, 47, 46, 1, 'leg');
    const rKnee = solveIK(hipX + 8, hipY, rFootX, rFootY, 47, 46, 1, 'leg');
    [
        [hipX - 8, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false],
        [hipX + 8, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true]
    ].forEach(([hx, hy, kx, ky, fx, fy, isFront]) => {
        const stockColor = isFront ? '#f8fafc' : '#cbd5e1';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 13, 9.5, stockColor, '#64748b');
        drawRoundedLimb(ctx, kx, ky, fx, fy, 9.5, 6.8, stockColor, '#64748b');
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(fx - 10, fy - 7, 26, 12, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(fx - 10, fy + 2, 26, 3);
    });

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);
    const skirtGrad = ctx.createLinearGradient(-25, -18, 26, 18);
    skirtGrad.addColorStop(0, '#ffffff');
    skirtGrad.addColorStop(0.55, '#f1f5f9');
    skirtGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = skirtGrad;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-17, -18); ctx.lineTo(17, -18);
    ctx.quadraticCurveTo(25, 0, 27, 17); ctx.lineTo(-25, 17);
    ctx.quadraticCurveTo(-23, 0, -17, -18);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    const tunicGrad = ctx.createLinearGradient(-22, -72, 24, -14);
    tunicGrad.addColorStop(0, '#ffffff');
    tunicGrad.addColorStop(0.55, '#f8fafc');
    tunicGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = tunicGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -68); ctx.lineTo(21, -68);
    ctx.quadraticCurveTo(27, -50, 21, -36);
    ctx.lineTo(16, -16); ctx.lineTo(-16, -16); ctx.lineTo(-20, -40);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-17, -21, 34, 6);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(1, -22, 8, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(11, -60, 3, 9);
    ctx.fillRect(8, -57, 9, 3);

    drawNurseHead(ctx, 2, -74, 0.98, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    const rElbow = solveIK(shoulderCenterX + 12, shoulderCenterY + 6, rHandX, rHandY, 34, 34, 1, 'arm');
    drawNurseArm(shoulderCenterX + 12, shoulderCenterY + 6, rElbow.jx, rElbow.jy, rHandX, rHandY, true);

    if (showStethoscopeWhip) {
        const f = this.attackFrame;
        const whipReach = 62 + Math.sin((f / 14) * Math.PI) * 58;
        const tipX = rHandX + whipReach;
        const tipY = rHandY - 8 + Math.cos(f * 0.9) * 22;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(rHandX, rHandY);
        ctx.quadraticCurveTo(rHandX + whipReach * 0.5, rHandY - 26, tipX, tipY);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tipX, tipY, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    if (this.state === 'attack' && (this.attackType === 'heavy' || (this.attackType === 'super' && this.attackFrame < 22))) {
        drawIVPoleWeapon(ctx, poleX, poleY, poleAngle, 1.0, poleSwing);
    }

    if (showSyringe) {
        const liqCol = this.attackType === 'super' ? '#ec4899' : '#10b981';
        drawMedicalSyringe(ctx, syringeX, syringeY, syringeAng, syringeScale, liqCol);
    }
}

function drawHanako_body(ctx) {
    const t = this.animTime;
    const hoverY = -16 + Math.sin(t * 0.09) * 7;
    const glitchX = (t % 47 < 3 || this.state === 'attack') ? (Math.random() - 0.5) * 5 : 0;

    let hipX = glitchX;
    let hipY = -98 + hoverY;
    let torsoLean = 0.14;
    let lFootX = -10, lFootY = -12 + hoverY;
    let rFootX = 8, rFootY = -8 + hoverY;
    let lHandX = 24, lHandY = -118 + hoverY + Math.sin(t * 0.12) * 4;
    let rHandX = 44, rHandY = -124 + hoverY + Math.cos(t * 0.12) * 4;

    const vrH = this.attackVariant || this.attackType || '';
    if (this.state === 'ko') {
        ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const active = (f >= 4 && f <= 16);
        if (vrH === 'chainLight') {
            torsoLean = 0.42; hipX += 10;
            rHandX = 86; rHandY = -132 + hoverY;
            lHandX = 62; lHandY = -114 + hoverY;
        } else if (vrH === 'chainLow') {
            hipY = active ? -114 + hoverY : -68 + hoverY;
            torsoLean = active ? -0.22 : 0.34;
            rHandX = 64; rHandY = active ? -168 + hoverY : -74 + hoverY;
            lHandX = 48; lHandY = active ? -154 + hoverY : -82 + hoverY;
        } else if (vrH === 'chainFwd' || vrH === 'comboFinish') {
            torsoLean = 0.38;
            rHandX = 76; rHandY = -148 + hoverY;
            lHandX = 56; lHandY = -136 + hoverY;
        } else if (vrH === 'heavy2') {
            torsoLean = -0.18;
            rHandX = 48; rHandY = -176 + hoverY;
            lHandX = 24; lHandY = -172 + hoverY;
        } else {
            torsoLean = 0.3;
            rHandX = 68; rHandY = -142 + hoverY;
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 60;
    const shoulderCenterY = hipY - cosT * 60;

    const miasma = ctx.createRadialGradient(hipX, hipY - 25, 10, hipX, hipY - 25, 88);
    miasma.addColorStop(0, 'rgba(153, 27, 27, 0.32)');
    miasma.addColorStop(0.6, 'rgba(88, 28, 135, 0.16)');
    miasma.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = miasma;
    ctx.beginPath(); ctx.ellipse(hipX, hipY - 25, 76, 105, 0, 0, Math.PI * 2); ctx.fill();

    const drawGhostArm = (sx, sy, ex, ey, hx, hy) => {
        drawRoundedLimb(ctx, sx, sy, ex, ey, 9, 7.5, '#cbd5e1', '#64748b');
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy - 6); ctx.lineTo(ex + 6, ey - 5);
        ctx.lineTo(ex + 2, ey + 22); ctx.lineTo(sx - 8, sy + 14);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        drawRoundedLimb(ctx, ex, ey, hx, hy, 7, 5.5, '#cbd5e1', '#64748b');
        ctx.fillStyle = '#991b1b';
        ctx.beginPath(); ctx.arc(hx, hy, 6.5, 0, Math.PI * 2); ctx.fill();
    };

    const lElbow = solveIK(shoulderCenterX - 12, shoulderCenterY + 5, lHandX, lHandY, 33, 33, 1, 'arm');
    drawGhostArm(shoulderCenterX - 12, shoulderCenterY + 5, lElbow.jx, lElbow.jy, lHandX, lHandY);

    drawRoundedLimb(ctx, hipX - 6, hipY + 35, lFootX, lFootY, 7, 5, '#94a3b8', '#475569');
    drawRoundedLimb(ctx, hipX + 6, hipY + 35, rFootX, rFootY, 7, 5, '#cbd5e1', '#475569');

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean * 0.55);

    const gownGrad = ctx.createLinearGradient(-24, -68, 26, 76);
    gownGrad.addColorStop(0, '#f8fafc');
    gownGrad.addColorStop(0.55, '#e2e8f0');
    gownGrad.addColorStop(1, '#475569');
    ctx.fillStyle = gownGrad;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-19, -68); ctx.lineTo(19, -68); ctx.lineTo(28, 72);
    ctx.lineTo(18, 64); ctx.lineTo(10, 76); ctx.lineTo(0, 65);
    ctx.lineTo(-10, 77); ctx.lineTo(-19, 64); ctx.lineTo(-28, 72);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
    ctx.beginPath();
    ctx.ellipse(4, -38, 14, 19, 0.2, 0, Math.PI * 2);
    ctx.ellipse(-8, -10, 11, 16, -0.3, 0, Math.PI * 2);
    ctx.ellipse(9, 22, 13, 22, 0.15, 0, Math.PI * 2);
    ctx.fill();

    drawGhostHead(ctx, 4, -70, 1.0, this.state === 'attack', t);
    ctx.restore();

    const rElbow = solveIK(shoulderCenterX + 10, shoulderCenterY + 5, rHandX, rHandY, 34, 34, 1, 'arm');
    drawGhostArm(shoulderCenterX + 10, shoulderCenterY + 5, rElbow.jx, rElbow.jy, rHandX, rHandY);

    drawPoltergeistKnife(ctx, -28, -148 + hoverY + Math.sin(t * 0.15) * 9, 0.15, 0.78);
    if (this.state === 'attack') {
        const f = this.attackFrame;
        const prog = Math.min(1, f / 13);
        if (vrH === 'comboHeavy' || vrH === 'heavy2') {
            const cnt = vrH === 'heavy2' ? 4 : 3;
            for (let k = 0; k < cnt; k++) {
                const kx = vrH === 'heavy2' ? (58 + k * 34) : (56 + prog * 115 + k * 18);
                const ky = vrH === 'heavy2' ? (-210 + prog * 165 - k * 14) : (-156 + k * 28 + Math.sin(f * 0.6 + k) * 12);
                const kang = vrH === 'heavy2' ? 1.48 : (0.12 * (k - 1));
                drawPoltergeistKnife(ctx, kx, ky, kang, 1.05);
            }
        } else if (vrH === 'chainLow') {
            drawPoltergeistKnife(ctx, 74 + prog * 46, -24 - prog * 118, -1.25, 1.15);
            drawPoltergeistKnife(ctx, 104 + prog * 46, -12 - prog * 102, -1.35, 1.0);
        } else if (vrH === 'comboFinish') {
            drawPoltergeistTV(ctx, 42 + prog * 128, -172 + prog * 46, prog * 0.45, 1.45, t);
            drawPoltergeistKnife(ctx, 64 + prog * 115, -182 + prog * 24, 0.25, 1.0);
        } else if (vrH === 'chainFwd') {
            drawPoltergeistTV(ctx, 56 + prog * 135, -126, prog * 0.25, 1.18, t);
        } else if (this.attackType === 'light') {
            const reach = Math.min(1, f / 10) * 125;
            drawPoltergeistKnife(ctx, rHandX + 18 + reach, rHandY - 10, 0.08, 1.05);
            drawPoltergeistKnife(ctx, rHandX + reach * 0.78, rHandY + 14, -0.12, 0.9);
        } else {
            drawPoltergeistTV(ctx, 48 + prog * 112, -165 + prog * 42, prog * 0.65, 1.12, t);
        }
    }
}

function drawKeita_body(ctx) {
    const t = this.animTime;
    const breath = Math.sin(t * 0.12) * 2.2;

    let hipX = 14;
    let hipY = -88 + breath * 0.5;
    let rearHipX = -46;
    let rearHipY = -84 + breath * 0.5;
    let torsoLean = 0.08;

    let flFootX = 6, flFootY = -4;
    let frFootX = 28, frFootY = -4;
    let blFootX = -56, blFootY = -4;
    let brFootX = -36, brFootY = -4;

    let lHandX = 56, lHandY = -142 + breath;
    let rHandX = 36, rHandY = -128 + breath;

    if (this.state === 'walk') {
        const cycle = t * 0.32;
        const s1 = Math.sin(cycle) * 24;
        flFootX = 14 + s1; frFootX = 18 - s1;
        blFootX = -48 - s1; brFootX = -42 + s1;
    } else if (this.state === 'crouch') {
        hipY = -68; rearHipY = -64; torsoLean = 0.18;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vrK = this.attackVariant || this.attackType || '';
        const active = (f >= 4 && f <= 17);
        if (vrK === 'chainLight') {
            torsoLean = 0.34;
            rHandX = active ? 92 : 42; rHandY = -142;
            lHandX = active ? 78 : 56; lHandY = -126;
            flFootX = 24; frFootX = 44;
        } else if (vrK === 'comboHeavy') {
            // 万馬券ボディ・左フック
            hipY = active ? -74 : -84;
            torsoLean = active ? 0.44 : -0.12;
            lHandX = active ? 104 : 20; lHandY = active ? -102 : -122;
            rHandX = 24; rHandY = -132;
            flFootX = 22; frFootX = 48;
        } else if (vrK === 'chainLow') {
            // 大穴・前蹄かき上げ（競走馬の前脚で足元から跳ね上げ！）
            hipY = active ? -96 : -78;
            torsoLean = active ? -0.16 : 0.22;
            flFootX = active ? 86 : 24; flFootY = active ? -76 : -8;
            frFootX = active ? 108 : 36; frFootY = active ? -94 : -8;
            rHandX = 56; rHandY = -148; lHandX = 36; lHandY = -144;
        } else if (vrK === 'chainFwd') {
            // 最終直線・ギャロップ突進（4脚フル疾走＋右ストレート！）
            const gal = Math.sin(f * 1.2) * 26;
            hipY = -82; torsoLean = 0.46;
            flFootX = 42 + gal; flFootY = -28;
            frFootX = 68 - gal; frFootY = -36;
            blFootX = -68 - gal * 0.7; brFootX = -32 + gal * 0.7;
            rHandX = active ? 114 : 38; rHandY = -132;
            lHandX = 52; lHandY = -144;
        } else if (vrK === 'heavy2') {
            // 単勝オールイン・大砲ストレート〆
            hipY = -84; torsoLean = active ? 0.52 : -0.22;
            rHandX = active ? 128 : -8; rHandY = -134;
            lHandX = active ? 10 : 62; lHandY = -138;
            flFootX = 46; flFootY = -18; frFootX = 72; frFootY = -24;
        } else if (vrK === 'comboFinish') {
            // G1ゴール板・ウイニングスタンプ〆（豪快な前脚立ち＆両前蹄叩き潰し！）
            hipY = active ? -112 : -124;
            rearHipY = -86;
            torsoLean = active ? 0.36 : -0.28;
            flFootX = active ? 76 : 38; flFootY = active ? -34 : -88;
            frFootX = active ? 98 : 54; frFootY = active ? -24 : -102;
            rHandX = active ? 98 : 48; rHandY = active ? -188 : -168;
            lHandX = active ? 66 : 32; lHandY = active ? -172 : -160;
        } else {
            torsoLean = 0.28;
            rHandX = 76; rHandY = -138;
            if (this.attackType === 'heavy') {
                flFootX = 56; flFootY = -42;
                frFootX = 76; frFootY = -56;
            }
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 60;
    const shoulderCenterY = hipY - cosT * 60;

    const drawCentaurArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 32, 32, 1, 'arm');
        const skinTone = isFront ? '#fdf7f2' : '#e6d3c7';
        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 11.5, 9.5, skinTone, '#b89f91');
        const slvX = sx + (elbow.jx - sx) * 0.6;
        const slvY = sy + (elbow.jy - sy) * 0.6;
        drawRoundedLimb(ctx, sx, sy, slvX, slvY, 13, 11, isFront ? '#ffffff' : '#e2e8f0', '#64748b');
        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 9.5, 8, skinTone, '#b89f91');
        const gloveAng = Math.atan2(hy - elbow.jy, hx - elbow.jx);
        drawRealisticGlove(ctx, hx, hy, gloveAng, isFront ? 0.96 : 0.86, isFront);
    };

    const drawHorseLeg = (hx, hy, fx, fy, isFrontSide) => {
        const knee = solveIK(hx, hy, fx, fy, 42, 42, 1, 'leg');
        const coat = isFrontSide ? '#9a3412' : '#7c2d12';
        drawRoundedLimb(ctx, hx, hy, knee.jx, knee.jy, 13, 9.5, coat, '#451a03');
        drawRoundedLimb(ctx, knee.jx, knee.jy, fx, fy, 9, 6.5, coat, '#451a03');
        drawRoundedLimb(ctx, fx - (fx - knee.jx) * 0.25, fy - (fy - knee.jy) * 0.25, fx, fy, 7, 6.5, '#f8fafc');
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(fx - 7, fy - 4, 16, 8);
    };

    // Flowing Horse Tail
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.moveTo(rearHipX - 16, rearHipY - 10);
    ctx.quadraticCurveTo(rearHipX - 58, rearHipY - 18, rearHipX - 66, rearHipY + 26);
    ctx.quadraticCurveTo(rearHipX - 42, rearHipY + 20, rearHipX - 18, rearHipY + 2);
    ctx.closePath(); ctx.fill();

    drawHorseLeg(rearHipX - 4, rearHipY, blFootX, blFootY, false);
    drawHorseLeg(hipX - 4, hipY, flFootX, flFootY, false);

    // Racehorse Barrel & #7 Saddle Cloth
    const horseGrad = ctx.createLinearGradient(rearHipX - 24, rearHipY - 26, hipX + 24, hipY + 18);
    horseGrad.addColorStop(0, '#7c2d12');
    horseGrad.addColorStop(0.45, '#b45309');
    horseGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = horseGrad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rearHipX - 18, rearHipY - 14);
    ctx.quadraticCurveTo((rearHipX + hipX) * 0.5, rearHipY - 26, hipX + 18, hipY - 16);
    ctx.quadraticCurveTo(hipX + 26, hipY + 4, hipX + 12, hipY + 16);
    ctx.quadraticCurveTo((rearHipX + hipX) * 0.5, hipY + 20, rearHipX - 12, rearHipY + 14);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    const clothX = (rearHipX + hipX) * 0.5 - 18;
    const clothY = rearHipY - 21;
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(clothX, clothY, 38, 28, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(clothX + 16, clothY - 2, 5, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('7', clothX + 11, clothY + 20);

    drawHorseLeg(rearHipX + 6, rearHipY + 2, brFootX, brFootY, true);
    drawHorseLeg(hipX + 6, hipY + 2, frFootX, frFootY, true);

    drawCentaurArm(shoulderCenterX + 4, shoulderCenterY + 6, lHandX, lHandY, false);

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-22, -68, 46, 58, 10); ctx.fill(); ctx.stroke();

    // Mt. Fuji & Red Sun Graphic on T-Shirt Chest
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(8, -45, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(-18, -16); ctx.quadraticCurveTo(-5, -28, -2, -46);
    ctx.lineTo(7, -46); ctx.quadraticCurveTo(11, -28, 22, -16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-2, -46); ctx.lineTo(7, -46); ctx.lineTo(10, -36);
    ctx.lineTo(3, -39); ctx.lineTo(-5, -36);
    ctx.closePath(); ctx.fill();

    drawCentaurHumanHead(ctx, 2, -72, 0.96, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    drawCentaurArm(shoulderCenterX - 6, shoulderCenterY + 8, rHandX, rHandY, true);

    if (this.state === 'attack' && (this.attackType === 'special' || this.attackType === 'super')) {
        const f = this.attackFrame;
        drawStampedeRacehorse(ctx, 20 + f * 9, -28, 1.42, 1, '#9a3412', '#2563eb', f * 0.85);
        if (this.attackType === 'super') {
            drawStampedeRacehorse(ctx, -30 + f * 11, -12, 1.55, 3, '#451a03', '#dc2626', f * 0.95 + 1.5);
        }
    }
}

function drawUme_body(ctx) {
    const t = this.animTime;
    const breath = Math.sin(t * 0.11) * 1.8;

    let hipX = -10;
    let hipY = -78 + breath * 0.5;
    let torsoLean = 0.24;
    let mouthOpen = 0;
    let lFootX = -26, lFootY = -4;
    let rFootX = 8, rFootY = -4;

    let walkerX = 36, walkerY = 0, walkerTilt = 0;
    let wheelRot = (this.x * 0.12);
    let lHandX = walkerX - 10, lHandY = -79 + breath * 0.5;
    let rHandX = walkerX - 2, rHandY = -78 + breath * 0.5;

    let showCupWeapon = false;
    let showCaneWeapon = false;
    let showPoisonBreath = false;
    let caneAngle = 0.4;

    if (this.state === 'walk') {
        const cycle = t * 0.32;
        const step = Math.sin(cycle) * 18;
        lFootX = -18 + step; rFootX = -2 - step;
        walkerX = 38 + Math.sin(cycle * 2) * 2;
    } else if (this.state === 'crouch') {
        hipY = -62; torsoLean = 0.36;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 80);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vrU = this.attackVariant || this.attackType || '';
        if (this.attackType === 'light') {
            showCupWeapon = true;
            const ext = (f >= 3 && f <= 10) ? 1 : 0.25;
            if (vrU === 'chainLight') {
                const wave = Math.sin(f * 1.4) * 14;
                torsoLean = 0.36;
                rHandX = 36 + ext * 68; rHandY = -112 + wave;
                lHandX = 24 + ext * 38; lHandY = -102 - wave;
            } else {
                torsoLean = 0.28 + ext * 0.14;
                rHandX = 32 + ext * 62; rHandY = -114 + ext * 8;
            }
        } else if (this.attackType === 'heavy') {
            const active = (f >= 5 && f <= 17);
            if (vrU === 'chainFwd') {
                // 爆走シルバーカー・歩行器アタック！
                walkerX = active ? 84 : 44;
                walkerTilt = active ? -0.18 : 0;
                wheelRot += f * 0.65;
                torsoLean = 0.48;
                lHandX = walkerX - 10; lHandY = -82;
                rHandX = walkerX - 2;  rHandY = -80;
            } else if (vrU === 'chainLow') {
                // 木杖フック・すね引っ掛け上げ！
                showCaneWeapon = true;
                hipY = active ? -72 : -60;
                torsoLean = active ? 0.08 : 0.42;
                rHandX = active ? 68 : 26;
                rHandY = active ? -136 : -68;
                caneAngle = active ? 0.45 : 1.95;
            } else if (vrU === 'heavy2') {
                // 昭和の喝！・脳天木杖落とし〆
                showCaneWeapon = true;
                torsoLean = active ? 0.52 : -0.12;
                rHandX = active ? 76 : 2;
                rHandY = active ? -88 : -162;
                caneAngle = active ? 1.82 : -0.85;
            } else if (vrU === 'comboFinish') {
                // 極上毒霧・フルスイング杖〆
                showCaneWeapon = true;
                mouthOpen = active ? 1.0 : 0.3;
                showPoisonBreath = active;
                torsoLean = active ? 0.46 : -0.05;
                rHandX = active ? 82 : 6;
                rHandY = active ? -108 : -150;
                caneAngle = active ? 1.48 : -0.75;
            } else {
                showCaneWeapon = true;
                torsoLean = active ? 0.42 : 0.05;
                rHandX = active ? 68 : 8;
                rHandY = active ? -106 : -148;
                caneAngle = active ? 1.38 : -0.65;
            }
        } else if (this.attackType === 'special') {
            mouthOpen = f < 10 ? 0.4 : 1.0;
            showPoisonBreath = f >= 10;
        } else if (this.attackType === 'super') {
            const wave = Math.sin(f * 1.5);
            torsoLean = 0.35; mouthOpen = 1.0;
            showPoisonBreath = true;
            showCupWeapon = (f % 4 < 2);
            showCaneWeapon = (f % 4 >= 2);
            rHandX = 58 + wave * 32; rHandY = -112;
            caneAngle = 1.15 + wave * 0.45;
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 50;
    const shoulderCenterY = hipY - cosT * 50;

    const drawGrannyArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 28, 28, 1, 'arm');
        const cardiganCol = isFront ? '#7e22ce' : '#581c87';
        const skinCol = isFront ? '#e2c2ab' : '#caa68e';
        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 12.5, 10.5, cardiganCol, '#3b0764');
        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 10.5, 8, cardiganCol, '#3b0764');
        ctx.fillStyle = skinCol;
        ctx.strokeStyle = '#8c674f';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(hx, hy, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };

    drawGrannyArm(shoulderCenterX - 10, shoulderCenterY + 4, lHandX, lHandY, false);

    const lKnee = solveIK(hipX - 8, hipY, lFootX, lFootY, 36, 36, 1, 'leg');
    const rKnee = solveIK(hipX + 8, hipY, rFootX, rFootY, 36, 36, 1, 'leg');
    [
        [hipX - 8, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false],
        [hipX + 8, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true]
    ].forEach(([hx, hy, kx, ky, fx, fy, isFront]) => {
        const pantCol = isFront ? '#57534e' : '#44403c';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 14.5, 11.5, pantCol, '#1c1917');
        drawRoundedLimb(ctx, kx, ky, fx, fy, 11.5, 9, pantCol, '#1c1917');
        ctx.fillStyle = '#78350f';
        ctx.beginPath(); ctx.roundRect(fx - 9, fy - 6, 24, 11, 5); ctx.fill();
    });

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);
    const bodyGrad = ctx.createRadialGradient(8, -28, 6, 2, -28, 42);
    bodyGrad.addColorStop(0, '#a855f7');
    bodyGrad.addColorStop(0.55, '#7e22ce');
    bodyGrad.addColorStop(1, '#4c1d95');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#2e1065';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(4, -28, 32, 34, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(12, -26, 20, 29, 0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    drawGrannyHead(ctx, 8, -62, 1.0, this.state === 'hit', mouthOpen);
    ctx.restore();

    drawElderlyWalker(ctx, walkerX, walkerY, walkerTilt, wheelRot);
    drawGrannyArm(shoulderCenterX + 8, shoulderCenterY + 6, rHandX, rHandY, true);

    if (showCupWeapon) drawCeramicCup(ctx, rHandX + 10, rHandY - 2, 0.45, 1.25, true);
    if (showCaneWeapon) drawWoodenCane(ctx, rHandX, rHandY, caneAngle, 1.15);

    if (showPoisonBreath) {
        const f = this.attackFrame;
        const headWorldX = hipX + sinT * 58 + 18;
        const headWorldY = hipY - cosT * 58 - 14;
        const reach = this.attackType === 'super' ? 185 : Math.min(165, (f - 9) * 19);
        const breathGrad = ctx.createLinearGradient(headWorldX, headWorldY, headWorldX + reach, headWorldY);
        breathGrad.addColorStop(0, 'rgba(163, 230, 53, 0.9)');
        breathGrad.addColorStop(0.55, 'rgba(34, 197, 94, 0.75)');
        breathGrad.addColorStop(1, 'rgba(147, 51, 234, 0.15)');
        ctx.fillStyle = breathGrad;
        ctx.beginPath();
        ctx.moveTo(headWorldX, headWorldY - 5);
        ctx.lineTo(headWorldX + reach, headWorldY - 36);
        ctx.arc(headWorldX + reach, headWorldY, 36, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.lineTo(headWorldX, headWorldY + 6);
        ctx.closePath();
        ctx.fill();
    }
}

function drawRyujiOrTakeshi_body(ctx) {
    // RYUJI (龍) & TAKESHI (B-PAN): Full Realistic Anatomical Rendering
    const isRyuji = this.id === 'ryuji';
    const t = this.animTime;
    const breath = Math.sin(t * 0.1) * 2.2;
    let hipX = 0;
    let hipY = -98 + breath * 0.5;
    let torsoLean = isRyuji ? 0.07 : 0.11;
    let headBob = breath;

    let lFootX = -28, lFootY = -6;
    let rFootX = 30, rFootY = -6;
    let lHandX = isRyuji ? -6 : 18;
    let lHandY = isRyuji ? -120 + breath : -158 + breath;
    let rHandX = isRyuji ? 44 : 42;
    let rHandY = isRyuji ? -138 + breath : -152 + breath;

    if (this.state === 'walk') {
        const cycle = t * 0.26, stride = Math.sin(cycle) * 32;
        lFootX = -6 + stride; rFootX = 6 - stride;
        lFootY = -6 - Math.max(0, Math.cos(cycle) * 14);
        rFootY = -6 - Math.max(0, -Math.cos(cycle) * 14);
        hipY = -96 + Math.abs(Math.sin(cycle)) * 4;
        torsoLean = 0.15;
    } else if (this.state === 'jump') {
        lFootX = -20; lFootY = -22; rFootX = 24; rFootY = -30;
    } else if (this.state === 'crouch') {
        hipY = -72; torsoLean = 0.18;
        lHandX = 24; lHandY = -132; rHandX = 34; rHandY = -136;
    } else if (this.state === 'hit' && this.faceState === 'heavyHit') {
        hipX = -14; torsoLean = -0.44; headBob = -5;
        lHandX = -26; lHandY = -126; rHandX = 16; rHandY = -124;
    } else if (this.state === 'hit') {
        hipX = -8; torsoLean = -0.34; headBob = 6;
        lHandX = -20; lHandY = -120; rHandX = 12; rHandY = -115;
    } else if (this.state === 'dizzy') {
        const sway = Math.sin(t * 0.22);
        hipX = sway * 6;
        torsoLean = sway * 0.24;
        lHandX = -16; lHandY = -112;
        rHandX = 18; rHandY = -110;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95);
    } else if (this.state === 'attack') {
        const f = this.attackFrame;
        const vr = this.attackVariant || this.attackType;
        if (this.attackType === 'light') {
            const ext = (f >= 3 && f <= 11) ? 1 : 0.25;
            if (isRyuji) {
                if (vr === 'chainLight') {
                    // 連撃エルボー：前傾して鋭い肘打ちを叩き込む！
                    hipY = -92; torsoLean = 0.36 * ext;
                    rHandX = 24 + ext * 38; rHandY = -136;
                    lHandX = -16; lHandY = -126;
                    rFootX = 36; lFootX = -26;
                } else if (vr === 'light2') {
                    lHandX = 36 + ext * 76; lHandY = -148;
                    rHandX = 6; rHandY = -140;
                    torsoLean = 0.30 * ext;
                } else if (vr === 'light3') {
                    lHandX = 34 + ext * 72; lHandY = -146;
                    rHandX = -18; rHandY = -132;
                    torsoLean = -0.22 * ext;
                } else if (vr === 'lowLight') {
                    hipY = -62; torsoLean = 0.32;
                    rHandX = 36 + ext * 68; rHandY = -88;
                } else {
                    rHandX = 34 + ext * 72; rHandY = -152;
                    lHandX = 12; lHandY = -142;
                    torsoLean = 0.22 * ext;
                }
            } else {
                if (vr === 'chainLight') {
                    // 高速ダッキングフック：低く沈み込んで素早く横フックを振り抜く！
                    hipY = -74; torsoLean = 0.36 * ext; hipX = 8 * ext;
                    rHandX = 30 + ext * 76; rHandY = -126;
                    lHandX = -6; lHandY = -130;
                    rFootX = 36; lFootX = -26;
                } else {
                    const flickY = vr === 'light2' ? -152 : (vr === 'light3' ? -146 : -162);
                    const reach = vr === 'light3' ? 88 : (vr === 'light2' ? 80 : 72);
                    rHandX = 36 + ext * reach; rHandY = (vr === 'lowLight') ? -92 : flickY;
                    if (vr === 'lowLight') { hipY = -62; torsoLean = 0.28; }
                    else torsoLean = 0.24 * ext;
                    lHandX = vr === 'light2' ? (24 + ext * 44) : 14;
                    lHandY = -142;
                }
            }
        } else if (this.attackType === 'heavy') {
            const active = (f >= 6 && f <= 18);
            if (isRyuji) {
                if (vr === 'comboHeavy') {
                    // 喧嘩ボディブロー：低く踏み込んで腹をえぐる強烈な中段フック！
                    hipY = active ? -76 : -84;
                    torsoLean = active ? 0.42 : -0.14;
                    lHandX = active ? 102 : 4; lHandY = active ? -112 : -118;
                    rHandX = active ? -14 : 26; rHandY = -130;
                    rFootX = active ? 42 : 24; lFootX = -26;
                } else if (vr === 'chainLow') {
                    // すくいロー＆アッパー蹴り：低空から上へ蹴り上げる浮かせ技！
                    hipY = active ? -78 : -54;
                    torsoLean = active ? -0.38 : 0.18;
                    rFootX = active ? 104 : 46; rFootY = active ? -96 : -14;
                    lFootX = -20; lFootY = -6;
                    lHandX = -22; lHandY = -112; rHandX = 28; rHandY = -102;
                } else if (vr === 'heavy2') {
                    // 豪腕ラリアット：大きく胸を張り、右腕を真横に豪快に振り抜く！
                    hipY = -94;
                    torsoLean = active ? 0.34 : -0.26;
                    rHandX = active ? 116 : -28; rHandY = -142;
                    lHandX = active ? -26 : 30; lHandY = -132;
                    rFootX = active ? 44 : 20; lFootX = -30;
                } else if (vr === 'lowHeavy') {
                    hipY = active ? -36 : -68;
                    torsoLean = active ? -0.56 : -0.15;
                    rFootX = active ? 114 : 44; rFootY = active ? -12 : -40;
                    lFootX = active ? -24 : -18; lFootY = -8;
                    lHandX = -22; lHandY = -58; rHandX = 22; rHandY = -55;
                } else if (vr === 'fwdHeavy' || vr === 'chainFwd') {
                    // 飛び膝蹴り／ステップ飛び膝蹴り
                    hipY = active ? -118 : -92;
                    torsoLean = active ? 0.30 : 0.08;
                    rFootX = active ? 56 : 34; rFootY = active ? -64 : -32;
                    lHandX = -18; lHandY = -144; rHandX = 36; rHandY = -136;
                } else if (active) {
                    // 龍牙・回転ソバット(comboFinish) / 強ハイキック
                    torsoLean = vr === 'comboFinish' ? -0.40 : -0.32;
                    hipY = vr === 'comboFinish' ? -112 : -108;
                    rFootX = vr === 'comboFinish' ? 122 : 102;
                    rFootY = vr === 'comboFinish' ? -154 : -146;
                    lHandX = -28; lHandY = -138;
                    rHandX = 32; rHandY = -132;
                } else {
                    torsoLean = -0.12;
                    rFootX = 45; rFootY = -55;
                }
            } else {
                if (vr === 'comboHeavy') {
                    // レバーブロー（中継）：左肩を深く沈め、相手の脇腹へ鋭い左フックを叩き込む！
                    hipY = active ? -66 : -78;
                    torsoLean = active ? 0.46 : -0.12;
                    hipX = active ? 16 : 2;
                    lHandX = active ? 106 : 2; lHandY = active ? -98 : -112;
                    rHandX = active ? 8 : 26; rHandY = -132;
                    rFootX = active ? 42 : 24; lFootX = -26;
                } else if (vr === 'chainLow') {
                    // ガゼルパンチ（浮かせ）：低く溜めてからバネのように跳ね上がる対空左フック！
                    if (active) {
                        hipY = -106; torsoLean = -0.10; hipX = 14;
                        lHandX = 96; lHandY = -182;
                        rHandX = -10; rHandY = -126;
                        rFootX = 34; rFootY = -22; lFootX = -24; lFootY = -14;
                    } else {
                        hipY = -56; torsoLean = 0.42; hipX = 6;
                        lHandX = 6; lHandY = -74; rHandX = 22; rHandY = -108;
                    }
                } else if (vr === 'chainFwd') {
                    // デンプシー・ステップ連打：8の字ウィービングで左右フックを高速連射！
                    const weave = Math.sin(f * 1.35);
                    hipY = -76 + Math.abs(weave) * 8;
                    torsoLean = 0.38 + weave * 0.14;
                    hipX = 18;
                    if (active) {
                        rHandX = weave >= 0 ? 114 : 26; rHandY = -128 - weave * 10;
                        lHandX = weave < 0 ? 108 : 20;  lHandY = -124 + weave * 10;
                    } else {
                        rHandX = 14; rHandY = -126; lHandX = 18; lHandY = -132;
                    }
                    rFootX = 40; lFootX = -28;
                } else if (vr === 'heavy2') {
                    // スマッシュ・クロスカウンター：全身の体重を乗せた極限の右クロスストレート！
                    if (active) {
                        hipY = -80; torsoLean = 0.50; hipX = 26;
                        rHandX = 128; rHandY = -134;
                        lHandX = -22; lHandY = -138;
                        rFootX = 48; lFootX = -32;
                    } else {
                        hipY = -88; torsoLean = -0.22;
                        rHandX = -22; rHandY = -134; lHandX = 28; lHandY = -140;
                    }
                } else if (vr === 'comboFinish') {
                    // ハリケーン・アッパー（コンボ〆）：天を貫く豪快アッパーカット！
                    if (active) {
                        hipY = -98; torsoLean = -0.20; hipX = 12;
                        rHandX = 72; rHandY = -212;
                        lHandX = -14; lHandY = -128;
                        rFootX = 36; lFootX = -26;
                    } else {
                        hipY = -66; torsoLean = 0.32;
                        rHandX = 14; rHandY = -86; lHandX = 24; lHandY = -126;
                    }
                } else if (vr === 'lowHeavy') {
                    hipY = active ? -58 : -76;
                    torsoLean = active ? 0.44 : 0.14;
                    hipX = active ? 14 : 4;
                    rHandX = active ? 98 : 16; rHandY = active ? -92 : -114;
                    lHandX = 8; lHandY = -124;
                } else if (vr === 'fwdHeavy') {
                    if (active) {
                        hipY = -80; torsoLean = 0.46; hipX = 22;
                        rHandX = 122; rHandY = -132;
                        lHandX = 14; lHandY = -144;
                    } else {
                        hipY = -86; torsoLean = -0.12;
                        rHandX = -12; rHandY = -132;
                    }
                } else if (active) {
                    hipY = -80; torsoLean = 0.38; hipX = 14;
                    rHandX = 102; rHandY = -118;
                    lHandX = 18; lHandY = -148;
                } else {
                    hipY = -88; torsoLean = -0.1;
                    rHandX = -10; rHandY = -130;
                }
            }
        } else if (this.attackType === 'special') {
            if (f < 13) {
                if (isRyuji) {
                    hipY = -84; torsoLean = -0.35;
                    rHandX = 48; rHandY = -145;
                    lHandX = 36; lHandY = -140;
                } else {
                    hipY = -66; torsoLean = 0.35;
                    rHandX = 18; rHandY = -112;
                    lHandX = 28; lHandY = -118;
                }
            } else {
                if (isRyuji) {
                    hipY = -104; torsoLean = 0.58; headBob = 14;
                    rHandX = 42; rHandY = -138;
                    lHandX = 34; lHandY = -134;
                    rFootX = 56; rFootY = -52;
                } else {
                    hipY = -116; torsoLean = -0.18;
                    rHandX = 86; rHandY = -205;
                    lHandX = 20; lHandY = -138;
                }
            }
        } else if (this.attackType === 'super') {
            if (isRyuji) {
                const wave = Math.sin(f * 1.5);
                torsoLean = f > 25 ? 0.45 : 0.28;
                if (f % 2 === 0 && f < 25) {
                    rFootX = 88 + wave * 25;
                    rFootY = -125 + wave * 30;
                }
                rHandX = 76 + wave * 42;
                rHandY = -150 + Math.cos(f * 1.5) * 24;
                lHandX = 68 - wave * 42;
                lHandY = -142 - Math.cos(f * 1.5) * 24;
            } else {
                const fig8 = f * 0.9;
                hipY = -84 + Math.sin(fig8 * 2) * 10;
                torsoLean = 0.28 + Math.cos(fig8) * 0.18;
                rHandX = 82 + Math.sin(fig8 * 1.8) * 44;
                rHandY = -152 + Math.cos(fig8 * 1.8) * 26;
                lHandX = 78 - Math.sin(fig8 * 1.8) * 44;
                lHandY = -146 - Math.cos(fig8 * 1.8) * 26;
            }
        }
    }

    const cosT = Math.cos(torsoLean), sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 64, shoulderCenterY = hipY - cosT * 64;
    const lShoulderX = shoulderCenterX - (isRyuji ? 20 : 16), lShoulderY = shoulderCenterY + (isRyuji ? 6 : 4);
    const rShoulderX = shoulderCenterX + (isRyuji ? 19 : 14), rShoulderY = shoulderCenterY + (isRyuji ? 5 : 4);

    if (!isRyuji) {
        // B-PAN Back Arm
        const lElbow = solveIK(lShoulderX, lShoulderY, lHandX, lHandY, 34, 34, 1, 'arm');
        drawRoundedLimb(ctx, lShoulderX, lShoulderY, lElbow.jx, lElbow.jy, 13, 10.5, '#b6784e', '#7c4927');
        drawRoundedLimb(ctx, lShoulderX, lShoulderY, (lShoulderX + lElbow.jx) * 0.55, (lShoulderY + lElbow.jy) * 0.55, 14, 12.5, '#18181b');
        drawRoundedLimb(ctx, lElbow.jx, lElbow.jy, lHandX, lHandY, 10.5, 9, '#c6885c', '#7c4927');
        drawRealisticGlove(ctx, lHandX, lHandY, Math.atan2(lHandY - lElbow.jy, lHandX - lElbow.jx), 0.86, false);
    }

    // Legs & Boots/Shoes
    const lKnee = solveIK(hipX - 10, hipY, lFootX, lFootY, 48, 46, 1, 'leg');
    const rKnee = solveIK(hipX + 10, hipY, rFootX, rFootY, 48, 46, 1, 'leg');
    if (isRyuji && this.state === 'attack' && this.attackType === 'special' && this.attackFrame >= 13) {
        rKnee.jx = hipX + 68;
        rKnee.jy = hipY - 14;
    }
    const drawLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
        if (isRyuji) {
            drawRyujiJeansAndBoot(ctx, hx, hy, kx, ky, fx, fy, isFront);
        } else {
            const trackShade = isFront ? '#18181b' : '#09090b';
            drawRoundedLimb(ctx, hx, hy, kx, ky, 16, 13, trackShade, '#27272a');
            drawRoundedLimb(ctx, kx, ky, fx, fy, 13, 10, trackShade, '#27272a');
            ctx.fillStyle = '#18181b';
            ctx.beginPath(); ctx.roundRect(fx - 10, fy - 11, 28, 17, 4); ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(fx - 8, fy - 4, 24, 6);
        }
    };
    drawLeg(hipX - 10, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
    drawLeg(hipX + 10, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

    // Ryuji Lead/Far Arm drawn before torso so chest & open placket remain unobstructed
    let rElbow = null;
    if (isRyuji) {
        rElbow = solveIK(rShoulderX, rShoulderY, rHandX, rHandY, 34, 34, 1, 'arm');
        drawRyujiDenimSleeve(ctx, rShoulderX, rShoulderY, rElbow.jx, rElbow.jy, rHandX, rHandY, 12.2, 10.2, 8.8, false);
    }

    // Sculpted Torso & Head
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);

    if (isRyuji) {
        // Dark brown-black leather belt & silver buckle
        ctx.fillStyle = '#140c08';
        ctx.beginPath(); ctx.roundRect(-24, -10, 48, 13, 4); ctx.fill();
        ctx.fillStyle = '#1e3a5f';
        ctx.fillRect(-23, -1, 46, 5);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-17, -10, 3.5, 11);
        ctx.fillRect(16.5, -10, 3.5, 11);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(0.5, -8.5, 8.5, 8.5);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0.5, -4.2); ctx.lineTo(5.2, -4.2); ctx.stroke();

        // Sun-tanned bare torso base
        const torsoSkin = ctx.createLinearGradient(-15, -73, 24, 0);
        torsoSkin.addColorStop(0, '#eab084');
        torsoSkin.addColorStop(0.48, '#c78456');
        torsoSkin.addColorStop(1, '#8c502b');
        ctx.fillStyle = torsoSkin;
        ctx.beginPath(); ctx.roundRect(-23, -73, 46, 65, 9); ctx.fill();

        // Upper pectoral specular highlight
        ctx.fillStyle = 'rgba(254, 220, 188, 0.36)';
        ctx.beginPath();
        ctx.ellipse(-2, -60, 7.5, 4.2, -0.1, 0, Math.PI * 2);
        ctx.ellipse(10.5, -60, 6.8, 4.0, 0.1, 0, Math.PI * 2);
        ctx.fill();

        // Clavicles (鎖骨)
        ctx.strokeStyle = 'rgba(88, 38, 14, 0.62)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10.5, -67.5); ctx.quadraticCurveTo(-3, -64.5, 2.5, -65.5);
        ctx.moveTo(15.5, -67.5); ctx.quadraticCurveTo(9.5, -64.5, 5.5, -65.5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(253, 224, 194, 0.48)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-10, -68.6); ctx.quadraticCurveTo(-3, -65.6, 2.2, -66.6);
        ctx.moveTo(15, -68.6); ctx.quadraticCurveTo(9.5, -65.6, 5.8, -66.6);
        ctx.stroke();

        // Pectoral lower-edge undercut & sternal center groove
        ctx.strokeStyle = 'rgba(78, 30, 10, 0.72)';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(-7.2, -48.5); ctx.quadraticCurveTo(-1.2, -44.2, 3.8, -46.8);
        ctx.moveTo(4.4, -46.8); ctx.quadraticCurveTo(9.8, -44.2, 15.2, -48.5);
        ctx.moveTo(4.0, -64.5); ctx.lineTo(4.0, -11.5);
        ctx.stroke();

        // Chiseled 6-pack abs
        const abRows = [-43, -32.5, -22];
        for (let r = 0; r < abRows.length; r++) {
            const ay = abRows[r];
            [-3.8, 5.2].forEach(ax => {
                ctx.fillStyle = 'rgba(78, 32, 11, 0.56)';
                ctx.beginPath(); ctx.roundRect(ax - 0.5, ay + 0.6, 7.2, 8.6, 2.6); ctx.fill();
                const abGrad = ctx.createLinearGradient(ax, ay, ax, ay + 8.2);
                abGrad.addColorStop(0, '#e5aa7c');
                abGrad.addColorStop(0.55, '#c48052');
                abGrad.addColorStop(1, '#93542d');
                ctx.fillStyle = abGrad;
                ctx.beginPath(); ctx.roundRect(ax, ay, 6.7, 7.9, 2.4); ctx.fill();
            });
        }
        ctx.fillStyle = 'rgba(74, 28, 9, 0.65)';
        ctx.beginPath(); ctx.ellipse(4.0, -11.8, 1.3, 1.8, 0, 0, Math.PI * 2); ctx.fill();

        const denimPattern = getDenimWeavePattern(ctx);
        const drawSilverButton = (bx, by, br = 1.55) => {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(bx, by, br + 0.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.45, 0, Math.PI * 2); ctx.fill();
        };

        // Popped denim collar around neck base
        ctx.fillStyle = '#1b385c';
        ctx.beginPath();
        ctx.moveTo(-21, -70); ctx.lineTo(-17.5, -80); ctx.lineTo(-6.5, -75); ctx.lineTo(-6, -68);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(11.5, -68); ctx.lineTo(12, -75); ctx.lineTo(21, -79); ctx.lineTo(23.5, -69);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0d1b2e';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Left Open Denim Jacket Panel (#1e3a5f base + #4a78a8 vintage wash + cached weave)
        const traceLeftPanel = () => {
            ctx.beginPath();
            ctx.moveTo(-26, -71); ctx.lineTo(-4.5, -73); ctx.lineTo(-5.5, -4); ctx.lineTo(-27, -6);
            ctx.closePath();
        };
        const jGradL = ctx.createLinearGradient(-27, -73, -4, -4);
        jGradL.addColorStop(0, '#1e3a5f');
        jGradL.addColorStop(0.55, '#173050');
        jGradL.addColorStop(1, '#10233d');
        traceLeftPanel();
        ctx.fillStyle = jGradL;
        ctx.fill();

        ctx.save();
        traceLeftPanel();
        ctx.clip();
        const washL = ctx.createRadialGradient(-16, -54, 2, -16, -46, 28);
        washL.addColorStop(0, 'rgba(74, 120, 168, 0.72)');
        washL.addColorStop(1, 'rgba(74, 120, 168, 0)');
        ctx.fillStyle = washL;
        ctx.fillRect(-28, -74, 25, 72);
        if (denimPattern) {
            ctx.fillStyle = denimPattern;
            ctx.fillRect(-28, -74, 25, 72);
        }
        ctx.restore();
        traceLeftPanel();
        ctx.strokeStyle = '#0c192b';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Right Open Denim Jacket Panel
        const traceRightPanel = () => {
            ctx.beginPath();
            ctx.moveTo(12.2, -73); ctx.lineTo(25.5, -69); ctx.lineTo(25.5, -6); ctx.lineTo(11.4, -4);
            ctx.closePath();
        };
        const jGradR = ctx.createLinearGradient(11, -73, 26, -4);
        jGradR.addColorStop(0, '#1e3a5f');
        jGradR.addColorStop(0.6, '#142946');
        jGradR.addColorStop(1, '#0d1d33');
        traceRightPanel();
        ctx.fillStyle = jGradR;
        ctx.fill();

        ctx.save();
        traceRightPanel();
        ctx.clip();
        const washR = ctx.createRadialGradient(18, -54, 2, 18, -46, 22);
        washR.addColorStop(0, 'rgba(74, 120, 168, 0.62)');
        washR.addColorStop(1, 'rgba(74, 120, 168, 0)');
        ctx.fillStyle = washR;
        ctx.fillRect(10, -74, 18, 72);
        if (denimPattern) {
            ctx.fillStyle = denimPattern;
            ctx.fillRect(10, -74, 18, 72);
        }
        ctx.restore();
        traceRightPanel();
        ctx.strokeStyle = '#0c192b';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Thick Raised Front Plackets & Waistband Hem
        ctx.fillStyle = '#29507d';
        ctx.fillRect(-8.2, -72.5, 3.6, 68.5);
        ctx.fillRect(11.8, -72.5, 3.6, 68.5);
        ctx.fillStyle = '#183354';
        ctx.fillRect(-27, -9.5, 22, 5.5);
        ctx.fillRect(11.5, -9.5, 14, 5.5);
        ctx.strokeStyle = '#0f1e36';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-8.2, -72); ctx.lineTo(-8.2, -4);
        ctx.moveTo(15.4, -72); ctx.lineTo(15.4, -4);
        ctx.stroke();

        // Flap Chest Pockets (フラップ付き胸ポケット)
        ctx.fillStyle = '#193354';
        ctx.beginPath(); ctx.roundRect(-22.5, -53, 13.5, 15, 1.5); ctx.fill();
        ctx.fillStyle = '#2b5484';
        ctx.beginPath();
        ctx.moveTo(-23, -55.5); ctx.lineTo(-8.5, -55.5); ctx.lineTo(-8.5, -53.2);
        ctx.lineTo(-15.7, -48.8); ctx.lineTo(-23, -53.2);
        ctx.closePath(); ctx.fill();

        ctx.fillStyle = '#172e4d';
        ctx.beginPath(); ctx.roundRect(15.8, -53, 8.8, 14.5, 1.5); ctx.fill();
        ctx.fillStyle = '#264b77';
        ctx.beginPath();
        ctx.moveTo(15.5, -55.5); ctx.lineTo(24.8, -55.5); ctx.lineTo(24.8, -53.2);
        ctx.lineTo(20.2, -49.2); ctx.lineTo(15.5, -53.2);
        ctx.closePath(); ctx.fill();

        // Gold-Orange Dashed Denim Topstitching (#f59e0b)
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.05;
        ctx.setLineDash([2.5, 1.8]);
        ctx.beginPath();
        ctx.moveTo(-7.2, -71); ctx.lineTo(-7.2, -5.5);
        ctx.moveTo(14.5, -71); ctx.lineTo(14.5, -5.5);
        ctx.moveTo(-25.5, -63); ctx.lineTo(-8.5, -63);
        ctx.moveTo(15.5, -63); ctx.lineTo(24.8, -62);
        ctx.moveTo(-26.5, -8.5); ctx.lineTo(-6, -8.5);
        ctx.moveTo(12, -8.5); ctx.lineTo(25, -8.5);
        // Collar stitch
        ctx.moveTo(-17.5, -78.2); ctx.lineTo(-7.5, -74.2);
        ctx.moveTo(13, -74.2); ctx.lineTo(20.5, -77.5);
        ctx.stroke();
        ctx.strokeRect(-22.5, -53, 13.5, 15);
        ctx.strokeRect(15.8, -53, 8.8, 14.5);
        ctx.beginPath();
        ctx.moveTo(-22.5, -53.2); ctx.lineTo(-15.7, -49.2); ctx.lineTo(-9.0, -53.2);
        ctx.moveTo(15.8, -53.2); ctx.lineTo(20.2, -49.5); ctx.lineTo(24.4, -53.2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Buttonholes (left placket) & Metallic Silver Buttons (right placket + flaps)
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.1;
        [-61, -45, -29, -13].forEach(by => {
            ctx.beginPath(); ctx.moveTo(-7.3, by); ctx.lineTo(-5.3, by); ctx.stroke();
            drawSilverButton(13.6, by, 1.55);
        });
        drawSilverButton(-15.7, -51.6, 1.45);
        drawSilverButton(20.2, -51.6, 1.35);
    } else {
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.roundRect(-24, -10, 48, 14, 4); ctx.fill();
        const teeGrad = ctx.createLinearGradient(-26, -74, 26, 0);
        teeGrad.addColorStop(0, '#27272a');
        teeGrad.addColorStop(0.5, '#18181b');
        teeGrad.addColorStop(1, '#09090b');
        ctx.fillStyle = teeGrad;
        ctx.beginPath(); ctx.roundRect(-26, -74, 52, 68, 11); ctx.fill();
    }

    const bodyFaceState = this.faceState || resolveFighterFaceState(this, this._trueState || this.state);
    const bodyLowHp = (this.isLowHpPinch !== undefined) ? this.isLowHpPinch : isFighterLowHpPinch(this);
    const isDamageFace = (bodyFaceState === 'hit' || bodyFaceState === 'heavyHit' || bodyFaceState === 'down' || bodyFaceState === 'ko');
    const isRoundWinPose = (typeof gameState !== 'undefined' && gameState === 'ko' && this.hp > 0 && !isDamageFace);
    if (isRoundWinPose) {
        this._winGlintTick = (this._winGlintTick || 0) + 1;
    } else {
        this._winGlintTick = 0;
    }

    if (isRyuji && this._lastHairSimTick !== this.animTime) {
        this._lastHairSimTick = this.animTime;
        const localVx = (this.vx || 0) * (this.facing || 1);
        const vy = (this.vy || 0);
        const dLean = torsoLean - (this._prevTorsoLean || torsoLean);
        this._prevTorsoLean = torsoLean;
        const atkImpulse = (this.state === 'attack' && this.attackFrame >= 2 && this.attackFrame <= 18) ? 0.28 : 0;
        const targetSway = Math.max(-0.36, Math.min(0.68,
            localVx * 0.048 - vy * 0.030 + atkImpulse - dLean * 1.35 + Math.sin(this.animTime * 0.085) * 0.035
        ));
        this._hairSpringVel = ((this._hairSpringVel || 0) + (targetSway - (this._hairSpringAngle || 0)) * 0.17) * 0.77;
        this._hairSpringAngle = Math.max(-0.42, Math.min(0.74, (this._hairSpringAngle || 0) + this._hairSpringVel));

        if (this.state === 'attack' && this.hasHit && !this.wasEvaded) {
            if (!this._hitGlintLatched) {
                this._hitGlintLatched = true;
                this._hitGlintTimer = 14;
            }
        } else {
            this._hitGlintLatched = false;
        }
        if ((this._hitGlintTimer || 0) > 0) this._hitGlintTimer--;
    }

    let glintAlpha = 0;
    if (isRyuji && !isDamageFace) {
        if ((this._hitGlintTimer || 0) > 0) {
            glintAlpha = Math.max(glintAlpha, Math.sin(((this._hitGlintTimer || 0) / 14) * Math.PI));
        }
        if (typeof superFreezeFrames !== 'undefined' && superFreezeFrames > 0 && typeof superAttacker !== 'undefined' && superAttacker === this) {
            const sfMax = (typeof superFreezeMax !== 'undefined' && superFreezeMax > 0) ? superFreezeMax : 24;
            const p = Math.max(0, Math.min(1, 1 - superFreezeFrames / sfMax));
            if (p >= 0.12 && p <= 0.82) glintAlpha = Math.max(glintAlpha, Math.sin(((p - 0.12) / 0.70) * Math.PI));
        }
        if (this.state === 'attack' && this.attackType === 'super' && this.attackFrame >= 1 && this.attackFrame <= 20) {
            glintAlpha = Math.max(glintAlpha, Math.sin(((this.attackFrame - 1) / 19) * Math.PI));
        }
        if (isRoundWinPose && this._winGlintTick >= 6 && this._winGlintTick <= 32) {
            glintAlpha = Math.max(glintAlpha, Math.sin(((this._winGlintTick - 6) / 26) * Math.PI));
        }
    }
    this._currentGlintAlpha = glintAlpha;
    drawRealisticHead(ctx, this.id, 2, -78 + headBob * 0.3, 0.96, isDamageFace, {
        faceState: bodyFaceState,
        isLowHp: bodyLowHp,
        glintAlpha,
        hairSway: this._hairSpringAngle || 0,
        inBody: true
    });
    if (isRyuji) {
        ctx.fillStyle = '#254a75';
        ctx.strokeStyle = '#0d1b2e';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(-21.5, -70); ctx.lineTo(-17.5, -80); ctx.lineTo(-8.2, -74.5); ctx.lineTo(-8.2, -68.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(12.2, -68.5); ctx.lineTo(12.2, -74.5); ctx.lineTo(21.2, -79); ctx.lineTo(23.8, -69);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 0.9;
        ctx.setLineDash([2.2, 1.6]);
        ctx.beginPath();
        ctx.moveTo(-17.2, -78); ctx.lineTo(-9.0, -73.6);
        ctx.moveTo(13.0, -73.6); ctx.lineTo(20.6, -77.2);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    ctx.restore();

    if (isRyuji) {
        // Near/Camera-Side Arm attached cleanly to outer shoulder
        const lElbow = solveIK(lShoulderX, lShoulderY, lHandX, lHandY, 34, 34, 1, 'arm');
        drawRyujiDenimSleeve(ctx, lShoulderX, lShoulderY, lElbow.jx, lElbow.jy, lHandX, lHandY, 12.6, 10.6, 9.2, true);
    } else {
        // B-PAN Front Arm
        const rElbow = solveIK(rShoulderX, rShoulderY, rHandX, rHandY, 34, 34, 1, 'arm');
        drawRoundedLimb(ctx, rShoulderX, rShoulderY, rElbow.jx, rElbow.jy, 13.5, 11, '#c6885c', '#7c4927');
        drawRoundedLimb(ctx, rShoulderX, rShoulderY, (rShoulderX + rElbow.jx) * 0.55, (rShoulderY + rElbow.jy) * 0.55, 15, 13.5, '#18181b');
        drawRoundedLimb(ctx, rElbow.jx, rElbow.jy, rHandX, rHandY, 11, 9.5, '#d2956b', '#7c4927');
        drawRealisticGlove(ctx, rHandX, rHandY, Math.atan2(rHandY - rElbow.jy, rHandX - rElbow.jx), 0.98, true);
    }

    // 5. SPECIAL & SUPER MOVE MOTION EFFECTS (龍の襟掴み頭突き・蒼龍乱舞 / B-PANのガゼルスマッシュ・デンプシーロール残像)
    if (this.state === 'attack' && this.attackFrame >= 4 && this.attackFrame <= 36) {
        ctx.save();
        const f = this.attackFrame;

        if (this.attackType === 'super') {
            if (isRyuji) {
                for (let i = 0; i < 4; i++) {
                    const ox = 55 + ((f * 17 + i * 31) % 65);
                    const oy = -165 + ((f * 23 + i * 29) % 85);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(ox - 35, oy); ctx.lineTo(ox + 15, oy);
                    ctx.stroke();
                    ctx.fillStyle = '#e0f2fe';
                    ctx.beginPath(); ctx.arc(ox + 15, oy, 7, 0, Math.PI * 2); ctx.fill();
                }
            } else {
                for (let i = 0; i < 4; i++) {
                    const ang = f * 0.8 + i * 1.5;
                    const gx = 74 + Math.cos(ang) * 34;
                    const gy = -146 + Math.sin(ang * 2) * 24;
                    ctx.globalAlpha = 0.68;
                    drawRealisticGlove(ctx, gx, gy, Math.sin(ang) * 0.3, 0.88, false);
                }
                ctx.globalAlpha = 1;
            }
        } else if (this.attackType === 'special' && f >= 13) {
            if (isRyuji) {
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(46, -158, 22 + (f - 13) * 3.5, -Math.PI * 0.45, Math.PI * 0.45);
                ctx.stroke();
            } else {
                const arcGrad = ctx.createLinearGradient(40, -60, 90, -210);
                arcGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
                arcGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.85)');
                arcGrad.addColorStop(1, '#fef08a');
                ctx.strokeStyle = arcGrad;
                ctx.lineWidth = 14;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(35, -75);
                ctx.quadraticCurveTo(98, -135, rHandX, rHandY);
                ctx.stroke();
            }
        } else {
            ctx.strokeStyle = isRyuji ? 'rgba(56, 189, 248, 0.7)' : 'rgba(239, 68, 68, 0.75)';
            ctx.lineWidth = 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (isRyuji && this.attackType === 'heavy') {
                ctx.moveTo(rFootX - 42, rFootY + 28);
                ctx.quadraticCurveTo(rFootX - 10, rFootY - 18, rFootX, rFootY);
            } else {
                ctx.moveTo(rHandX - 44, rHandY + 6);
                ctx.lineTo(rHandX, rHandY);
            }
            ctx.stroke();
        }
        ctx.restore();
    }
}

function drawPhantomHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    var hoodGrad = ctx.createRadialGradient(-4, -32, 4, 0, -24, 34);
    hoodGrad.addColorStop(0, '#ffffff');
    hoodGrad.addColorStop(0.6, '#f1f5f9');
    hoodGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = hoodGrad;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, 6);
    ctx.quadraticCurveTo(-28, -28, -6, -48);
    ctx.quadraticCurveTo(4, -54, 16, -42);
    ctx.quadraticCurveTo(28, -26, 24, 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.ellipse(4, -22, 15, 19, 0.05, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = isAttacking ? 16 : 10;
    [-2, 10].forEach(function(ex, i) {
        ctx.fillStyle = isHit ? '#ef4444' : '#fde047';
        ctx.beginPath();
        ctx.ellipse(ex, -23, isAttacking ? 4.8 : 4.0, isAttacking ? 3.2 : 2.3, i === 0 ? 0.18 : -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex + 0.6, -23.4, 1.3, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawPhantomAttackWave(ctx, attackType, f) {
    ctx.save();
    if (attackType === 'light') {
        var prog = Math.min(1, f / 12);
        var baseReach = 35 + prog * 155;
        for (var i = 0; i < 3; i++) {
            var rx = baseReach - i * 26;
            if (rx > 10) {
                var alpha = Math.max(0.15, (1 - prog * 0.45) - i * 0.22);
                ctx.strokeStyle = i === 0 ? 'rgba(254, 240, 138, ' + alpha + ')' : 'rgba(56, 189, 248, ' + alpha + ')';
                ctx.lineWidth = 6 - i * 1.5;
                ctx.beginPath(); ctx.arc(rx, -96, 28 + i * 8, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
            }
        }
    } else if (attackType === 'heavy') {
        var progH = Math.min(1, f / 18);
        var slashX = 42 + progH * 175, slashY = -98;
        var waveGrad = ctx.createRadialGradient(slashX - 10, slashY, 8, slashX, slashY, 68);
        waveGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        waveGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.82)');
        waveGrad.addColorStop(0.75, 'rgba(250, 204, 21, 0.55)');
        waveGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = waveGrad;
        ctx.beginPath();
        ctx.arc(slashX, slashY, 62, -Math.PI * 0.48, Math.PI * 0.48, false);
        ctx.quadraticCurveTo(slashX + 18, slashY, slashX, slashY - 62);
        ctx.closePath(); ctx.fill();
    } else {
        var progS = Math.min(1, f / 24);
        var pulseX = 52 + progS * 165, pulseY = -96, rad = 28 + progS * 88;
        var pGrad = ctx.createRadialGradient(pulseX, pulseY, 6, pulseX, pulseY, rad);
        pGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        pGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.72)');
        pGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath(); ctx.arc(pulseX, pulseY, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}

function drawPhantom_body(ctx) {
    var t = this.animTime;
    var floatY = -14 + Math.sin(t * 0.1) * 7;
    var isStealthed = (this.isInvisible && this.state !== 'ko' && gameState === 'playing');
    if (!isStealthed) {
        ctx.save();
        if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }
        else if (this.state === 'crouch') { ctx.translate(0, 22); ctx.scale(1.08, 0.78); }
        var vrPh = this.attackVariant || this.attackType || '';
        var afPh = this.attackFrame || 0;
        var sway = Math.sin(t * 0.12) * 6;
        var extraXPh = (this.state === 'attack' && vrPh === 'chainFwd') ? Math.sin(afPh * 0.8) * 14 : 0;
        var extraYPh = (this.state === 'attack' && vrPh === 'chainLow') ? (afPh >= 5 ? -26 : 18) : 0;
        ctx.translate(extraXPh, floatY + extraYPh);
        var phRot = 0.05;
        if (this.state === 'attack') {
            if (vrPh === 'chainFwd') phRot = 0.42;
            else if (vrPh === 'chainLow') phRot = (afPh >= 5) ? -0.18 : 0.28;
            else if (vrPh === 'comboFinish') phRot = Math.sin(afPh * 0.9) * 0.26;
            else phRot = 0.22;
        }
        ctx.rotate(phRot);
        var cloakGrad = ctx.createLinearGradient(-32, -135, 36, 0);
        cloakGrad.addColorStop(0, '#ffffff');
        cloakGrad.addColorStop(0.5, '#f1f5f9');
        cloakGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = cloakGrad; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-22, -124); ctx.quadraticCurveTo(0, -134, 22, -124);
        ctx.quadraticCurveTo(42, -70, 38 + sway, -6);
        ctx.lineTo(18, -16); ctx.lineTo(0, -4); ctx.lineTo(-18, -16); ctx.lineTo(-38 + sway, -6);
        ctx.quadraticCurveTo(-42, -70, -22, -124);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        drawPhantomHead(ctx, 4, -120, 1.05, this.state === 'hit', this.state === 'attack');
        ctx.restore();
    } else if (this.state === 'hit') {
        ctx.save(); ctx.globalAlpha = 0.45;
        drawPhantomHead(ctx, 4, -128, 1.0, true, false);
        ctx.restore();
    }
    if (this.state === 'attack') {
        drawPhantomAttackWave(ctx, this.attackType, this.attackFrame);
    }
}

// ② 🕰️ 古時計クロノス
function drawChronosDialHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-28, -52, 56, 48, [26, 26, 6, 6]);
    ctx.fill(); ctx.stroke();

    var dialGrad = ctx.createRadialGradient(0, -28, 2, 0, -28, 22);
    dialGrad.addColorStop(0, '#fef9c3');
    dialGrad.addColorStop(0.75, '#fde047');
    dialGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = dialGrad;
    ctx.beginPath(); ctx.arc(0, -28, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5; ctx.stroke();

    for (var i = 0; i < 12; i++) {
        var a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 16, -28 + Math.sin(a) * 16);
        ctx.lineTo(Math.cos(a) * 20, -28 + Math.sin(a) * 20);
        ctx.stroke();
    }

    ctx.fillStyle = isHit ? '#ef4444' : '#7c2d12';
    ctx.beginPath(); ctx.arc(2, -28, isAttacking ? 7.5 : 6.0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(3, -28, 2.5, 0, Math.PI * 2); ctx.fill();

    var hAng = frameCounter * 0.05;
    var mAng = frameCounter * 0.22;
    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -28); ctx.lineTo(Math.cos(hAng) * 12, -28 + Math.sin(hAng) * 12);
    ctx.moveTo(0, -28); ctx.lineTo(Math.cos(mAng) * 17, -28 + Math.sin(mAng) * 17);
    ctx.stroke();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawChronos_body(ctx) {
    var t = this.animTime;
    var hoverY = -8 + Math.sin(t * 0.09) * 5;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }
    ctx.translate(0, hoverY);

    var woodGrad = ctx.createLinearGradient(-28, -140, 28, 0);
    woodGrad.addColorStop(0, '#78350f');
    woodGrad.addColorStop(0.5, '#451a03');
    woodGrad.addColorStop(1, '#270e02');
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(-26, -118, 52, 112, 6); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-18, -96, 36, 72);
    ctx.strokeRect(-18, -96, 36, 72);

    var vrCh = this.attackVariant || this.attackType || '';
    var afCh = this.attackFrame || 0;
    var activeCh = (this.state === 'attack' && afCh >= 4 && afCh <= 17);
    var pendAng = Math.sin(t * 0.14) * 0.35;
    var pendLen = 58;
    if (this.state === 'attack' && this.attackType === 'heavy') {
        if (vrCh === 'comboHeavy') {
            pendAng = activeCh ? -1.45 : 0.65;
            pendLen = 148;
        } else if (vrCh === 'chainLow') {
            pendAng = activeCh ? -2.05 : -0.35;
            pendLen = 135;
        } else if (vrCh === 'chainFwd') {
            pendAng = -1.55;
            pendLen = 158;
        } else if (vrCh === 'heavy2') {
            pendAng = activeCh ? -0.78 : -2.65;
            pendLen = 156;
        } else if (vrCh === 'comboFinish') {
            pendAng = -1.55 + Math.sin(afCh * 0.9) * 0.85;
            pendLen = 164;
        } else {
            pendAng = -1.15;
            pendLen = 135;
        }
    }
    ctx.save();
    ctx.translate(0, -94);
    ctx.rotate(pendAng);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = (vrCh === 'heavy2' || vrCh === 'comboFinish') ? 5 : 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, pendLen); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, pendLen, (vrCh === 'comboFinish' || vrCh === 'heavy2') ? 28 : (this.state === 'attack' ? 22 : 13), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (this.state === 'attack') {
        var f = this.attackFrame;
        if (this.attackType === 'light' || vrCh === 'chainFwd') {
            var needleReach = 45 + Math.sin(Math.min(1, f / 10) * Math.PI) * (vrCh === 'chainLight' || vrCh === 'chainFwd' ? 185 : 145);
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(15, -125); ctx.lineTo(needleReach, -110); ctx.stroke();
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.moveTo(15, -115); ctx.lineTo(needleReach * 0.88, -95); ctx.stroke();
            if (vrCh === 'chainLight' || vrCh === 'chainFwd') {
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8;
                ctx.beginPath(); ctx.moveTo(15, -104); ctx.lineTo(needleReach * 0.95, -122); ctx.stroke();
            }
        } else if (this.attackType === 'special' || this.attackType === 'super' || vrCh === 'comboFinish' || vrCh === 'chainLow') {
            var r = (vrCh === 'chainLow') ? (26 + f * 4) : (35 + f * 6.5);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
            ctx.lineWidth = (vrCh === 'comboFinish') ? 5.5 : 4;
            ctx.beginPath(); ctx.arc(95, vrCh === 'chainLow' ? -58 : -95, r, 0, Math.PI * 2); ctx.stroke();
        }
    }

    drawChronosDialHead(ctx, 0, -112, 1.12, this.state === 'hit', this.state === 'attack');
    ctx.restore();
}

// ③ 🤖 暴走医療メカ パルス・ロボ
function drawPulseRoboHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-26, -46, 52, 40, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = (frameCounter % 12 < 6 || isAttacking) ? '#ef4444' : '#7f1d1d';
    ctx.beginPath(); ctx.roundRect(-8, -55, 16, 9, [5, 5, 0, 0]); ctx.fill();

    ctx.fillStyle = '#022c22';
    ctx.fillRect(-21, -41, 42, 30);

    ctx.strokeStyle = isHit ? '#ef4444' : '#4ade80';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-20, -26);
    ctx.lineTo(-10, -26);
    ctx.lineTo(-6, -30);
    ctx.lineTo(-2, -18);
    ctx.lineTo(2, -39);
    ctx.lineTo(6, -15);
    ctx.lineTo(10, -29);
    ctx.lineTo(20, -26);
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.font = '900 8px monospace';
    ctx.fillText(isAttacking ? '360J' : 'HR140', -19, -33);
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawPulseRobo_body(ctx) {
    var t = this.animTime;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-28, -22, 56, 16, 6); ctx.fill(); ctx.stroke();
    [-18, 18].forEach(function(wx) {
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(wx, -6, 7, 0, Math.PI * 2); ctx.fill();
        ctx.stroke();
    });

    var bodyGrad = ctx.createLinearGradient(-24, -96, 26, -22);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.7, '#cbd5e1');
    bodyGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-24, -94, 48, 72, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-3, -72, 6, 20);
    ctx.fillRect(-10, -65, 20, 6);

    var vrPr = this.attackVariant || this.attackType || '';
    var afPr = this.attackFrame || 0;
    var activePr = (this.state === 'attack' && afPr >= 4 && afPr <= 17);
    if (this.state === 'attack' && vrPr === 'chainFwd') {
        // 電磁ブースター噴射炎（背面）
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(-26, -68); ctx.lineTo(-78 - (afPr % 3) * 14, -56); ctx.lineTo(-26, -42);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-26, -62); ctx.lineTo(-56 - (afPr % 3) * 8, -56); ctx.lineTo(-26, -48);
        ctx.closePath(); ctx.fill();
    }
    var rHandX = 44, rHandY = -74;
    if (this.state === 'attack') {
        if (vrPr === 'chainLow') {
            rHandX = activePr ? 96 : 38;
            rHandY = activePr ? -136 : -28;
        } else if (vrPr === 'heavy2') {
            rHandX = activePr ? 84 : 32;
            rHandY = activePr ? -168 : -44;
        } else if (vrPr === 'chainFwd') {
            rHandX = activePr ? 116 : 58;
            rHandY = -72;
        } else if (vrPr === 'comboFinish') {
            rHandX = 108 + Math.sin(afPr * 1.4) * 18;
            rHandY = -88;
        } else {
            rHandX = 95 + Math.sin(afPr * (vrPr === 'chainLight' ? 1.5 : 0.8)) * 35;
            rHandY = -82;
        }
    }
    drawRoundedLimb(ctx, 16, -78, rHandX, rHandY, 10, 8, '#94a3b8', '#334155');

    ctx.fillStyle = (vrPr === 'comboFinish') ? '#facc15' : '#0ea5e9';
    ctx.strokeStyle = (vrPr === 'comboFinish') ? '#ef4444' : '#facc15';
    ctx.lineWidth = (vrPr === 'comboFinish') ? 2.8 : 2;
    ctx.beginPath(); ctx.roundRect(rHandX - 4, rHandY - 14, 16, 28, 4); ctx.fill(); ctx.stroke();

    if (this.state === 'attack') {
        var boltCnt = (vrPr === 'comboFinish' || this.attackType === 'super') ? 3 : 1;
        for (var bi = 0; bi < boltCnt; bi++) {
            var yOff = (bi - (boltCnt - 1) * 0.5) * 24;
            ctx.strokeStyle = (bi === 1) ? '#38bdf8' : '#fde047';
            ctx.lineWidth = (vrPr === 'comboFinish') ? 4.5 : 3.5;
            ctx.beginPath();
            ctx.moveTo(rHandX + 12, rHandY - 8 + yOff);
            ctx.lineTo(rHandX + 48, rHandY + ((t + bi) % 2 === 0 ? 20 : -20) + yOff);
            ctx.lineTo(rHandX + (vrPr === 'comboFinish' ? 128 : 88), rHandY + yOff);
            ctx.stroke();
        }
    }

    drawPulseRoboHead(ctx, 0, -96, 1.08, this.state === 'hit', this.state === 'attack');
    ctx.restore();
}

// ④ 🥫 暴走自販機 ベンディング・レックス
function drawVendingHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-26, -48, 52, 44, 5); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-21, -43, 42, 24);
    [-14, -4, 6, 14].forEach(function(cx, i) {
        ctx.fillStyle = i < 2 ? '#38bdf8' : '#f97316';
        ctx.fillRect(cx, -39, 6, 14);
    });

    ctx.fillStyle = '#fde047';
    ctx.font = '900 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isAttacking ? '777!' : '150円', 0, -10);
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawVending_body(ctx) {
    var t = this.animTime;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var vrVn = this.attackVariant || this.attackType || '';
    var afVn = this.attackFrame || 0;
    var activeVn = (this.state === 'attack' && afVn >= 4 && afVn <= 17);
    var bodyX = 0, bodyY = 0, bodyTilt = 0;
    if (this.state === 'attack') {
        if (this.attackType === 'special' || vrVn === 'heavy2') {
            bodyY = -Math.abs(Math.sin(afVn * 0.22)) * (vrVn === 'heavy2' ? 52 : 35);
            bodyTilt = (vrVn === 'heavy2' && activeVn) ? 0.16 : 0;
        } else if (vrVn === 'chainFwd') {
            bodyX = activeVn ? 16 : 4;
            bodyTilt = 0.22;
        } else if (vrVn === 'chainLow') {
            bodyY = activeVn ? -12 : 8;
            bodyTilt = activeVn ? -0.12 : 0.12;
        } else if (vrVn === 'comboFinish') {
            bodyY = -Math.abs(Math.sin(afVn * 0.7)) * 18;
            bodyX = Math.sin(afVn * 2.1) * 4;
        }
    }
    ctx.translate(bodyX, bodyY);
    if (bodyTilt) ctx.rotate(bodyTilt);

    var vGrad = ctx.createLinearGradient(-34, -138, 34, 0);
    vGrad.addColorStop(0, '#ef4444');
    vGrad.addColorStop(0.6, '#dc2626');
    vGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = vGrad;
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-32, -138, 64, 132, 6); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-26, -128, 52, 54);
    ctx.fillStyle = '#0284c7'; ctx.fillRect(-24, -104, 48, 5);
    ctx.fillStyle = '#ea580c'; ctx.fillRect(-24, -79, 48, 5);
    for (var c = 0; c < 4; c++) {
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(-20 + c * 11, -122, 8, 16);
        ctx.fillStyle = '#f97316'; ctx.fillRect(-20 + c * 11, -96, 8, 15);
    }

    ctx.fillStyle = '#09090b';
    ctx.fillRect(-22, -46, 44, 24);
    ctx.fillStyle = '#ffffff';
    for (var fx = -18; fx <= 14; fx += 8) {
        ctx.beginPath();
        ctx.moveTo(fx, -46); ctx.lineTo(fx + 4, -38); ctx.lineTo(fx + 8, -46);
        ctx.fill();
    }

    var armX = this.state === 'attack' ? (vrVn === 'chainFwd' ? 104 : 88) : 42;
    var armY = (this.state === 'attack' && vrVn === 'chainLow') ? (activeVn ? -116 : -34) : -72;
    drawRoundedLimb(ctx, 22, -78, armX, armY, 12, 10, '#64748b', '#1e293b');

    if (this.state === 'attack') {
        var f = this.attackFrame;
        var canN = (vrVn === 'comboFinish' || this.attackType === 'super') ? 6 : (vrVn === 'chainLight' || vrVn === 'comboHeavy' ? 4 : 2);
        for (var k = 0; k < canN; k++) {
            var canX = (vrVn === 'chainLow') ? (54 + k * 24 + f * 5) : (48 + f * 11 - k * 24);
            var canY = (vrVn === 'chainLow')
                ? (-22 - f * 9 - k * 14)
                : (-75 + ((k % 3) - 1) * 18 + Math.sin(f * 0.8 + k) * 10);
            ctx.fillStyle = (vrVn === 'chainLow' || k % 2 === 0) ? '#38bdf8' : '#f97316';
            ctx.strokeStyle = (vrVn === 'comboFinish') ? '#fef08a' : '#ffffff';
            ctx.lineWidth = (vrVn === 'comboFinish') ? 2.2 : 1.5;
            ctx.beginPath(); ctx.roundRect(canX, canY, 22, 13, 3); ctx.fill(); ctx.stroke();
        }
    }
    ctx.restore();
}

// ⑤ 🃏 影分身ドッペル
function drawDoppelHead(ctx, x, y, scale, isHit, isAttacking, isShadow) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = isShadow ? '#09090b' : '#1e1b4b';
    ctx.strokeStyle = isShadow ? '#7e22ce' : '#c084fc';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-24, -36, 48, 5);
    ctx.fillRect(-16, -62, 32, 26);
    ctx.strokeRect(-16, -62, 32, 26);

    ctx.fillStyle = isShadow ? '#18181b' : '#f8fafc';
    ctx.beginPath(); ctx.arc(0, -18, 17, 0, Math.PI * 2); ctx.fill();
    if (!isShadow) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(0, -18, 17, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
    }
    ctx.strokeStyle = '#a855f7'; ctx.stroke();

    ctx.fillStyle = isHit ? '#ef4444' : '#fde047';
    ctx.beginPath();
    ctx.arc(-6, -20, 3, 0, Math.PI * 2);
    ctx.arc(6, -20, 3, 0, Math.PI * 2);
    ctx.fill();
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawDoppel_body(ctx) {
    var t = this.animTime;
    var self = this;

    function renderMimeBody(offsetX, offsetY, isShadow) {
        ctx.save();
        ctx.translate(offsetX, offsetY);
        if (isShadow) ctx.globalAlpha = 0.62;

        var suitCol = isShadow ? '#09090b' : '#3b0764';
        var trimCol = isShadow ? '#7e22ce' : '#e9d5ff';
        drawRoundedLimb(ctx, -8, -82, -20, -5, 11, 8, suitCol, trimCol);
        drawRoundedLimb(ctx, 8, -82, 22, -5, 11, 8, suitCol, trimCol);

        ctx.fillStyle = suitCol;
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(-20, -132, 40, 56, 10); ctx.fill(); ctx.stroke();

        var vrDp = self.attackVariant || self.attackType || '';
        var afDp = self.attackFrame || 0;
        var activeDp = (self.state === 'attack' && afDp >= 4 && afDp <= 17);
        var handX = self.state === 'attack' ? 98 : 38;
        var handY = -116;
        if (self.state === 'attack') {
            if (vrDp === 'chainLow') {
                handX = activeDp ? 92 : 34;
                handY = activeDp ? -156 : -56;
            } else if (vrDp === 'comboHeavy' || vrDp === 'heavy2') {
                handX = activeDp ? 104 : 52;
                handY = -112;
            } else if (vrDp === 'chainFwd' || vrDp === 'comboFinish') {
                handX = activeDp ? 114 : 44;
                handY = -124;
            }
        }
        drawRoundedLimb(ctx, 12, -122, handX, handY, 9, 7, suitCol, trimCol);

        if (self.state === 'attack') {
            if (vrDp === 'comboHeavy' || vrDp === 'heavy2') {
                // パントマイム・見えない壁（半透明ネオンガラス壁！）
                var wallX = handX + 12 + (vrDp === 'heavy2' ? afDp * 4 : afDp * 2);
                ctx.fillStyle = isShadow ? 'rgba(168, 85, 247, 0.28)' : 'rgba(224, 231, 255, 0.34)';
                ctx.strokeStyle = (vrDp === 'heavy2') ? '#f43f5e' : '#c084fc';
                ctx.lineWidth = 2.6;
                ctx.fillRect(wallX, -172, 12, 134);
                ctx.strokeRect(wallX, -172, 12, 134);
            } else {
                var cardCnt = (vrDp === 'chainLight' || vrDp === 'comboFinish') ? 3 : 1;
                for (var ci = 0; ci < cardCnt; ci++) {
                    var cardX = handX + 18 + (afDp * 8) + ci * 20;
                    var cardY = handY - 6 + (ci - (cardCnt - 1) * 0.5) * 18;
                    ctx.fillStyle = isShadow ? '#a855f7' : '#ffffff';
                    ctx.strokeStyle = '#dc2626';
                    ctx.lineWidth = 1.5;
                    ctx.fillRect(cardX, cardY, 18, 12);
                    ctx.strokeRect(cardX, cardY, 18, 12);
                }
            }
        }

        drawDoppelHead(ctx, 0, -124, 1.0, self.state === 'hit', self.state === 'attack', isShadow);
        ctx.restore();
    }

    if (this.state === 'ko') {
        ctx.save(); ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95);
        renderMimeBody(0, 0, false);
        ctx.restore();
        return;
    }

    var vrDpTop = this.attackVariant || this.attackType || '';
    var shadowOffsetX = this.state === 'attack'
        ? (vrDpTop === 'comboFinish' ? 88 : (vrDpTop === 'chainFwd' || vrDpTop === 'chainLight' ? 56 : 36))
        : (-34 + Math.sin(t * 0.15) * 6);
    var shadowOffsetY = (this.state === 'attack' && vrDpTop === 'chainLow') ? -18 : -6;
    if (this.state === 'attack' && vrDpTop === 'comboFinish') {
        renderMimeBody(-46, -10, true);
    }
    renderMimeBody(shadowOffsetX, shadowOffsetY, true);
    renderMimeBody(0, 0, false);
}

// ⑥ 💪 巨大化ビルダー ギガ・パンプ
function drawGigaPumpHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    var skinGrad = ctx.createRadialGradient(2, -22, 2, 0, -22, 22);
    skinGrad.addColorStop(0, '#fbbf24');
    skinGrad.addColorStop(0.55, '#b45309');
    skinGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = skinGrad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-18, -42, 36, 40, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-10, -14, 22, 9, 3); ctx.fill(); ctx.stroke();

    ctx.fillStyle = isAttacking ? '#fef08a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(-5, -26, 3.2, 0, Math.PI * 2);
    ctx.arc(9, -26, 3.2, 0, Math.PI * 2);
    ctx.fill();
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawGigaPump_body(ctx) {
    var hpRatio = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
    var pumpScale = 1.0 + (1.0 - hpRatio) * 0.85;

    ctx.save();
    ctx.scale(pumpScale, pumpScale);
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var bronze1 = '#d97706';
    var bronze2 = '#92400e';
    var outline = '#451a03';

    drawRoundedLimb(ctx, -12, -88, -24, -5, 17, 12, bronze2, outline);
    drawRoundedLimb(ctx, 12, -88, 26, -5, 17, 12, bronze1, outline);

    var chestGrad = ctx.createLinearGradient(-32, -152, 32, -82);
    chestGrad.addColorStop(0, '#fbbf24');
    chestGrad.addColorStop(0.5, '#b45309');
    chestGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = chestGrad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -86);
    ctx.lineTo(-34, -148);
    ctx.lineTo(34, -148);
    ctx.lineTo(20, -86);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-21, -92, 42, 16, 4); ctx.fill(); ctx.stroke();

    var vrGp = this.attackVariant || this.attackType || '';
    var afGp = this.attackFrame || 0;
    var activeGp = (this.state === 'attack' && afGp >= 4 && afGp <= 17);
    var lHandXGp = -46, lHandYGp = -162;
    var rHandX = this.state === 'attack' ? 88 : 42;
    var rHandY = this.state === 'attack' ? -136 : -158;
    if (this.state === 'attack') {
        if (vrGp === 'chainLight') {
            var flx = Math.sin(afGp * 1.8) * 14;
            lHandXGp = -42 + flx; lHandYGp = -168 - flx * 0.4;
            rHandX = 72 - flx;    rHandY = -162 + flx * 0.4;
        } else if (vrGp === 'comboHeavy') {
            rHandX = activeGp ? 108 : -24; rHandY = -134;
            lHandXGp = activeGp ? -32 : 34; lHandYGp = -142;
        } else if (vrGp === 'chainLow') {
            lHandXGp = activeGp ? 54 : 10; lHandYGp = activeGp ? -168 : -54;
            rHandX = activeGp ? 78 : 28;   rHandY = activeGp ? -174 : -50;
        } else if (vrGp === 'chainFwd') {
            lHandXGp = -18; lHandYGp = -126;
            rHandX = activeGp ? 68 : 24; rHandY = -122;
        } else if (vrGp === 'heavy2') {
            lHandXGp = activeGp ? 82 : -14; lHandYGp = activeGp ? -86 : -206;
            rHandX = activeGp ? 96 : 12;    rHandY = activeGp ? -82 : -208;
        } else if (vrGp === 'comboFinish') {
            lHandXGp = activeGp ? 72 : -22; lHandYGp = activeGp ? -182 : -186;
            rHandX = activeGp ? 98 : 26;    rHandY = activeGp ? -188 : -190;
        }
    }
    drawRoundedLimb(ctx, -28, -142, lHandXGp, lHandYGp, 15, 13, bronze2, outline);
    drawRoundedLimb(ctx, 28, -142, rHandX, rHandY, 16, 14, bronze1, outline);
    if (this.state === 'attack' && (vrGp === 'chainLow' || vrGp === 'comboFinish')) {
        // 1000kg巨大ダンベル描画！
        ctx.save();
        ctx.translate(rHandX + 6, rHandY - 6);
        ctx.rotate(vrGp === 'comboFinish' ? (activeGp ? 0.35 : -0.25) : -0.15);
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
        ctx.fillRect(-34, -4, 68, 8);
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.roundRect(-44, -22, 16, 44, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(28, -22, 16, 44, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.font = '900 8px monospace'; ctx.textAlign = 'center';
        ctx.fillText('1000kg', 0, -10);
        ctx.restore();
    }

    if (hpRatio <= 0.5) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, -95, 52, 85, 0, 0, Math.PI * 2); ctx.stroke();
    }

    drawGigaPumpHead(ctx, 2, -148, 1.05, this.state === 'hit', this.state === 'attack');
    ctx.restore();
}

// ⑦ 🪐 ヴィーナス（リアルな金星）
function drawVenusPlanetCore(ctx, x, y, radius, animTime, isHit, isAttacking) {
    radius = Math.max(10, Number(radius) || 28);
    animTime = animTime || 0;
    ctx.save();
    ctx.translate(x, y);

    var pulse = Math.sin(animTime * 0.1) * 3.5;
    var coronaGrad = ctx.createRadialGradient(0, 0, radius * 0.75, 0, 0, radius * 1.48 + pulse);
    coronaGrad.addColorStop(0, isHit ? 'rgba(239, 68, 68, 0.75)' : 'rgba(251, 191, 36, 0.68)');
    coronaGrad.addColorStop(0.5, 'rgba(234, 88, 12, 0.35)');
    coronaGrad.addColorStop(1, 'rgba(120, 53, 15, 0)');
    ctx.fillStyle = coronaGrad;
    ctx.beginPath(); ctx.arc(0, 0, radius * 1.48 + pulse, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.clip();
    var sphereGrad = ctx.createRadialGradient(-radius * 0.32, -radius * 0.32, radius * 0.08, 0, 0, radius * 1.08);
    sphereGrad.addColorStop(0, '#fef9c3');
    sphereGrad.addColorStop(0.28, '#fde047');
    sphereGrad.addColorStop(0.58, '#eab308');
    sphereGrad.addColorStop(0.82, '#b45309');
    sphereGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = sphereGrad;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();

    ctx.strokeStyle = isAttacking ? '#ffffff' : '#fde047';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();

    ctx.save();
    ctx.rotate(-0.24 + Math.sin(animTime * 0.03) * 0.06);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.lineWidth = radius * 0.12;
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.55, radius * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.restore();
}

function drawVenus_body(ctx) {
    var t = this.animTime;
    var floatY = Math.sin(t * 0.08) * 6;
    ctx.save();
    ctx.scale(1.88, 1.88);
    var centerX = 0, centerY = -88 + floatY, planetRadius = 48;
    var vrVe = this.attackVariant || this.attackType || '';
    if (this.state === 'crouch') centerY = -66;
    else if (this.state === 'ko') centerY = -44;
    else if (this.state === 'attack') {
        var f = this.attackFrame;
        if (this.attackType === 'light') {
            centerX = Math.sin(Math.min(1, f / 12) * Math.PI) * (vrVe === 'chainLight' ? 58 : 44);
            if (vrVe === 'chainLight') {
                // 金星衛星・超速メテオ連打（周囲を公転する2つの小型衛星！）
                for (var sat = 0; sat < 2; sat++) {
                    var sang = f * 0.65 + sat * Math.PI;
                    drawVenusPlanetCore(ctx, centerX + Math.cos(sang) * 66, centerY + Math.sin(sang) * 32, 13, t * 2, false, true);
                }
            }
        } else if (this.attackType === 'heavy') {
            var prog = Math.min(1, f / 18);
            if (vrVe === 'chainLow') {
                // 90気圧・濃硫酸間欠泉リフト（低く沈み込んで上へ浮上！）
                centerY = (f >= 5 && f <= 16) ? (-112 + floatY) : -60;
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.90)'; ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.ellipse(42 + prog * 28, -28 - prog * 68, 34 + prog * 26, 16, 0, 0, Math.PI * 2); ctx.stroke();
            } else if (vrVe === 'chainFwd') {
                // 温室効果暴走・超重力コロナ突貫（高速前傾突撃＆熱気リング！）
                centerX = Math.sin(Math.min(1, f / 16) * Math.PI) * 72;
                ctx.strokeStyle = 'rgba(251, 146, 60, 0.92)'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(centerX, centerY, planetRadius + 16 + prog * 18, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            } else if (vrVe === 'heavy2' || vrVe === 'comboFinish') {
                // 小惑星落下プレス ／ 金星大気崩壊プラネットノヴァ〆（衛星落下＋極大コロナ膨張！）
                var dropP = Math.min(1, f / 20);
                drawVenusPlanetCore(ctx, -12 + 122 * dropP, -225 + 185 * dropP, vrVe === 'comboFinish' ? 34 : 26, t * 2.5, false, true);
                if (vrVe === 'comboFinish') {
                    planetRadius = 48 + Math.sin(dropP * Math.PI) * 14;
                    ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)'; ctx.lineWidth = 5;
                    ctx.beginPath(); ctx.arc(centerX, centerY, planetRadius + 18 + dropP * 32, 0, Math.PI * 2); ctx.stroke();
                }
            } else {
                ctx.strokeStyle = 'rgba(254, 249, 195, 0.92)';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.ellipse(38 + prog * 55, centerY, (35 + prog * 115) * 0.85, 50, 0, 0, Math.PI * 2); ctx.stroke();
            }
        } else if (this.attackType === 'special' || this.attackType === 'super') {
            var dropProg = Math.min(1, f / 24);
            drawVenusPlanetCore(ctx, -20 + 135 * dropProg, -240 + 204 * dropProg, 36, t * 2, false, true);
        }
    }
    drawVenusPlanetCore(ctx, centerX, centerY, planetRadius, t, this.state === 'hit', this.state === 'attack');
    ctx.restore();
}

// ⑧ 🍜 鉄鍋の源さん
function drawGensanHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#c68252';
    ctx.fillRect(-11, -3, 22, 18);

    var faceGrad = ctx.createRadialGradient(3, -24, 3, 0, -22, 28);
    faceGrad.addColorStop(0, '#f3c39e');
    faceGrad.addColorStop(0.55, '#d4956a');
    faceGrad.addColorStop(1, '#8c5230');
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-20, -45, 40, 48, 11);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(30, 41, 59, 0.38)';
    ctx.beginPath();
    ctx.roundRect(-18, -17, 36, 19, 7);
    ctx.fill();

    [-5, 10].forEach(function(ex) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(ex, -24, 4.2, isHit ? 3.8 : 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(ex + 0.8, -24, 1.9, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-13, -31); ctx.lineTo(-1, -27);
    ctx.moveTo(18, -31); ctx.lineTo(5, -27);
    ctx.stroke();

    ctx.fillStyle = isAttacking || isHit ? '#7f1d1d' : '#f8fafc';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-6, -11, 16, isAttacking ? 8 : 5, 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(-21, -52, 42, 14, 4);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-22, -41, 44, 8, 3);
    ctx.fill(); ctx.stroke();
    for (var tx = -16; tx <= 14; tx += 8) {
        ctx.beginPath(); ctx.moveTo(tx, -41); ctx.lineTo(tx + 4, -33); ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(-23, -37, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawGensan_body(ctx) {
    var t = this.animTime;
    var breath = Math.sin(t * 0.12) * 2;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var vrGe = this.attackVariant || this.attackType || '';
    var afGe = this.attackFrame || 0;
    var activeGe = (this.state === 'attack' && afGe >= 4 && afGe <= 17);
    var hipY = (this.state === 'crouch') ? -68 : -92 + breath * 0.5;
    var torsoLean = (this.state === 'attack') ? 0.28 : 0.08;
    if (this.state === 'attack') {
        if (vrGe === 'chainLow') {
            hipY = activeGe ? -86 : -66;
            torsoLean = activeGe ? -0.22 : 0.34;
        } else if (vrGe === 'chainFwd') {
            hipY = -84;
            torsoLean = 0.44;
        } else if (vrGe === 'heavy2') {
            torsoLean = activeGe ? 0.46 : -0.32;
        } else if (vrGe === 'comboFinish') {
            hipY = activeGe ? -98 : -84;
            torsoLean = activeGe ? 0.40 : -0.24;
        } else if (vrGe === 'chainLight') {
            torsoLean = 0.34;
        }
    }
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.3) * 24 : 0;

    ctx.save();
    ctx.translate(-14, hipY - 58);
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.fillRect(-26, -34, 6, 86);
    ctx.fillRect(-30, -38, 48, 7);
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.4;
    [-24, -8, 8].forEach(function(nx, idx) {
        ctx.fillRect(nx, -31, 14, 24);
        ctx.strokeRect(nx, -31, 14, 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 9px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(['激', '辛', '魂'][idx], nx + 7, -15);
        ctx.fillStyle = '#dc2626';
    });
    ctx.restore();

    drawRoundedLimb(ctx, -10, hipY, -18 + walkSwing, -6, 14, 11, '#1e293b', '#09090b');
    drawRoundedLimb(ctx, 10, hipY, 20 - walkSwing, -6, 14, 11, '#334155', '#09090b');
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-26 + walkSwing, -10, 22, 10);
    ctx.fillRect(12 - walkSwing, -10, 22, 10);

    var lHandX = (this.state === 'attack' && (this.attackType === 'light' || vrGe === 'comboHeavy')) ? (vrGe === 'chainLight' ? 86 + Math.sin(afGe * 1.8) * 14 : 78) : -18;
    var lHandY = (this.state === 'attack' && vrGe === 'chainLight') ? (hipY - 40 + Math.cos(afGe * 1.8) * 14) : (hipY - 38);
    drawRoundedLimb(ctx, -12, hipY - 52, lHandX, lHandY, 12, 10, '#d4956a', '#7c4728');
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(lHandX, lHandY); ctx.lineTo(lHandX + 26, lHandY - 12); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.arc(lHandX + 28, lHandY - 12, 7, 0, Math.PI); ctx.fill();

    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(torsoLean);
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-24, -64, 48, 60, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath(); ctx.roundRect(-20, -14, 42, 34, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-22, -16, 46, 5);

    drawGensanHead(ctx, 2, -68, 0.98, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    var rHandX = (this.state === 'attack') ? 76 : 36;
    var rHandY = (this.state === 'attack') ? hipY - 46 : hipY - 36;
    if (this.state === 'attack') {
        if (vrGe === 'chainLow') {
            rHandX = activeGe ? 88 : 26;
            rHandY = activeGe ? hipY - 76 : hipY + 12;
        } else if (vrGe === 'chainFwd') {
            rHandX = activeGe ? 96 : 34;
            rHandY = hipY - 36;
        } else if (vrGe === 'heavy2') {
            rHandX = activeGe ? 94 : -4;
            rHandY = activeGe ? hipY - 10 : hipY - 88;
        } else if (vrGe === 'comboFinish') {
            rHandX = activeGe ? 98 : 12;
            rHandY = activeGe ? hipY - 56 : hipY - 42;
        }
    }
    drawRoundedLimb(ctx, 12, hipY - 50, rHandX, rHandY, 13, 11, '#eab68e', '#7c4728');

    ctx.save();
    ctx.translate(rHandX + 12, rHandY);
    if (this.state === 'attack') {
        if (vrGe === 'chainLow') ctx.rotate(activeGe ? -0.95 : 0.65);
        else if (vrGe === 'heavy2') ctx.rotate(activeGe ? 1.15 : -0.95);
        else ctx.rotate(Math.sin(this.attackFrame * 0.6) * 0.5);
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-16, -3, 18, 6);
    var wokGrad = ctx.createRadialGradient(16, 0, 4, 16, 0, 28);
    wokGrad.addColorStop(0, this.state === 'attack' ? '#f97316' : '#52525b');
    wokGrad.addColorStop(0.6, '#18181b');
    wokGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = wokGrad;
    ctx.strokeStyle = this.state === 'attack' ? '#fde047' : '#71717a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, 0, 24, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (this.state === 'attack') {
        var fLen = (this.attackType === 'special' || this.attackType === 'super' || vrGe === 'comboFinish') ? 148 : ((vrGe === 'comboHeavy' || vrGe === 'chainLow' || vrGe === 'chainFwd') ? 96 : 68);
        var fGrad = ctx.createLinearGradient(16, 0, 16 + fLen, -35);
        fGrad.addColorStop(0, '#fef08a');
        fGrad.addColorStop(0.5, '#f97316');
        fGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(16, -18);
        ctx.quadraticCurveTo(16 + fLen * 0.6, -55 - Math.sin(t) * 15, 16 + fLen, -10);
        ctx.quadraticCurveTo(16 + fLen * 0.5, 28, 16, 18);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
    ctx.restore();
}

// ⑨ 🦴 Dr.スカル
function drawDrSkullHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    [-2, 4, 10].forEach(function(vy) {
        ctx.beginPath(); ctx.roundRect(-6, vy, 12, 5, 2); ctx.fill(); ctx.stroke();
    });

    var skullGrad = ctx.createRadialGradient(2, -28, 3, 0, -24, 26);
    skullGrad.addColorStop(0, '#ffffff');
    skullGrad.addColorStop(0.65, '#e2e8f0');
    skullGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = skullGrad;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -26, 20, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(15, -10);
    ctx.lineTo(-13, -10);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    var _sfs = _curFaceState();
    var _slack = (_sfs === 'heavyHit' || _sfs === 'down' || _sfs === 'ko');
    var jawDrop = _slack ? 12 : ((isAttacking || isHit) ? 7 : 1);
    var jawDX = _slack ? 3.5 : 0;
    var jawRot = _slack ? (_sfs === 'heavyHit' ? 0.16 : 0.1) : 0;
    ctx.save();
    ctx.translate(jawDX, jawDrop - 1);
    ctx.rotate(jawRot);
    ctx.translate(0, -(jawDrop - 1));
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(-12, -10 + jawDrop, 25, 10, 4);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    for (var tx = -9; tx <= 9; tx += 4.5) {
        ctx.fillRect(tx, -9 + jawDrop, 3.5, 4);
    }
    ctx.restore();
    ctx.fillStyle = '#f8fafc';
    for (var tx2 = -9; tx2 <= 9; tx2 += 4.5) {
        ctx.fillRect(tx2, -12, 3.5, 4);
    }

    [-6, 8].forEach(function(ex) {
        var lit = (_sfs === 'attack' || _sfs === 'special');
        if (lit) {
            ctx.fillStyle = 'rgba(239,68,68,0.38)';
            ctx.beginPath(); ctx.arc(ex + 0.8, -23, 8.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(ex, -23, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = (_sfs === 'ko') ? '#475569' : ((isHit || lit) ? '#ef4444' : '#22d3ee');
        ctx.beginPath(); ctx.arc(ex + 0.8, -23, (_sfs === 'ko') ? 1.1 : (lit ? 4.4 : (isAttacking ? 3.2 : 2.2)), 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.moveTo(1, -20); ctx.lineTo(-2.5, -14); ctx.lineTo(4.5, -14);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-20, -37, 40, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(10, -38, 8, 9, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawDrSkull_body(ctx) {
    var t = this.animTime;
    ctx.save();

    if (this.state === 'crouch' || this.state === 'ko') {
        var jitter = (this.state === 'crouch') ? Math.sin(t * 0.5) * 2 : 0;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, -10, 44, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        [[-28, -14, -6, -6], [8, -18, 32, -8], [-18, -22, 14, -12]].forEach(function(b) {
            ctx.beginPath(); ctx.moveTo(b[0], b[1] + jitter); ctx.lineTo(b[2], b[3]); ctx.stroke();
        });
        drawDrSkullHead(ctx, 12, -8 + jitter, 0.95, false, false);
        ctx.restore();
        return;
    }

    var hipY = -94 + Math.sin(t * 0.14) * 2;
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.32) * 24 : 0;

    drawRoundedLimb(ctx, -9, hipY, -16 + walkSwing, -6, 6, 4.5, '#e2e8f0', '#475569');
    drawRoundedLimb(ctx, 9, hipY, 18 - walkSwing, -6, 6, 4.5, '#f8fafc', '#475569');

    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, hipY - 58);
    ctx.lineTo(18, hipY - 58);
    ctx.lineTo(28, hipY + 26);
    ctx.lineTo(-28, hipY + 26);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, hipY - 62); ctx.stroke();
    ctx.lineWidth = 3.5;
    for (var ry = hipY - 52; ry <= hipY - 18; ry += 9) {
        ctx.beginPath();
        ctx.ellipse(2, ry, 17, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
    }

    var vrSk = this.attackVariant || this.attackType || '';
    var afSk = this.attackFrame || 0;
    var activeSk = (this.state === 'attack' && afSk >= 4 && afSk <= 17);
    var headOffsetX = 2;
    var headOffsetY = hipY - 64;
    if (this.state === 'attack') {
        if (this.attackType === 'light' || vrSk === 'chainFwd') {
            var hReach = (vrSk === 'chainFwd') ? 132 : (vrSk === 'chainLight' ? 98 : 115);
            headOffsetX = 42 + Math.sin(Math.min(1, afSk / 10) * Math.PI) * hReach;
            headOffsetY = (vrSk === 'chainFwd') ? (hipY - 38) : (hipY - 48);
        } else if (vrSk === 'chainLow') {
            headOffsetX = 12; headOffsetY = hipY - 42;
        }
    }
    drawDrSkullHead(ctx, headOffsetX, headOffsetY, vrSk === 'chainFwd' ? 1.18 : 1.0, this.state === 'hit', this.state === 'attack');

    var rHandX = (this.state === 'attack') ? 74 : 32;
    var rHandY = hipY - 42;
    if (this.state === 'attack') {
        if (vrSk === 'chainLow') {
            rHandX = activeSk ? 82 : 24;
            rHandY = activeSk ? hipY - 72 : hipY + 14;
        } else if (vrSk === 'heavy2') {
            rHandX = activeSk ? 88 : 6;
            rHandY = activeSk ? hipY - 12 : hipY - 88;
        } else if (vrSk === 'chainLight') {
            rHandX = 78 + Math.sin(afSk * 2.0) * 18;
            rHandY = hipY - 42 + Math.cos(afSk * 2.0) * 14;
        }
    }
    drawRoundedLimb(ctx, 12, hipY - 54, rHandX, rHandY, 6, 4.5, '#f8fafc', '#475569');

    if (this.state === 'attack' && this.attackType !== 'light') {
        var f = this.attackFrame;
        if (vrSk === 'comboFinish' || this.attackType === 'special' || this.attackType === 'super') {
            var ribCnt = (vrSk === 'comboFinish' || this.attackType === 'super') ? 4 : 3;
            for (var b = 0; b < ribCnt; b++) {
                var bx = 48 + f * 9 + b * 26;
                var by = hipY - 48 + Math.sin(f * 0.7 + b * 1.4) * 32;
                ctx.save();
                ctx.translate(bx, by);
                ctx.rotate(f * 0.8 + b);
                ctx.strokeStyle = (b % 2 === 0) ? '#22d3ee' : '#fef08a';
                ctx.lineWidth = 5.5;
                ctx.beginPath(); ctx.arc(0, 0, 20, -Math.PI * 0.65, Math.PI * 0.65); ctx.stroke();
                ctx.restore();
            }
        } else if (this.attackType === 'heavy') {
            var tipX = rHandX + (vrSk === 'comboHeavy' ? 84 : (vrSk === 'chainLow' ? 68 : (vrSk === 'heavy2' ? 76 : 68)));
            var tipY = (vrSk === 'chainLow') ? (activeSk ? rHandY - 58 : rHandY + 34)
                : ((vrSk === 'heavy2') ? (activeSk ? rHandY + 52 : rHandY - 62) : (rHandY - 18));
            drawRoundedLimb(ctx, rHandX, rHandY, tipX, tipY, 8, 12.5, '#fef9c3', '#475569');
        }
    }

    ctx.restore();
}

// ⑩ 🛏️ 零号室（呪いの救急ストレッチャー）
function drawStretcherHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-18, 10); ctx.lineTo(-18, -52); ctx.lineTo(-6, -52);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-12, -48, 12, 18, 3); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-24, -18, 48, 26, 5); ctx.stroke();

    var sirenOn = (frameCounter % 10 < 5) || isAttacking;
    ctx.fillStyle = sirenOn ? '#ef4444' : '#7f1d1d';
    ctx.beginPath(); ctx.arc(-20, -24, 6, Math.PI, 0); ctx.fill();

    var headGrad = ctx.createRadialGradient(2, -24, 2, 0, -24, 20);
    headGrad.addColorStop(0, '#f8fafc');
    headGrad.addColorStop(0.7, '#cbd5e1');
    headGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(2, -24, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    for (var by = -36; by <= -12; by += 6) {
        ctx.beginPath(); ctx.moveTo(-13, by); ctx.lineTo(17, by + 3); ctx.stroke();
    }

    ctx.fillStyle = '#09090b';
    ctx.fillRect(-4, -27, 16, 6);
    ctx.fillStyle = isHit ? '#fde047' : '#ef4444';
    ctx.beginPath(); ctx.arc(6, -24, isAttacking ? 3.5 : 2.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(185, 28, 28, 0.78)';
    ctx.beginPath(); ctx.arc(-6, -15, 5, 0, Math.PI * 2); ctx.fill();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawStretcher_body(ctx) {
    var t = this.animTime;
    var vibe = Math.sin(t * 0.45) * 1.5;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 85); }

    var vrSt = this.attackVariant || this.attackType || '';
    var afSt = this.attackFrame || 0;
    var activeSt = (this.state === 'attack' && afSt >= 4 && afSt <= 17);
    var bedY = (this.state === 'crouch') ? -42 : -64 + vibe;
    if (this.state === 'attack') {
        if (vrSt === 'chainLow') bedY = activeSt ? -102 : -44;
        else if (vrSt === 'chainFwd') bedY = -58;
        else if (vrSt === 'heavy2') bedY = activeSt ? -54 : -92;
        else if (vrSt === 'comboFinish') bedY = activeSt ? -72 : -58;
    }
    var wheelRot = this.x * 0.15 + ((this.state === 'attack' && (vrSt === 'chainFwd' || vrSt === 'comboFinish')) ? afSt * 0.55 : 0);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-42, -10); ctx.lineTo(38, bedY);
    ctx.moveTo(42, -10);  ctx.lineTo(-38, bedY);
    ctx.moveTo(-48, -10); ctx.lineTo(48, -10);
    ctx.stroke();

    [-42, -14, 14, 42].forEach(function(wx) {
        ctx.save();
        ctx.translate(wx, -7);
        ctx.rotate(wheelRot);
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
    });

    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-56, bedY - 14, 112, 16, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-54, bedY - 4, 108, 5);

    var arch = (this.state === 'attack') ? -14 : Math.sin(t * 0.18) * 5;
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-36, bedY - 14);
    ctx.quadraticCurveTo(0, bedY - 38 + arch, 34, bedY - 14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#18181b';
    [-18, 4, 22].forEach(function(bx) {
        ctx.fillRect(bx, bedY - 26, 6, 16);
    });

    drawStretcherHead(ctx, 32, bedY - 14 + arch * 0.4, 0.96, this.state === 'hit', this.state === 'attack');

    var railLift = 0;
    if (this.state === 'attack' && this.attackType === 'heavy') {
        if (vrSt === 'heavy2') railLift = activeSt ? 6 : -44;
        else if (vrSt === 'chainLow') railLift = activeSt ? -36 : 0;
        else railLift = -28;
    }
    ctx.strokeStyle = (vrSt === 'comboFinish' || vrSt === 'chainFwd') ? ((afSt % 4 < 2) ? '#ef4444' : '#38bdf8') : '#e2e8f0';
    ctx.lineWidth = (vrSt === 'heavy2' || vrSt === 'comboFinish') ? 4.5 : 3.5;
    ctx.beginPath();
    ctx.roundRect(-38, bedY - 28 + railLift, 76, 16, 4);
    ctx.stroke();

    if (this.state === 'attack') {
        var f = this.attackFrame;
        var beltReach = 55 + Math.min(1, f / 11) * ((vrSt === 'comboFinish' || vrSt === 'chainLight') ? 195 : 165);
        var beltRows = (vrSt === 'comboFinish' || vrSt === 'chainLight') ? [-20, -4, 12] : [-12, 4];
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = (vrSt === 'comboFinish') ? 7.5 : 6;
        beltRows.forEach(function(by, idx) {
            var tipY = (vrSt === 'chainLow')
                ? (bedY - 18 - Math.min(1, f / 10) * 96 + idx * 14)
                : (bedY - 18 + by + Math.sin(f * 0.95 + idx * 1.4) * 18);
            ctx.beginPath();
            ctx.moveTo(48, bedY - 18);
            ctx.quadraticCurveTo(48 + beltReach * 0.5, tipY - 18, 48 + beltReach, tipY);
            ctx.stroke();
            ctx.fillStyle = (vrSt === 'comboFinish' && idx === 1) ? '#ef4444' : '#fbbf24';
            ctx.fillRect(48 + beltReach - 4, tipY - 5, 10, 10);
        });
    }

    ctx.restore();
}

// ⑪ 🚦 トラフィック（3色信号機怪人）
function drawTrafficHead(ctx, x, y, scale, isHit, isAttacking, modeColor) {
    scale = scale || 1;
    modeColor = modeColor || 'green';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, -64); ctx.stroke();
    ctx.fillStyle = (modeColor === 'red' || isAttacking) ? '#ef4444' : '#38bdf8';
    ctx.beginPath(); ctx.arc(0, -65, 4, 0, Math.PI * 2); ctx.fill();

    var boxGrad = ctx.createLinearGradient(-22, -50, 22, 4);
    boxGrad.addColorStop(0, '#334155');
    boxGrad.addColorStop(0.5, '#1e293b');
    boxGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = boxGrad;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-20, -50, 40, 54, 7);
    ctx.fill(); ctx.stroke();

    var lights = [
        { id: 'red',    y: -39, onCol: '#ef4444', offCol: '#450a0a', glow: '#fca5a5' },
        { id: 'yellow', y: -23, onCol: '#facc15', offCol: '#422006', glow: '#fef08a' },
        { id: 'green',  y: -7,  onCol: '#10b981', offCol: '#064e3b', glow: '#6ee7b7' }
    ];
    lights.forEach(function(lt) {
        var tfs = _curFaceState(), tt = _curAnimT();
        var isActive = (modeColor === lt.id) || (isHit && lt.id === 'red');
        if (tfs === 'attack' || tfs === 'special') isActive = ((Math.floor(tt / 2) % 3) === (lt.id === 'red' ? 0 : lt.id === 'yellow' ? 1 : 2));
        else if (tfs === 'hit' || tfs === 'heavyHit') isActive = (lt.id === 'red' && (Math.floor(tt / 2) % 2 === 0)) || (lt.id === 'yellow' && Math.floor(tt) % 5 === 0);
        else if (tfs === 'ko' || tfs === 'down') isActive = false;
        ctx.save();
        if (isActive) {
            ctx.shadowColor = lt.onCol;
            ctx.shadowBlur = 14;
        }
        ctx.fillStyle = isActive ? lt.onCol : lt.offCol;
        ctx.beginPath(); ctx.arc(2, lt.y, 6.8, 0, Math.PI * 2); ctx.fill();
        if (isActive) {
            ctx.fillStyle = lt.glow;
            ctx.beginPath(); ctx.arc(3.5, lt.y - 1.5, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(2, lt.y, 7.5, Math.PI * 1.1, Math.PI * 1.95);
        ctx.stroke();
    });

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawTraffic_body(ctx) {
    var t = this.animTime;
    var curMode = this.trafficColor || 'green';
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var vrTr = this.attackVariant || this.attackType || '';
    var afTr = this.attackFrame || 0;
    var activeTr = (this.state === 'attack' && afTr >= 4 && afTr <= 17);
    if (this.state === 'attack' && vrTr === 'comboFinish') curMode = 'red';
    else if (this.state === 'attack' && vrTr === 'chainFwd') curMode = 'green';
    var hipY = (this.state === 'crouch') ? -70 : -96 + Math.sin(t * 0.1) * 2;
    if (this.state === 'attack') {
        if (vrTr === 'chainLow') hipY = activeTr ? -88 : -68;
        else if (vrTr === 'chainFwd') hipY = -84;
    }
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.28) * 22 : 0;

    drawRoundedLimb(ctx, -11, hipY, -18 + walkSwing, -6, 13, 10, '#334155', '#0f172a');
    drawRoundedLimb(ctx, 11, hipY, 20 - walkSwing, -6, 13, 10, '#475569', '#0f172a');

    var shieldAtk = (this.state === 'attack' && (vrTr === 'comboHeavy' || vrTr === 'chainFwd'));
    var lHandXTr = shieldAtk ? (activeTr ? 68 : 24) : -32;
    var lHandYTr = hipY - 34;
    drawRoundedLimb(ctx, -16, hipY - 54, lHandXTr, lHandYTr, 12, 10, '#475569', '#0f172a');
    var gdX = shieldAtk ? (lHandXTr - 2) : -42;
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = (vrTr === 'chainFwd') ? '#10b981' : '#475569';
    ctx.lineWidth = shieldAtk ? 2.8 : 2;
    ctx.beginPath(); ctx.roundRect(gdX, hipY - 62, 18, 58, 4); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-25, hipY - 66, 50, 64, 9); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(-22, hipY - 22, 44, 12);
    ctx.fillStyle = '#09090b';
    for (var sx = -18; sx <= 16; sx += 10) {
        ctx.beginPath();
        ctx.moveTo(sx, hipY - 22); ctx.lineTo(sx + 5, hipY - 22);
        ctx.lineTo(sx + 1, hipY - 10); ctx.lineTo(sx - 4, hipY - 10);
        ctx.closePath(); ctx.fill();
    }

    drawTrafficHead(ctx, 0, hipY - 68, 1.05, this.state === 'hit', this.state === 'attack', curMode);

    var rHandX = (this.state === 'attack') ? 82 : 34;
    var rHandY = hipY - 44;
    var spearAng = (this.state === 'attack') ? 1.35 : 0.15;
    if (this.state === 'attack') {
        if (vrTr === 'chainLight') {
            rHandX = 88 + Math.sin(afTr * 2.2) * 18;
            rHandY = hipY - 46 + Math.cos(afTr * 2.2) * 10;
            spearAng = 1.52;
        } else if (vrTr === 'chainLow') {
            rHandX = activeTr ? 82 : 28;
            rHandY = activeTr ? hipY - 68 : hipY + 14;
            spearAng = activeTr ? 0.55 : 2.15;
        } else if (vrTr === 'heavy2') {
            rHandX = activeTr ? 88 : 12;
            rHandY = activeTr ? hipY - 12 : hipY - 86;
            spearAng = activeTr ? 2.05 : -0.55;
        } else if (vrTr === 'comboFinish') {
            rHandX = 48; rHandY = hipY - 76;
            spearAng = 0.08;
        }
    }
    drawRoundedLimb(ctx, 16, hipY - 54, rHandX, rHandY, 12, 10, '#64748b', '#0f172a');

    ctx.save();
    ctx.translate(rHandX, rHandY);
    ctx.rotate(spearAng);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, -68); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-20, -82); ctx.lineTo(20, -82); ctx.lineTo(0, -48);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('止まれ', 0, -70);
    ctx.restore();

    if (this.state === 'attack' && (this.attackType === 'special' || this.attackType === 'super' || vrTr === 'comboFinish')) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = (vrTr === 'comboFinish' || this.attackType === 'super') ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(105, -240);
        ctx.lineTo(84, -150);
        ctx.lineTo(122, -92);
        ctx.lineTo(96, 0);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.stroke();
    }

    ctx.restore();
}

// ⑫ 🕳️ アビス（事象の地平線・ブラックホール天体）
function drawAbyssCore(ctx, x, y, radius, animTime, isHit, isAttacking) {
    radius = Math.max(10, Number(radius) || 28);
    animTime = animTime || 0;
    ctx.save();
    ctx.translate(x, y);

    var pulse = Math.sin(animTime * 0.12) * 4;

    var lensGrad = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius * 1.65 + pulse);
    lensGrad.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
    lensGrad.addColorStop(0.5, isHit ? 'rgba(239, 68, 68, 0.75)' : 'rgba(192, 38, 211, 0.65)');
    lensGrad.addColorStop(0.78, 'rgba(56, 189, 248, 0.42)');
    lensGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = lensGrad;
    ctx.beginPath(); ctx.arc(0, 0, radius * 1.65 + pulse, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.rotate(0.32 + Math.sin(animTime * 0.04) * 0.08);
    var jetGrad = ctx.createLinearGradient(0, -radius * 1.9, 0, radius * 1.9);
    jetGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    jetGrad.addColorStop(0.5, 'rgba(232, 121, 249, 0.65)');
    jetGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = jetGrad;
    ctx.fillRect(-radius * 0.16, -radius * 1.9, radius * 0.32, radius * 3.8);

    ctx.strokeStyle = isAttacking ? '#fef08a' : '#e879f9';
    ctx.lineWidth = radius * 0.22;
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.72, radius * 0.42, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = radius * 0.07;
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.55, radius * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = isAttacking ? '#38bdf8' : '#fde047';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.90, 0, Math.PI * 2); ctx.stroke();

    ctx.restore();
}

function drawAbyss_body(ctx) {
    var t = this.animTime;
    var floatY = Math.sin(t * 0.09) * 7;
    ctx.save();
    ctx.scale(1.92, 1.92);
    var centerX = 0, centerY = -90 + floatY, coreRadius = 46;
    var vrAb = this.attackVariant || this.attackType || '';
    if (this.state === 'crouch') centerY = -66;
    else if (this.state === 'ko') centerY = -44;
    else if (this.state === 'attack') {
        var f = this.attackFrame;
        if (this.attackType === 'light') {
            centerX = Math.sin(Math.min(1, f / 11) * Math.PI) * (vrAb === 'chainLight' ? 60 : 46);
            if (vrAb === 'chainLight') {
                // 降着円盤・超速ダークマター連打（高速回転する紫黒リング！）
                ctx.strokeStyle = 'rgba(232, 121, 249, 0.92)'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.ellipse(centerX + 26, centerY, 64, 18, Math.sin(f * 0.7) * 0.45, 0, Math.PI * 2); ctx.stroke();
            }
        } else if (this.attackType === 'heavy') {
            var prog = Math.min(1, f / 17);
            if (vrAb === 'chainLow') {
                // 重力井戸・反重力すくい上げリフト
                centerY = (f >= 5 && f <= 16) ? (-116 + floatY) : -60;
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.90)'; ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.ellipse(46 + prog * 28, -26 - prog * 74, 38 + prog * 24, 14, 0, 0, Math.PI * 2); ctx.stroke();
            } else if (vrAb === 'chainFwd') {
                // ダークホライズン・光速吸引突貫
                centerX = Math.sin(Math.min(1, f / 16) * Math.PI) * 76;
                ctx.strokeStyle = 'rgba(192, 38, 211, 0.92)'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(centerX, centerY, coreRadius + 16 + prog * 22, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
            } else if (vrAb === 'heavy2' || vrAb === 'comboFinish') {
                // 空間崩壊プレス ／ 特異点ゼログラビティ大崩壊〆
                var sPullR = Math.max(10, 126 - f * 5.2);
                coreRadius = 46 + (vrAb === 'comboFinish' ? Math.sin(prog * Math.PI) * 14 : 6);
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)'; ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.arc(64, centerY, sPullR, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = 'rgba(232, 121, 249, 0.95)'; ctx.lineWidth = 5.5;
                ctx.beginPath(); ctx.arc(64, centerY, 26 + prog * 72, 0, Math.PI * 2); ctx.stroke();
            } else {
                ctx.strokeStyle = 'rgba(232, 121, 249, 0.9)';
                ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.arc(52 + prog * 58, centerY, 24 + prog * 68, 0, Math.PI * 2); ctx.stroke();
            }
        } else if (this.attackType === 'special' || this.attackType === 'super') {
            var pullR = Math.max(12, 145 - f * 4.5);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(68, centerY, pullR, 0, Math.PI * 2); ctx.stroke();
        }
    }
    drawAbyssCore(ctx, centerX, centerY, coreRadius, t, this.state === 'hit', this.state === 'attack');
    ctx.restore();
};// ⑬ 🗑️ ダスト・クラーケン（医療廃棄ドラム缶に潜むバイオ実験タコ怪獣・吸盤触手・イカスミ煙幕）
function drawKrakenHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 浮き上がる金属ダスト缶のフタ
    ctx.save();
    ctx.translate(0, isAttacking ? -46 : -38);
    ctx.rotate(isAttacking ? -0.28 : -0.08);
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-28, -6, 56, 9, 3); ctx.fill(); ctx.stroke();
    ctx.strokeRect(-8, -12, 16, 6);
    ctx.restore();

    // 缶の暗がりから覗くクラーケンの紅紫色の頭部と巨大単眼
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-22, -34, 44, 24);

    var octoGrad = ctx.createRadialGradient(2, -22, 2, 0, -22, 20);
    octoGrad.addColorStop(0, '#ec4899');
    octoGrad.addColorStop(0.6, '#9d174d');
    octoGrad.addColorStop(1, '#4c0519');
    ctx.fillStyle = octoGrad;
    ctx.beginPath(); ctx.arc(0, -18, 19, Math.PI, 0); ctx.fill();

    // ギョロッと光る巨大な黄色いタコ眼（横長スリット瞳孔）
    ctx.fillStyle = isHit ? '#ef4444' : '#fde047';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(4, -22, isAttacking ? 8.5 : 7.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.ellipse(5, -22, 4.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(2.5, -24.5, 1.8, 0, Math.PI * 2); ctx.fill();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawKraken_body(ctx) {
    var t = this.animTime;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 85); }

    var vrKr = this.attackVariant || this.attackType || '';
    var afKr = this.attackFrame || 0;
    var isCanRoll = (this.state === 'attack' && vrKr === 'chainFwd');
    var isCanPress = (this.state === 'attack' && vrKr === 'heavy2');
    if (isCanRoll) {
        ctx.translate(0, -38);
        ctx.rotate(afKr * 0.48);
        ctx.translate(0, 38);
    } else if (isCanPress) {
        var pressLift = (afKr >= 5 && afKr <= 16) ? -Math.sin(((afKr - 4) / 13) * Math.PI) * 58 : -10;
        ctx.translate(0, pressLift);
    }
    var isHiding = (this.state === 'crouch' || isCanRoll);

    // 背面のうねる吸盤付きタコ触手群（しゃがみ引きこもり時は缶の中に収納）
    if (!isHiding) {
        for (var i = 0; i < 4; i++) {
            var wave = Math.sin(t * 0.16 + i * 1.4);
            var tx = -28 + i * 18 + wave * 18;
            var ty = -115 - (i % 2) * 20 + Math.cos(t * 0.15 + i) * 12;
            ctx.strokeStyle = (i % 2 === 0) ? '#be185d' : '#7e22ce';
            ctx.lineWidth = 10 - i;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, -72);
            ctx.quadraticCurveTo(tx * 0.5, -95, tx, ty);
            ctx.stroke();

            ctx.fillStyle = '#fbcfe8';
            ctx.beginPath();
            ctx.arc(tx * 0.6, -88, 3, 0, Math.PI * 2);
            ctx.arc(tx * 0.85, (ty - 88) * 0.5 + -88, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    if (!isHiding) {
        drawKrakenHead(ctx, 0, -68 + Math.sin(t * 0.12) * 3, 1.05, this.state === 'hit', this.state === 'attack');
    }

    // 重厚な金属製バイオハザード・ダストドラム缶ボディ
    var canGrad = ctx.createLinearGradient(-30, -72, 30, 0);
    canGrad.addColorStop(0, '#94a3b8');
    canGrad.addColorStop(0.45, '#475569');
    canGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = canGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-28, -74, 56, 70, 6);
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    [-56, -38, -20].forEach(function(ry) {
        ctx.beginPath(); ctx.moveTo(-28, ry); ctx.lineTo(28, ry); ctx.stroke();
    });
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -52); ctx.lineTo(13, -30); ctx.lineTo(-13, -30);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☣', 0, -33);

    if (isHiding) {
        ctx.fillStyle = '#64748b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-30, -82, 60, 10, 3); ctx.fill(); ctx.stroke();
    }

    var walkWave = (this.state === 'walk') ? Math.sin(t * 0.35) * 16 : 0;
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -6); ctx.lineTo(-26 + walkWave, -2);
    ctx.moveTo(16, -6);  ctx.lineTo(26 - walkWave, -2);
    ctx.stroke();

    if (this.state === 'attack') {
        var f = this.attackFrame;
        var reach = 55 + Math.sin(Math.min(1, f / 12) * Math.PI) * ((vrKr === 'comboFinish' || vrKr === 'chainLight') ? 195 : 165);
        var tentCount = (vrKr === 'comboFinish') ? 6 : (vrKr === 'chainLight' ? 4 : 3);
        if (!isCanRoll) {
            for (var k = 0; k < tentCount; k++) {
                var sy = -68 + (k % 4) * 15;
                var ey = (vrKr === 'chainLow')
                    ? (-12 - Math.min(1, f / 10) * 124 + k * 14)
                    : (sy + Math.sin(f * 0.95 + k * 1.2) * 26);
                ctx.strokeStyle = (k % 2 === 1) ? '#db2777' : '#9333ea';
                ctx.lineWidth = Math.max(5, 11 - (k % 3) * 2);
                ctx.beginPath();
                ctx.moveTo(22, sy);
                ctx.quadraticCurveTo(22 + reach * 0.5, vrKr === 'chainLow' ? -18 : (sy - 24), 22 + reach, ey);
                ctx.stroke();
            }
        }
        if (this.attackType === 'special' || this.attackType === 'super' || vrKr === 'comboHeavy' || vrKr === 'comboFinish') {
            var inkN = (vrKr === 'comboFinish' || this.attackType === 'super') ? 8 : 5;
            ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
            for (var m = 0; m < inkN; m++) {
                var ix = 40 + f * 9 + m * 20;
                var iy = -64 + Math.sin(f + m * 1.3) * 28;
                ctx.beginPath(); ctx.arc(ix, iy, 12 + (m % 3) * 5, 0, Math.PI * 2); ctx.fill();
            }
        }
    }

    ctx.restore();
}

// ⑭ 🧖‍♂️ 炎の熱波師・トトノイ親方（サウナハット・赤銅色筋肉・サウナストーン鉢・熱波タオル＆水風呂桶）
function drawTotonoiHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#b45309';
    ctx.fillRect(-11, -3, 22, 18);

    var faceGrad = ctx.createRadialGradient(3, -22, 3, 0, -22, 26);
    faceGrad.addColorStop(0, '#fb923c');
    faceGrad.addColorStop(0.6, '#c2410c');
    faceGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-19, -44, 38, 46, 11); ctx.fill(); ctx.stroke();

    [-5, 10].forEach(function(ex) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(ex, -23, 4.2, isHit ? 3.8 : 2.3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(ex + 0.8, -23, 1.9, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(-7, -11, 18, isAttacking ? 8 : 5, 2); ctx.fill();

    var hatGrad = ctx.createLinearGradient(-22, -68, 22, -32);
    hatGrad.addColorStop(0, '#fde047');
    hatGrad.addColorStop(0.6, '#f97316');
    hatGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-24, -32);
    ctx.quadraticCurveTo(-22, -64, 0, -66);
    ctx.quadraticCurveTo(22, -64, 24, -32);
    ctx.quadraticCurveTo(0, -37, -24, -32);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -68, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('熱波', 0, -43);

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawTotonoi_body(ctx) {
    var t = this.animTime;
    var breath = Math.sin(t * 0.14) * 2.2;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var vrTo = this.attackVariant || this.attackType || '';
    var afTo = this.attackFrame || 0;
    var activeTo = (this.state === 'attack' && afTo >= 4 && afTo <= 17);
    var hipY = (this.state === 'crouch') ? -68 : -94 + breath * 0.5;
    if (this.state === 'attack') {
        if (vrTo === 'chainLow') hipY = activeTo ? -96 : -66;
        else if (vrTo === 'chainFwd') hipY = -86;
        else if (vrTo === 'heavy2' || vrTo === 'comboFinish') hipY = activeTo ? -102 : -84;
    }
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.3) * 24 : 0;

    ctx.fillStyle = '#27272a';
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-48, -24, 28, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444';
    [-42, -34, -27].forEach(function(sx) {
        ctx.beginPath(); ctx.arc(sx, -26, 4.5, 0, Math.PI * 2); ctx.fill();
    });

    var skin1 = '#ea580c', skin2 = '#9a3412', outline = '#431407';
    drawRoundedLimb(ctx, -10, hipY, -18 + walkSwing, -4, 14, 10, skin2, outline);
    drawRoundedLimb(ctx, 10, hipY, 20 - walkSwing, -4, 14, 10, skin1, outline);

    drawRoundedLimb(ctx, -14, hipY - 52, -28, hipY - 32, 12, 10, skin2, outline);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-40, hipY - 36, 20, 18, 3); ctx.fill(); ctx.stroke();

    ctx.save();
    ctx.translate(0, hipY);
    var chestGrad = ctx.createLinearGradient(-24, -66, 24, 0);
    chestGrad.addColorStop(0, '#fb923c');
    chestGrad.addColorStop(0.55, '#c2410c');
    chestGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = chestGrad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-24, -64, 48, 56, 11); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath(); ctx.roundRect(-25, -14, 50, 26, 4); ctx.fill(); ctx.stroke();

    drawTotonoiHead(ctx, 2, -68, 1.0, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    var rHandX = (this.state === 'attack') ? 76 : 36;
    var rHandY = hipY - 48;
    if (this.state === 'attack') {
        if (vrTo === 'chainLow') {
            rHandX = activeTo ? 84 : 26;
            rHandY = activeTo ? hipY - 76 : hipY + 14;
        } else if (vrTo === 'chainFwd') {
            rHandX = activeTo ? 96 : 32;
            rHandY = hipY - 42;
        } else if (vrTo === 'heavy2') {
            rHandX = activeTo ? 90 : 12;
            rHandY = activeTo ? hipY - 18 : hipY - 86;
        } else if (vrTo === 'comboFinish') {
            rHandX = activeTo ? 94 : 18;
            rHandY = hipY - 46;
        } else if (vrTo === 'chainLight') {
            rHandX = 82 + Math.sin(afTo * 1.8) * 16;
            rHandY = hipY - 48 + Math.cos(afTo * 1.8) * 12;
        }
    }
    drawRoundedLimb(ctx, 14, hipY - 52, rHandX, rHandY, 13, 10, skin1, outline);

    if (this.state === 'attack') {
        var f = this.attackFrame;
        if (this.attackType === 'special' || vrTo === 'comboFinish') {
            var wLen = (vrTo === 'comboFinish') ? 195 : 165;
            var waterGrad = ctx.createLinearGradient(rHandX, rHandY, rHandX + wLen, rHandY + 20);
            waterGrad.addColorStop(0, '#ffffff');
            waterGrad.addColorStop(0.4, '#38bdf8');
            waterGrad.addColorStop(1, 'rgba(2, 132, 199, 0.12)');
            ctx.fillStyle = waterGrad;
            ctx.beginPath();
            ctx.moveTo(rHandX, rHandY - 14);
            ctx.lineTo(rHandX + wLen, rHandY - 54);
            ctx.lineTo(rHandX + wLen, rHandY + 42);
            ctx.lineTo(rHandX, rHandY + 14);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.save();
            ctx.translate(rHandX + 24, rHandY);
            ctx.rotate(f * (vrTo === 'chainFwd' || vrTo === 'heavy2' ? 1.25 : 0.85));
            var rxT = (vrTo === 'chainFwd' || vrTo === 'heavy2') ? 72 : 56;
            var ryT = (vrTo === 'chainFwd' || vrTo === 'heavy2') ? 34 : 26;
            ctx.strokeStyle = (vrTo === 'heavy2') ? '#ef4444' : '#f97316';
            ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
            ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.ellipse(0, 0, rxT, ryT, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }
    } else {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#cbd5e1';
        ctx.beginPath(); ctx.roundRect(rHandX - 4, rHandY - 6, 28, 12, 4); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
}

// ⑮ 🩻 Dr.レントゲン（緑発光ゴーグル・鉛防護エプロン・胸部X線フィルム盾・肩載せ高電圧X線管砲）
function drawRoentgenHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, -3, 20, 16);

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-19, -46, 38, 46, 12); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#64748b';
    ctx.beginPath(); ctx.roundRect(-15, -18, 32, 16, 4); ctx.fill(); ctx.stroke();

    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = isAttacking ? 16 : 8;
    ctx.fillStyle = isHit ? '#ef4444' : '#06b6d4';
    ctx.strokeStyle = '#ecfeff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-14, -33, 13, 10, 3);
    ctx.roundRect(3, -33, 13, 10, 3);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawRoentgen_body(ctx) {
    var t = this.animTime;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var vrRo = this.attackVariant || this.attackType || '';
    var afRo = this.attackFrame || 0;
    var activeRo = (this.state === 'attack' && afRo >= 4 && afRo <= 17);
    var hipY = (this.state === 'crouch') ? -68 : -94 + Math.sin(t * 0.1) * 2;
    if (this.state === 'attack') {
        if (vrRo === 'chainLow') hipY = activeRo ? -86 : -66;
        else if (vrRo === 'chainFwd') hipY = -84;
    }
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.28) * 22 : 0;

    drawRoundedLimb(ctx, -10, hipY, -18 + walkSwing, -5, 13, 10, '#1e293b', '#09090b');
    drawRoundedLimb(ctx, 10, hipY, 20 - walkSwing, -5, 13, 10, '#334155', '#09090b');

    var shieldBash = (this.state === 'attack' && (this.attackType === 'light' || vrRo === 'chainFwd'));
    var lHandXRo = shieldBash ? (activeRo ? 62 : 24) : -28;
    var lHandYRo = hipY - 36;
    drawRoundedLimb(ctx, -14, hipY - 52, lHandXRo, lHandYRo, 11, 9, '#475569', '#0f172a');
    var shX = shieldBash ? (lHandXRo - 6) : -42;
    ctx.fillStyle = '#083344';
    ctx.strokeStyle = shieldBash ? '#fef08a' : '#22d3ee';
    ctx.lineWidth = shieldBash ? 2.8 : 2.2;
    ctx.beginPath(); ctx.roundRect(shX, hipY - 62, 22, 48, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(207, 250, 254, 0.85)';
    ctx.lineWidth = 1.6;
    for (var fy = hipY - 54; fy <= hipY - 24; fy += 7) {
        ctx.beginPath(); ctx.moveTo(shX + 4, fy); ctx.lineTo(shX + 18, fy); ctx.stroke();
    }

    var leadGrad = ctx.createLinearGradient(-24, -66, 24, 15);
    leadGrad.addColorStop(0, '#64748b');
    leadGrad.addColorStop(0.5, '#334155');
    leadGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = leadGrad;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-24, hipY - 66, 48, 74, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(2, hipY - 36, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☢', 2, hipY - 32);

    drawRoentgenHead(ctx, 2, hipY - 68, 1.0, this.state === 'hit', this.state === 'attack');

    var rHandX = (this.state === 'attack') ? (vrRo === 'heavy2' || vrRo === 'comboFinish' ? 72 : 58) : 34;
    var rHandY = (this.state === 'attack' && vrRo === 'chainLow') ? (activeRo ? hipY - 14 : hipY + 12) : (hipY - 48);
    drawRoundedLimb(ctx, 14, hipY - 52, rHandX, rHandY, 12, 10, '#475569', '#0f172a');

    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0891b2';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(rHandX - 10, rHandY - 14, 42, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = (vrRo === 'comboFinish' || vrRo === 'heavy2') ? '#fef08a' : '#22d3ee';
    ctx.beginPath(); ctx.arc(rHandX + 32, rHandY - 3, 8, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();

    if (this.state === 'attack') {
        var beamLen = (this.attackType === 'special' || this.attackType === 'super' || vrRo === 'comboFinish') ? 225 : (vrRo === 'heavy2' || vrRo === 'comboHeavy' ? 185 : 135);
        var spreadUp = (vrRo === 'chainLow') ? -98 : ((vrRo === 'comboFinish') ? -72 : -46);
        var spreadDn = (vrRo === 'chainLow') ? 10 : ((vrRo === 'comboFinish') ? 66 : 40);
        var bGrad = ctx.createLinearGradient(rHandX + 32, rHandY, rHandX + 32 + beamLen, rHandY);
        bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        bGrad.addColorStop(0.35, vrRo === 'comboFinish' ? 'rgba(250, 204, 21, 0.85)' : 'rgba(34, 211, 238, 0.80)');
        bGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.moveTo(rHandX + 32, rHandY - 10);
        ctx.lineTo(rHandX + 32 + beamLen, rHandY + spreadUp);
        ctx.lineTo(rHandX + 32 + beamLen, rHandY + spreadDn);
        ctx.lineTo(rHandX + 32, rHandY + 6);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();
}

// ⑯ 🎰 スロット・ジャック（黄金ネオンの暴走スロットマシン怪人・リアルタイム3連リール・巨大レバー）
function drawSlotJackHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    var lampOn = (frameCounter % 8 < 4) || isAttacking;
    ctx.fillStyle = lampOn ? '#ef4444' : '#991b1b';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-12, -58, 24, 12, [8, 8, 0, 0]); ctx.fill(); ctx.stroke();

    var archGrad = ctx.createLinearGradient(-28, -46, 28, 0);
    archGrad.addColorStop(0, '#fef08a');
    archGrad.addColorStop(0.5, '#eab308');
    archGrad.addColorStop(1, '#854d0e');
    ctx.fillStyle = archGrad;
    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-26, -46, 52, 44, [20, 20, 5, 5]);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#09090b';
    ctx.fillRect(-20, -34, 40, 24);
    var sfs = _curFaceState(), stt = _curAnimT();
    var lcdText = isAttacking ? 'FEVER!!' : '777 JACK';
    var lcdCol = isHit ? '#ef4444' : '#fde047';
    if (sfs === 'hit' || sfs === 'heavyHit') { lcdText = ['7?#', '#7!', '?7?', '77#'][Math.floor(stt) % 4]; lcdCol = (Math.floor(stt) % 2) ? '#ef4444' : '#22d3ee'; }
    else if (sfs === 'ko' || sfs === 'down') { lcdText = (sfs === 'ko') ? 'ERROR' : 'TILT'; lcdCol = (sfs === 'ko') ? '#475569' : '#f97316'; }
    else if (sfs === 'attack' || sfs === 'special') { lcdText = (Math.floor(stt) % 6 < 3) ? 'FEVER!!' : '7 7 7'; lcdCol = (Math.floor(stt) % 2) ? '#fde047' : '#ffffff'; }
    else if (sfs === 'win') { lcdText = 'JACKPOT'; lcdCol = '#fde047'; }
    else if (sfs === 'normal' && Math.floor(stt / 30) % 2 === 1) { lcdText = '77_ ...'; lcdCol = '#f87171'; }
    if (lcdCol !== '#475569') { ctx.fillStyle = 'rgba(250,204,21,0.14)'; ctx.fillRect(-20, -34, 40, 24); }
    ctx.fillStyle = lcdCol;
    ctx.font = '900 10px "Black Ops One", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lcdText, 0, -18);

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawSlotJack_body(ctx) {
    var t = this.animTime;
    var isFever = (this.slotFeverTimer || 0) > 0;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var vrSj = this.attackVariant || this.attackType || '';
    var afSj = this.attackFrame || 0;
    var activeSj = (this.state === 'attack' && afSj >= 4 && afSj <= 17);
    var hipY = (this.state === 'crouch') ? -68 : -92 + Math.sin(t * 0.12) * 2;
    if (this.state === 'attack') {
        if (vrSj === 'chainLow') hipY = activeSj ? -98 : -72;
        else if (vrSj === 'chainFwd') hipY = -86;
        else if (vrSj === 'comboFinish') hipY = -98 - Math.abs(Math.sin(afSj * 0.7)) * 12;
    }
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.3) * 20 : 0;

    drawRoundedLimb(ctx, -12, hipY, -18 + walkSwing, -5, 13, 10, '#ca8a04', '#422006');
    drawRoundedLimb(ctx, 12, hipY, 20 - walkSwing, -5, 13, 10, '#eab308', '#422006');

    var bodyGrad = ctx.createLinearGradient(-30, hipY - 72, 30, hipY + 10);
    bodyGrad.addColorStop(0, isFever ? '#f43f5e' : '#fef08a');
    bodyGrad.addColorStop(0.5, isFever ? '#a855f7' : '#ca8a04');
    bodyGrad.addColorStop(1, '#713f12');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = isFever ? '#ffffff' : '#422006';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(-28, hipY - 70, 56, 74, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2;
    ctx.fillRect(-23, hipY - 56, 46, 32);
    ctx.strokeRect(-23, hipY - 56, 46, 32);
    ctx.beginPath();
    ctx.moveTo(-8, hipY - 56); ctx.lineTo(-8, hipY - 24);
    ctx.moveTo(8, hipY - 56);  ctx.lineTo(8, hipY - 24);
    ctx.stroke();

    var reels = this.slotReels || ['7', '7', '7'];
    ctx.font = '900 13px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    [-15.5, 0, 15.5].forEach(function(rx, idx) {
        var sym = reels[idx];
        ctx.fillStyle = sym === '7' ? '#dc2626' : '#09090b';
        ctx.fillText(sym, rx, hipY - 35);
    });

    ctx.fillStyle = '#334155';
    ctx.fillRect(-22, hipY - 14, 44, 10);

    drawSlotJackHead(ctx, 0, hipY - 70, 1.0, this.state === 'hit', this.state === 'attack' || isFever);

    var leverPull = (this.state === 'attack') ? 0.95 : -0.35;
    var leverScale = 1.0;
    if (this.state === 'attack') {
        if (vrSj === 'heavy2') {
            leverPull = activeSj ? 1.55 : -0.85;
            leverScale = 1.38;
        } else if (vrSj === 'chainFwd') {
            leverPull = 1.25;
            leverScale = 1.18;
        } else if (vrSj === 'chainLow') {
            leverPull = activeSj ? -0.65 : 1.10;
        } else if (vrSj === 'comboFinish') {
            leverPull = 0.65 + Math.sin(afSj * 1.4) * 0.65;
            leverScale = 1.25;
        }
    }
    ctx.save();
    ctx.translate(28, hipY - 42);
    ctx.rotate(leverPull);
    ctx.scale(leverScale, leverScale);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(28, -42); ctx.stroke();
    ctx.fillStyle = (vrSj === 'comboFinish' || isFever) ? '#facc15' : '#dc2626';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(28, -42, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (this.state === 'attack') {
        var f = this.attackFrame;
        var coinN = (vrSj === 'comboFinish' || this.attackType === 'super') ? 10 : (vrSj === 'chainLight' || vrSj === 'comboHeavy' ? 8 : 6);
        for (var c = 0; c < coinN; c++) {
            var cx = 36 + f * (vrSj === 'chainLow' ? 7 : 12) + c * 20;
            var cy = (vrSj === 'chainLow')
                ? (-12 - f * 9 - c * 10)
                : (hipY - 40 + Math.sin(f + c * 1.7) * (vrSj === 'comboFinish' ? 38 : 20));
            ctx.fillStyle = (c % 3 === 0 && vrSj === 'comboFinish') ? '#fef08a' : '#facc15';
            ctx.strokeStyle = '#854d0e';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(cx, cy, vrSj === 'comboFinish' ? 9.5 : 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#713f12';
            ctx.font = '900 8px sans-serif';
            ctx.fillText(c % 2 === 0 ? '7' : '$', cx, cy + 3);
        }
    }

    ctx.restore();
}

// ⑰ ☀️ ヘリオス（サバイバル50戦目ボス／恒星プロミネンス・超新星太陽）
function drawHeliosCore(ctx, x, y, radius, animTime, isHit, isAttacking) {
    radius = Math.max(10, Number(radius) || 28);
    animTime = animTime || 0;
    ctx.save();
    ctx.translate(x, y);

    var pulse = Math.sin(animTime * 0.15) * 5;

    var coronaGrad = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.85 + pulse);
    coronaGrad.addColorStop(0, '#ffffff');
    coronaGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.92)');
    coronaGrad.addColorStop(0.68, isHit ? 'rgba(239, 68, 68, 0.75)' : 'rgba(249, 115, 22, 0.55)');
    coronaGrad.addColorStop(1, 'rgba(180, 83, 9, 0)');
    ctx.fillStyle = coronaGrad;
    ctx.beginPath(); ctx.arc(0, 0, radius * 1.85 + pulse, 0, Math.PI * 2); ctx.fill();

    for (var i = 0; i < 12; i++) {
        var ang = (i / 12) * Math.PI * 2 + animTime * 0.025;
        var flareLen = radius * (1.28 + Math.sin(animTime * 0.14 + i * 1.7) * 0.25);
        ctx.save();
        ctx.rotate(ang);
        ctx.strokeStyle = (i % 2 === 0) ? '#fde047' : '#ef4444';
        ctx.lineWidth = radius * 0.12;
        ctx.beginPath();
        ctx.arc(radius * 0.78, 0, flareLen - radius * 0.75, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
        ctx.restore();
    }

    var sunGrad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, radius * 0.1, 0, 0, radius);
    sunGrad.addColorStop(0, '#ffffff');
    sunGrad.addColorStop(0.35, '#fef08a');
    sunGrad.addColorStop(0.75, '#f97316');
    sunGrad.addColorStop(1, '#b91c1c');
    ctx.fillStyle = sunGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(69, 10, 10, 0.75)';
    ctx.beginPath();
    ctx.ellipse(radius * 0.28, -radius * 0.18, radius * 0.16, radius * 0.10, 0.3, 0, Math.PI * 2);
    ctx.ellipse(-radius * 0.22, radius * 0.25, radius * 0.12, radius * 0.08, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawHelios_body(ctx) {
    var t = this.animTime;
    var floatY = Math.sin(t * 0.1) * 7;
    ctx.save();
    ctx.scale(1.96, 1.96);
    var centerX = 0, centerY = -92 + floatY, sunRadius = 48;
    var vrHe = this.attackVariant || this.attackType || '';
    if (this.state === 'crouch') centerY = -68;
    else if (this.state === 'ko') centerY = -44;
    else if (this.state === 'attack') {
        var f = this.attackFrame;
        if (this.attackType === 'light') {
            centerX = Math.sin(Math.min(1, f / 11) * Math.PI) * (vrHe === 'chainLight' ? 62 : 48);
            if (vrHe === 'chainLight') {
                // 恒星コロナ・超速フレア連射
                ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)'; ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.arc(centerX + 28, centerY, 34 + (f % 4) * 10, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            }
        } else if (this.attackType === 'heavy' || this.attackType === 'special' || this.attackType === 'super') {
            if (vrHe === 'chainLow') {
                centerY = (f >= 5 && f <= 16) ? (-118 + floatY) : -62;
            } else if (vrHe === 'chainFwd') {
                centerX = Math.sin(Math.min(1, f / 16) * Math.PI) * 76;
            } else if (vrHe === 'comboFinish') {
                sunRadius = 48 + Math.sin(Math.min(1, f / 18) * Math.PI) * 16;
            }
            var expR = 35 + f * (vrHe === 'comboFinish' ? 8.2 : 6.5);
            var fGrad = ctx.createRadialGradient(centerX + 55, centerY, 10, centerX + 55, centerY, expR);
            fGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            fGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.78)');
            fGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = fGrad;
            ctx.beginPath(); ctx.arc(centerX + 55, centerY, expR, 0, Math.PI * 2); ctx.fill();
        }
    }
    drawHeliosCore(ctx, centerX, centerY, sunRadius, t, this.state === 'hit', this.state === 'attack');
    ctx.restore();
}

function drawMusashiHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#09090b';
    ctx.fillRect(-10, -4, 20, 16);

    var maskGrad = ctx.createLinearGradient(-18, -42, 18, 0);
    maskGrad.addColorStop(0, '#334155');
    maskGrad.addColorStop(0.5, '#0f172a');
    maskGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = maskGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-18, -42, 36, 42, 10); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5;
    [-14, -9, -4].forEach(function(my) {
        ctx.beginPath(); ctx.moveTo(-11, my); ctx.lineTo(13, my); ctx.stroke();
    });

    ctx.save();
    ctx.shadowColor = isAttacking ? '#f43f5e' : '#22d3ee';
    ctx.shadowBlur = isAttacking ? 16 : 10;
    ctx.fillStyle = isHit ? '#fde047' : '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(-13, -25); ctx.lineTo(-2, -22); ctx.lineTo(-4, -19); ctx.lineTo(-14, -22);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = isHit ? '#fde047' : '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(3, -22); ctx.lineTo(15, -25); ctx.lineTo(14, -21); ctx.lineTo(4, -19);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    var hatGrad = ctx.createLinearGradient(-38, -58, 38, -30);
    hatGrad.addColorStop(0, '#09090b');
    hatGrad.addColorStop(0.5, '#1e293b');
    hatGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = isAttacking ? '#f43f5e' : '#22d3ee';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-38, -30);
    ctx.quadraticCurveTo(0, -64, 38, -30);
    ctx.quadraticCurveTo(0, -36, -38, -30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, -43, 4.5, 0, Math.PI * 2); ctx.fill();
    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawMusashi_body(ctx) {
    var t = this.animTime;
    var breath = Math.sin(t * 0.14) * 2;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var hipY = (this.state === 'crouch') ? -66 : -94 + breath * 0.5;
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.34) * 24 : 0;

    var capeWave = Math.sin(t * 0.2) * 10;
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-18, hipY - 58);
    ctx.quadraticCurveTo(-42 + capeWave, hipY - 15, -36 + capeWave, -8);
    ctx.lineTo(16, -12);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    drawRoundedLimb(ctx, -10, hipY, -18 + walkSwing, -5, 16, 12, '#0f172a', '#38bdf8');
    drawRoundedLimb(ctx, 10, hipY, 20 - walkSwing, -5, 16, 12, '#1e293b', '#f43f5e');

    var lHandX = (this.state === 'attack') ? 64 : -22;
    var lHandY = (this.state === 'attack') ? hipY - 52 : hipY - 30;
    drawRoundedLimb(ctx, -14, hipY - 52, lHandX, lHandY, 11, 9, '#1e293b', '#22d3ee');

    ctx.save();
    ctx.translate(lHandX, lHandY);
    ctx.rotate(this.state === 'attack' ? (0.35 + Math.sin(this.attackFrame * 0.7) * 0.8) : -0.65);
    ctx.fillStyle = '#09090b'; ctx.fillRect(-14, -3, 14, 6);
    ctx.fillStyle = '#facc15'; ctx.fillRect(-2, -8, 4, 16);
    ctx.fillStyle = '#22d3ee'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2, -3.5); ctx.lineTo(78, -1.5); ctx.lineTo(86, 1.5); ctx.lineTo(2, 3.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(0, hipY);
    var haoriGrad = ctx.createLinearGradient(-24, -66, 24, 10);
    haoriGrad.addColorStop(0, '#1e293b');
    haoriGrad.addColorStop(0.5, '#0f172a');
    haoriGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = haoriGrad;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-23, -64, 46, 68, 8); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -56); ctx.lineTo(14, -18);
    ctx.moveTo(14, -56);  ctx.lineTo(-14, -18);
    ctx.stroke();

    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#422006';
    ctx.fillRect(-24, -14, 48, 9);
    ctx.strokeRect(-24, -14, 48, 9);

    drawMusashiHead(ctx, 2, -68, 1.02, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    var rHandX = (this.state === 'attack') ? 82 : 30;
    var rHandY = (this.state === 'attack') ? hipY - 40 : hipY - 34;
    drawRoundedLimb(ctx, 14, hipY - 52, rHandX, rHandY, 12, 9, '#1e293b', '#f43f5e');

    ctx.save();
    ctx.translate(rHandX, rHandY);
    ctx.rotate(this.state === 'attack' ? (-0.25 + Math.cos(this.attackFrame * 0.7) * 0.9) : -0.25);
    ctx.fillStyle = '#09090b'; ctx.fillRect(-14, -3, 14, 6);
    ctx.fillStyle = '#facc15'; ctx.fillRect(-2, -8, 4, 16);
    ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2, -4); ctx.lineTo(86, -1.5); ctx.lineTo(95, 2); ctx.lineTo(2, 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (this.state === 'attack') {
        var f = this.attackFrame;
        var mvVar = this.attackVariant || '';
        var slashReach = 55 + Math.min(1, f / 11) * ((mvVar === 'fwdHeavy' || mvVar === 'chainFwd' || mvVar === 'heavy2') ? 230 : 185);
        var slashY = (mvVar === 'lowHeavy' || mvVar === 'lowLight' || mvVar === 'chainLow') ? (hipY + 20) : (hipY - 42);
        ctx.save();
        ctx.translate(slashReach, slashY);
        if (mvVar === 'fwdHeavy' || mvVar === 'heavy2') {
            ctx.strokeStyle = mvVar === 'heavy2' ? '#f43f5e' : '#22d3ee';
            ctx.lineWidth = mvVar === 'heavy2' ? 10 : 8;
            ctx.beginPath(); ctx.moveTo(-130, -4); ctx.lineTo(82, -4); ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(-112, 4); ctx.lineTo(94, 4); ctx.stroke();
        } else if (mvVar === 'chainLow') {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(-10, -24, 66, Math.PI * 0.35, -Math.PI * 0.42, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, -28, 74, Math.PI * 0.25, -Math.PI * 0.38, true); ctx.stroke();
        } else if (mvVar === 'chainFwd') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(-120, -22); ctx.lineTo(72, 16); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(-120, 18); ctx.lineTo(78, -20); ctx.stroke();
        } else if (mvVar === 'comboFinish') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.moveTo(-72, -72); ctx.lineTo(72, 72); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.moveTo(72, -72); ctx.lineTo(-72, 72); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 7;
            ctx.beginPath(); ctx.arc(0, 0, mvVar === 'lowHeavy' ? 48 : 54, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 6;
            ctx.beginPath(); ctx.arc(14, -6, mvVar === 'lowHeavy' ? 54 : 62, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
        }

        if (this.attackType === 'special' || this.attackType === 'super' || mvVar === 'light3' || mvVar === 'comboHeavy' || mvVar === 'comboFinish') {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(-45, -55); ctx.lineTo(45, 55);
            ctx.moveTo(45, -55);  ctx.lineTo(-45, 55);
            ctx.stroke();
        }
        ctx.restore();
    }
    ctx.restore();
}

// -------------------------------------------------------------------------
// 2) ✝️ ヨハネ神父（背後に巨大な悪魔・必殺技で悪魔と神が同時攻撃）描画関数
// -------------------------------------------------------------------------
function drawFatherHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#09090b';
    ctx.fillRect(-11, -5, 22, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -2, 12, 6);

    var skinGrad = ctx.createRadialGradient(2, -22, 2, 0, -22, 24);
    skinGrad.addColorStop(0, '#f1f5f9');
    skinGrad.addColorStop(0.6, '#cbd5e1');
    skinGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = skinGrad;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-17, -43, 34, 42, 10);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.roundRect(-18, -48, 36, 12, 4); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-19, -56, 38, 12, 3); ctx.fill(); ctx.stroke();

    [-5, 9].forEach(function(ex, idx) {
        if (isAttacking || isHit) {
            ctx.fillStyle = idx === 0 ? '#fde047' : '#ef4444';
            ctx.beginPath(); ctx.arc(ex, -23, 3.2, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(ex - 4, -23); ctx.lineTo(ex + 4, -23); ctx.stroke();
        }
    });

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawFather_body(ctx) {
    var t = this.animTime;
    var isAtk = (this.state === 'attack');
    var f = this.attackFrame || 0;
    var vr = this.attackVariant || '';
    var isDemonSmash = isAtk && (vr === 'comboHeavy' || vr === 'lowHeavy' || vr === 'heavy2');
    var isDemonLift = isAtk && (vr === 'chainLow');
    var isHolyWave = isAtk && (vr === 'fwdHeavy' || vr === 'chainFwd');
    var isDivineCombo = isAtk && (this.attackType === 'special' || this.attackType === 'super' || isHolyWave || vr === 'comboFinish');

    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var demonLungeX = isAtk ? ((isDemonSmash || vr === 'comboFinish' ? 62 : 45) + Math.sin(Math.min(1, f / 12) * Math.PI) * (vr === 'chainLight' ? 115 : 95)) : (-32 + Math.sin(t * 0.08) * 6);
    var demonFloatY = -148 + (isDemonSmash ? 46 : (isDemonLift ? (f >= 5 ? -28 : 42) : 0)) + Math.cos(t * 0.1) * 7;

    ctx.save();
    ctx.translate(demonLungeX, demonFloatY);

    var dAura = ctx.createRadialGradient(0, 10, 10, 0, 10, 95);
    dAura.addColorStop(0, 'rgba(220, 38, 38, 0.65)');
    dAura.addColorStop(0.5, 'rgba(88, 28, 135, 0.45)');
    dAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dAura;
    ctx.beginPath(); ctx.arc(0, 10, 95, 0, Math.PI * 2); ctx.fill();

    var wingFlap = Math.sin(t * 0.18) * 14;
    ctx.fillStyle = '#27091b';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2.2;
    [-1, 1].forEach(function(dir) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * 65, -58 + wingFlap, dir * 105, -22 + wingFlap);
        ctx.lineTo(dir * 75, 18);
        ctx.lineTo(dir * 45, 8);
        ctx.lineTo(dir * 25, 32);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
    });

    var dBodyGrad = ctx.createLinearGradient(-42, -35, 42, 65);
    dBodyGrad.addColorStop(0, '#450a0a');
    dBodyGrad.addColorStop(0.5, '#18181b');
    dBodyGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = dBodyGrad;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-38, -24); ctx.lineTo(38, -24);
    ctx.lineTo(26, 58);   ctx.lineTo(-26, 58);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#f43f5e';
    ctx.fillStyle = '#09090b';
    ctx.lineWidth = 3;
    [-1, 1].forEach(function(dir) {
        ctx.beginPath();
        ctx.moveTo(dir * 16, -42);
        ctx.quadraticCurveTo(dir * 52, -68, dir * 38, -94);
        ctx.quadraticCurveTo(dir * 24, -64, dir * 8, -46);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
    });

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(4, -38, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 14;
    [[-4, -42], [14, -42], [5, -51]].forEach(function(ep) {
        ctx.beginPath(); ctx.ellipse(ep[0], ep[1], 4.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.roundRect(-8, -31, 26, isAtk ? 14 : 8, 3); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (var fx = -6; fx <= 14; fx += 5) {
        ctx.beginPath();
        ctx.moveTo(fx, -31); ctx.lineTo(fx + 2.5, -25); ctx.lineTo(fx + 5, -31);
        ctx.fill();
    }

    var clawReachX = isAtk ? (isDemonSmash ? (115 + Math.sin(Math.min(1, f / 12) * Math.PI) * 55) : (85 + Math.sin(Math.min(1, f / 10) * Math.PI) * (vr === 'comboFinish' ? 120 : 95))) : 42;
    var clawReachY = isAtk ? (isDemonLift ? (f >= 5 ? -44 : 92) : (isDemonSmash ? (86 + Math.min(1, f / 10) * 32) : (18 + Math.cos(f * 0.6) * 22))) : 16;
    drawRoundedLimb(ctx, 24, -12, clawReachX, clawReachY, 18, 15, '#450a0a', '#ef4444');

    ctx.save();
    ctx.translate(clawReachX, clawReachY);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 4;
    for (var c = -2; c <= 2; c++) {
        ctx.beginPath();
        ctx.moveTo(0, c * 4);
        ctx.quadraticCurveTo(18, c * 6 - 6, 28, c * 8 + (isAtk ? 10 : 4));
        ctx.stroke();
    }
    if (isAtk) {
        ctx.strokeStyle = isHolyWave ? 'rgba(253, 224, 71, 0.9)' : 'rgba(239, 68, 68, 0.88)';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(10, 0, isDemonSmash ? 58 : 48, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    if (isDivineCombo) {
        var targetBeamX = 175 + Math.sin(f * 0.4) * 25;
        ctx.save();

        var beamGrad = ctx.createLinearGradient(targetBeamX - 55, -320, targetBeamX + 55, 0);
        beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        beamGrad.addColorStop(0.4, 'rgba(253, 224, 71, 0.85)');
        beamGrad.addColorStop(1, 'rgba(245, 158, 11, 0.25)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(targetBeamX - 48, -340);
        ctx.lineTo(targetBeamX + 48, -340);
        ctx.lineTo(targetBeamX + 75, 0);
        ctx.lineTo(targetBeamX - 75, 0);
        ctx.closePath();
        ctx.fill();

        ctx.translate(targetBeamX, -225);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, 0, 42 + Math.sin(t * 0.5) * 5, 0, Math.PI * 2); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        [-1, 1].forEach(function(dir) {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(dir * 75, -45, dir * 115, -15);
            ctx.quadraticCurveTo(dir * 65, 25, 0, 12);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        });

        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 20;
        ctx.fillRect(-8, -32, 16, 68);
        ctx.fillRect(-26, -14, 52, 14);
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-55, 140); ctx.lineTo(55, 210);
        ctx.moveTo(55, 140);  ctx.lineTo(-55, 210);
        ctx.stroke();

        ctx.restore();
    }

    var hipY = (this.state === 'crouch') ? -68 : -94 + Math.sin(t * 0.12) * 2;
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.28) * 20 : 0;

    drawRoundedLimb(ctx, -9, hipY, -16 + walkSwing, -5, 12, 9, '#09090b', '#334155');
    drawRoundedLimb(ctx, 9, hipY, 18 - walkSwing, -5, 12, 9, '#09090b', '#334155');

    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-22, hipY - 62);
    ctx.lineTo(22, hipY - 62);
    ctx.lineTo(30, -8);
    ctx.lineTo(-30, -8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#581c87';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-14, hipY - 58, 8, 72);
    ctx.strokeRect(-14, hipY - 58, 8, 72);
    ctx.fillRect(6, hipY - 58, 8, 72);
    ctx.strokeRect(6, hipY - 58, 8, 72);

    drawFatherHead(ctx, 2, hipY - 64, 1.0, this.state === 'hit', isAtk);

    var rHandX = isAtk ? 46 : 32;
    var rHandY = hipY - 46;
    drawRoundedLimb(ctx, 14, hipY - 50, rHandX, rHandY, 10, 8, '#09090b', '#475569');

    ctx.save();
    ctx.translate(rHandX + 10, rHandY - 6);
    if (isAtk) {
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 18;
    }
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-4, -22, 8, 44);
    ctx.strokeRect(-4, -22, 8, 44);
    ctx.fillRect(-16, -10, 32, 8);
    ctx.strokeRect(-16, -10, 32, 8);
    ctx.restore();

    ctx.restore();
}

// -------------------------------------------------------------------------
// 3) 👓 看護師長（眼鏡をかけたおばさん看護師長・全攻撃反射バリア・時間経過で自滅）描画関数
// -------------------------------------------------------------------------
function drawMatronHead(ctx, x, y, scale, isHit, isAttacking) {
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#f1c27d';
    ctx.fillRect(-9, -4, 18, 15);

    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(-18, -32, 12, 0, Math.PI * 2); ctx.fill();

    var faceGrad = ctx.createRadialGradient(2, -22, 2, 0, -22, 24);
    faceGrad.addColorStop(0, '#fde68a');
    faceGrad.addColorStop(0.55, '#f5cfa0');
    faceGrad.addColorStop(1, '#d4a373');
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-19, -43, 38, 43, 14);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-20, -47, 40, 13, 6);
    ctx.fill();

    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -17); ctx.lineTo(-12, -9);
    ctx.moveTo(12, -17); ctx.lineTo(16, -9);
    ctx.stroke();
    ctx.fillStyle = '#be123c';
    ctx.beginPath(); ctx.roundRect(-5, -11, 14, isAttacking ? 6 : 3.5, 2); ctx.fill();

    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-14, -29, 13, 9, 2);
    ctx.roundRect(3, -29, 13, 9, 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, -25); ctx.lineTo(3, -25);
    ctx.moveTo(-19, -25); ctx.lineTo(-14, -25);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, -28); ctx.lineTo(-6, -21);
    ctx.moveTo(6, -28);   ctx.lineTo(11, -21);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-20, -44);
    ctx.lineTo(-24, -60);
    ctx.lineTo(24, -60);
    ctx.lineTo(20, -44);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#eab308';
    ctx.fillRect(-21, -57, 42, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-2, -54, 4, 8);
    ctx.fillRect(-4, -52, 8, 4);

    applyActiveHeadOverlayIfNeeded(ctx);
    ctx.restore();
}

function drawMatron_body(ctx) {
    var t = this.animTime;
    var breath = Math.sin(t * 0.16) * 2;
    ctx.save();
    if (this.state === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2); ctx.translate(0, 95); }

    var vrMa = this.attackVariant || this.attackType || '';
    var afMa = this.attackFrame || 0;
    var activeMa = (this.state === 'attack' && afMa >= 4 && afMa <= 17);
    var hipY = (this.state === 'crouch') ? -66 : -92 + breath * 0.5;
    if (this.state === 'attack') {
        if (vrMa === 'chainLow') hipY = activeMa ? -98 : -68;
        else if (vrMa === 'chainFwd') hipY = -86;
        else if (vrMa === 'comboFinish') hipY = activeMa ? -102 : -88;
    }
    var walkSwing = (this.state === 'walk') ? Math.sin(t * 0.3) * 20 : 0;

    ctx.save();
    ctx.translate(0, hipY - 22);
    var shieldPulse = Math.sin(t * 0.2) * 4;
    var sGrad = ctx.createRadialGradient(0, 0, 25, 0, 0, 74 + shieldPulse);
    sGrad.addColorStop(0, 'rgba(244, 114, 182, 0.05)');
    sGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.25)');
    sGrad.addColorStop(1, 'rgba(244, 63, 94, 0.55)');
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = (t % 20 < 10) ? 'rgba(56, 189, 248, 0.85)' : 'rgba(244, 114, 182, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 4]);
    ctx.beginPath(); ctx.ellipse(0, 0, 56 + shieldPulse * 0.5, 76 + shieldPulse, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawRoundedLimb(ctx, -10, hipY, -16 + walkSwing, -5, 13, 10, '#f5cfa0', '#78350f');
    drawRoundedLimb(ctx, 10, hipY, 18 - walkSwing, -5, 13, 10, '#f5cfa0', '#78350f');

    ctx.save();
    ctx.translate(0, hipY);
    var coatGrad = ctx.createLinearGradient(-25, -64, 25, 20);
    coatGrad.addColorStop(0, '#ffffff');
    coatGrad.addColorStop(0.6, '#f8fafc');
    coatGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = coatGrad;
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -62, 48, 74, 8);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.2;
    ctx.fillRect(6, -48, 14, 8);
    ctx.strokeRect(6, -48, 14, 8);

    var chartSwing = (this.state === 'attack' && (vrMa === 'comboHeavy' || vrMa === 'heavy2' || vrMa === 'chainFwd'));
    var lHandXMa = chartSwing ? (activeMa ? 56 : -14) : -28;
    var lHandYMa = (this.state === 'attack' && vrMa === 'heavy2') ? (activeMa ? -14 : -78) : -28;
    drawRoundedLimb(ctx, -16, -50, lHandXMa, lHandYMa, 11, 9, '#ffffff', '#64748b');
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = (vrMa === 'heavy2' || vrMa === 'comboFinish') ? '#ef4444' : '#facc15';
    ctx.lineWidth = chartSwing ? 2.2 : 1.5;
    ctx.beginPath(); ctx.roundRect(lHandXMa - 12, lHandYMa - 14, 22, 30, 3); ctx.fill(); ctx.stroke();

    drawMatronHead(ctx, 2, -64, 1.0, this.state === 'hit', this.state === 'attack');
    ctx.restore();

    var rHandX = (this.state === 'attack') ? 78 : 32;
    var rHandY = hipY - 44;
    var penAng = this.state === 'attack' ? 0.35 : -0.35;
    if (this.state === 'attack') {
        if (vrMa === 'chainLight') {
            rHandX = 84 + Math.sin(afMa * 2.2) * 18;
            rHandY = hipY - 46 + Math.cos(afMa * 2.2) * 14;
            penAng = 0.20 + Math.sin(afMa * 2.2) * 0.45;
        } else if (vrMa === 'chainLow') {
            rHandX = activeMa ? 86 : 24;
            rHandY = activeMa ? hipY - 78 : hipY + 12;
            penAng = activeMa ? -0.85 : 0.95;
        } else if (vrMa === 'chainFwd') {
            rHandX = activeMa ? 96 : 36;
            rHandY = hipY - 42;
            penAng = 0.08;
        } else if (vrMa === 'heavy2') {
            rHandX = activeMa ? 92 : 10;
            rHandY = activeMa ? hipY - 12 : hipY - 88;
            penAng = activeMa ? 1.25 : -0.95;
        } else if (vrMa === 'comboFinish') {
            rHandX = activeMa ? 96 : 16;
            rHandY = activeMa ? hipY - 58 : hipY - 38;
            penAng = -0.15 + Math.sin(afMa * 1.4) * 0.4;
        }
    }
    drawRoundedLimb(ctx, 16, hipY - 50, rHandX, rHandY, 11, 9, '#ffffff', '#64748b');

    ctx.save();
    ctx.translate(rHandX, rHandY);
    ctx.rotate(penAng);
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(0, -4, (vrMa === 'comboFinish' || vrMa === 'heavy2') ? 44 : 34, 8, 3); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (t % 16 < 8) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(-22, hipY - 92, 3.5, 0, Math.PI * 2);
        ctx.arc(26, hipY - 88, 3.0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}


function drawRyujiToothGlint(ctx, gx, gy, alpha) {
    if (!(alpha > 0.02)) return;
    ctx.save();
    ctx.translate(gx, gy);

    const haloGrad = ctx.createRadialGradient(0, 0, 0.4, 0, 0, 7.5);
    haloGrad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * alpha})`);
    haloGrad.addColorStop(0.45, `rgba(186, 230, 253, ${0.28 * alpha})`);
    haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();

    const s = 0.72 + 0.42 * alpha;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * alpha})`;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.2 * s, -3.2 * s); ctx.lineTo(3.2 * s, 3.2 * s);
    ctx.moveTo(3.2 * s, -3.2 * s); ctx.lineTo(-3.2 * s, 3.2 * s);
    ctx.stroke();

    ctx.globalAlpha = Math.min(1, alpha * 1.15);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -8.2 * s);
    ctx.lineTo(1.15 * s, -1.15 * s);
    ctx.lineTo(8.2 * s, 0);
    ctx.lineTo(1.15 * s, 1.15 * s);
    ctx.lineTo(0, 8.2 * s);
    ctx.lineTo(-1.15 * s, 1.15 * s);
    ctx.lineTo(-8.2 * s, 0);
    ctx.lineTo(-1.15 * s, -1.15 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

let _activeHeadExprCtx = null;
let _inRealisticHeadDispatch = false;

function resolveFighterFaceState(fighter, rawStateOverride = null) {
    if (!fighter) return 'normal';
    const st = rawStateOverride || fighter._trueState || fighter.state || 'idle';
    if ((typeof fighter.hp === 'number' && fighter.hp <= 0) || st === 'ko') return 'ko';
    if ((fighter.buriedTimer || 0) > 0) return 'hit';
    if (typeof gameState !== 'undefined' && gameState === 'ko' && fighter.hp > 0 && st !== 'hit' && st !== 'dizzy' && st !== 'knockdown') {
        return 'win';
    }
    if (st === 'knockdown' && !fighter.knockdownLanded && !fighter.isGrounded && (fighter._airKnockdownTicks || 0) < 18) {
        return 'heavyHit';
    }
    if (st === 'hit' && (Math.abs(fighter.vx || 0) >= 10 || (fighter.vy || 0) < -1.5 || (fighter.stateTimer || 0) >= 16 || (typeof hitStopFrames !== 'undefined' && hitStopFrames >= 4))) {
        return 'heavyHit';
    }
    if (st === 'dizzy' && (fighter.dizzyTimer || 0) >= 54) {
        return 'heavyHit';
    }
    if (st === 'knockdown') return 'down';
    if (st === 'hit' || st === 'dizzy') return 'hit';
    if (st !== 'wakeup' && ((fighter.guardStunTimer || 0) > 0 || fighter.isBlocking)) return 'guard';
    if ((fighter.id === 'tyrant' || fighter.id === 'dragon' || fighter.id === 'maou') && ((st === 'attack' && (fighter.attackType === 'special' || fighter.attackType === 'super'))
        || (typeof superFreezeFrames !== 'undefined' && superFreezeFrames > 0 && typeof superAttacker !== 'undefined' && superAttacker === fighter))) {
        return 'special';
    }
    if (st === 'attack' || (typeof superFreezeFrames !== 'undefined' && superFreezeFrames > 0 && typeof superAttacker !== 'undefined' && superAttacker === fighter)) {
        return 'attack';
    }
    return 'normal';
}

function isFighterLowHpPinch(fighter) {
    return !!(fighter && fighter.maxHp > 0 && fighter.hp > 0 && fighter.hp <= fighter.maxHp * 0.30);
}

function drawTempleSweatDrop(ctx, sx, sy, s = 1) {
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.strokeStyle = 'rgba(14, 116, 144, 0.65)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 3.8 * s);
    ctx.quadraticCurveTo(sx + 2.3 * s, sy + 0.2 * s, sx + 1.9 * s, sy + 1.5 * s);
    ctx.arc(sx, sy + 1.5 * s, 1.9 * s, 0, Math.PI, false);
    ctx.quadraticCurveTo(sx - 2.3 * s, sy + 0.2 * s, sx, sy - 3.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx - 0.55 * s, sy + 0.85 * s, 0.58 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawPinchCheekScratchesAndSweat(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(136, 38, 28, 0.17)';
    ctx.beginPath();
    ctx.ellipse(-10.5, -14.5, 4.8, 2.5, 0.2, 0, Math.PI * 2);
    ctx.ellipse(15.2, -14.8, 4.0, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(115, 28, 20, 0.74)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14.2, -16.2); ctx.lineTo(-9.4, -13.6);
    ctx.moveTo(-13.0, -13.2); ctx.lineTo(-8.8, -11.2);
    ctx.moveTo(-15.5, -19.0); ctx.lineTo(-12.2, -17.2);
    ctx.moveTo(14.0, -14.5); ctx.lineTo(18.2, -16.4);
    ctx.moveTo(14.8, -11.8); ctx.lineTo(18.0, -13.4);
    ctx.stroke();

    drawTempleSweatDrop(ctx, -15.8, -30.5, 1.10);
    drawTempleSweatDrop(ctx, -18.4, -21.2, 0.80);
    ctx.restore();
}

function drawHeavyHitHeadSpray(ctx) {
    ctx.save();
    const drops = [
        { x: -26, y: -34, a: 0.35, rx: 3.4, ry: 1.5 },
        { x: -33, y: -26, a: 0.22, rx: 4.0, ry: 1.6 },
        { x: -39, y: -17, a: 0.08, rx: 3.6, ry: 1.4 },
        { x: -30, y: -9,  a: -0.15, rx: 2.9, ry: 1.2 },
        { x: -43, y: -30, a: 0.28, rx: 2.6, ry: 1.1 },
        { x: 24,  y: -7,  a: -0.25, rx: 2.8, ry: 1.1 },
        { x: 30,  y: -1,  a: -0.35, rx: 2.4, ry: 1.0 }
    ];
    for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.rx, d.ry, d.a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -39); ctx.lineTo(-29, -44);
    ctx.moveTo(-25, -31); ctx.lineTo(-34, -33);
    ctx.moveTo(20, -37); ctx.lineTo(27, -42);
    ctx.stroke();
    ctx.restore();
}

function drawKoDarkFaceShadow(ctx, clipToFace = false) {
    ctx.save();
    if (clipToFace) {
        ctx.beginPath();
        ctx.moveTo(-23, -36);
        ctx.quadraticCurveTo(-25, -55, 0, -56);
        ctx.quadraticCurveTo(25, -55, 25, -34);
        ctx.lineTo(23, -12);
        ctx.quadraticCurveTo(21, 3, 6, 9);
        ctx.lineTo(-4, 9);
        ctx.quadraticCurveTo(-20, 3, -23, -14);
        ctx.closePath();
        ctx.clip();
    }
    const shGrad = ctx.createLinearGradient(0, -55, 0, -8);
    shGrad.addColorStop(0, 'rgba(4, 7, 16, 0.72)');
    shGrad.addColorStop(0.65, 'rgba(8, 12, 24, 0.50)');
    shGrad.addColorStop(1, 'rgba(8, 12, 24, 0)');
    ctx.fillStyle = shGrad;
    ctx.fillRect(-26, -56, 54, 49);
    ctx.restore();
}

function drawUniversalFaceStateOverlay(ctx, x, y, scale, faceState, isLowHp, id) {
    const isOrbCore = (id === 'abyss' || id === 'helios' || id === 'venus');
    if (!isLowHp && (!faceState || faceState === 'normal' || faceState === 'attack' || faceState === 'special' || faceState === 'win' || (faceState === 'hit' && !CREATURE_STYLE[id]))) {
        return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (CREATURE_STYLE[id]) {
        drawCreatureReactionFx(ctx, id, faceState, isLowHp, (typeof frameCounter !== 'undefined' ? frameCounter : 0));
    }
    if (isLowHp && !isOrbCore && (!CREATURE_STYLE[id] || id === 'tyrant' || id === 'gigapump')) {
        drawPinchCheekScratchesAndSweat(ctx);
    } else if (isLowHp && isOrbCore) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-14, -28); ctx.lineTo(-6, -20); ctx.lineTo(-10, -14);
        ctx.moveTo(14, -26); ctx.lineTo(8, -18);
        ctx.stroke();
    }
    if (faceState === 'guard' && !isOrbCore) {
        drawTempleSweatDrop(ctx, -15.5, -29.5, 0.95);
    } else if (faceState === 'heavyHit') {
        drawHeavyHitHeadSpray(ctx);
    } else if (faceState === 'down' && !isOrbCore) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.beginPath();
        ctx.ellipse(2, -26, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(13, -5, 2.8, 0, Math.PI * 1.4);
        ctx.stroke();
    } else if (faceState === 'ko' && !isOrbCore) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(1, -24, 21, 25, 0, 0, Math.PI * 2);
        ctx.clip();
        drawKoDarkFaceShadow(ctx, false);
        ctx.restore();
    }
    ctx.restore();
}

// ===== Human-character 2D detail & faceState expression layer =====
// Single source of truth for human heads: each head function draws its OWN brows/nose/mouth.
// This table only gives the real eye geometry (read from each head function) so that the
// state-eye layer (hit > <, heavyHit wide, down/ko closed, win arcs, guard squint) patches the
// original eyes only. It never draws brows, nose or mouth.
const HUMAN_FACE_PROFILES = {
    sayuri:  { skin: '#f1d0b5', eyes: [-4.5, 10.5], ey: -23.5, rx: [4.6, 4.6], ry: 4.0, chin: 1 },
    hanako:  { skin: '#e6ecf4', eyes: [8], ey: -23, rx: [5.8], ry: 5.2, chin: 1 },
    keita:   { skin: '#e0b48c', eyes: [-5, 11], ey: -24, rx: [4.4, 4.4], ry: 3.9, chin: 1 },
    ume:     { skin: '#e7c6a2', eyes: [-4.5, 11], ey: -22, rx: [5.8, 5.8], ry: 3.8, chin: 17 },
    incho:   { skin: '#e8bf98', eyes: [-5, 11], ey: -24.5, rx: [5.2, 5.2], ry: 3.9, chin: 11 },
    gensan:  { skin: '#d49a6a', eyes: [-5, 10], ey: -24, rx: [4.4, 4.4], ry: 3.9, chin: 1 },
    totonoi: { skin: '#dca77a', eyes: [-5, 10], ey: -23, rx: [4.4, 4.4], ry: 3.9, chin: 1 },
    father:  { skin: '#e8c9a8', eyes: [-5, 9], ey: -23, rx: [4.2, 4.2], ry: 3.6, chin: 1 },
    baby:    { skin: '#b6d6a0', eyes: [-5, 10.5], ey: -21, rx: [5.2, 6.8], ry: 6.4, chin: 1 }
};
const HUMAN_ENH_IDS = Object.keys(HUMAN_FACE_PROFILES);
const _humanGradCache = {};
function _humanGrad(ctx, key, y0, y1, c0, c1) {
    let g = _humanGradCache[key];
    if (!g) {
        g = ctx.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, c0); g.addColorStop(1, c1);
        _humanGradCache[key] = g;
    }
    return g;
}
function drawHumanNeckAccent(ctx, id) {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    const tri = (pts, fill) => {
        ctx.fillStyle = fill; ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    if (id === 'sayuri') {
        tri([-9, 2, 2, 11, -3, 1], _humanGrad(ctx, 'sayuriC', 1, 11, '#ffffff', '#cbd5e1'));
        tri([14, 2, 3, 11, 8, 1], _humanGrad(ctx, 'sayuriC', 1, 11, '#ffffff', '#cbd5e1'));
        ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(2.5, 10, 1.6, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'hanako') {
        tri([-10, 1, 3, 12, -2, 0], '#1e3a8a');
        tri([15, 1, 3, 12, 9, 0], '#1e3a8a');
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.moveTo(3, 8); ctx.lineTo(-3, 5); ctx.lineTo(-3, 12); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(3, 8); ctx.lineTo(9, 5); ctx.lineTo(9, 12); ctx.closePath(); ctx.fill();
    } else if (id === 'keita') {
        tri([-9, 2, 0, 11, -3, 0], '#f8fafc');
        tri([14, 2, 6, 11, 9, 0], '#f8fafc');
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(3, 3, 8.5, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    } else if (id === 'incho') {
        tri([-9, 2, 0, 11, -3, 0], '#ffffff');
        tri([14, 2, 6, 11, 9, 0], '#ffffff');
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(3, 1, 10, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
        ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(3, 11, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'gensan') {
        ctx.fillStyle = _humanGrad(ctx, 'gensanT', 1, 9, '#ffffff', '#d4d4d8');
        ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(3, 9, 15, 2); ctx.lineTo(13, 7); ctx.quadraticCurveTo(3, 13, -8, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (id === 'totonoi') {
        tri([-10, 2, 1, 11, -3, 0], '#7f1d1d');
        tri([15, 2, 5, 11, 9, 0], '#7f1d1d');
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-8, 3); ctx.lineTo(0, 10); ctx.moveTo(13, 3); ctx.lineTo(6, 10); ctx.stroke();
    } else if (id === 'ume') {
        ctx.fillStyle = _humanGrad(ctx, 'umeS', 1, 10, '#c4b5fd', '#7c3aed');
        ctx.beginPath(); ctx.moveTo(-11, 1);
        for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-11 + i * 5.6 + 2.8, 11, -11 + (i + 1) * 5.6, 1);
        ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (id === 'father') {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(-1, 3, 8, 6); ctx.strokeRect(-1, 3, 8, 6);
        ctx.fillStyle = '#111827'; ctx.fillRect(-9, 8, 24, 3);
    }
    ctx.restore();
}
function drawHumanFaceStateExpression(ctx, id, fs) {
    const P = HUMAN_FACE_PROFILES[id];
    if (!P || !fs || (fs !== 'hit' && fs !== 'heavyHit' && fs !== 'down' && fs !== 'ko' && fs !== 'win' && fs !== 'guard')) return;
    const ey = P.ey;
    ctx.save();
    ctx.lineCap = 'round';
    P.eyes.forEach(function (ex, i) {
        const rx = P.rx[i], ry = P.ry;
        const dir = (i === 0 && P.eyes.length > 1) ? 1 : -1;
        if (fs === 'guard') {
            ctx.fillStyle = P.skin;
            ctx.beginPath(); ctx.ellipse(ex, ey - ry * 0.45, rx, ry * 0.55, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(ex - rx, ey + 0.2); ctx.lineTo(ex + rx, ey + 0.2); ctx.stroke();
            return;
        }
        ctx.fillStyle = P.skin;
        ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.7;
        ctx.beginPath();
        if (fs === 'hit') {
            ctx.moveTo(ex - 3 * dir, ey - 3); ctx.lineTo(ex + 2 * dir, ey); ctx.lineTo(ex - 3 * dir, ey + 3);
            ctx.stroke();
        } else if (fs === 'heavyHit') {
            ctx.fillStyle = '#ffffff';
            ctx.arc(ex, ey, Math.min(rx, ry + 0.4), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.fillStyle = '#0f172a'; ctx.arc(ex + 0.3, ey, 0.9, 0, Math.PI * 2); ctx.fill();
        } else if (fs === 'win') {
            ctx.arc(ex, ey + 1.2, Math.min(rx, 3.6), Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        } else {
            ctx.moveTo(ex - Math.min(rx, 3.8), ey - 0.5);
            ctx.quadraticCurveTo(ex, ey + 2.6, ex + Math.min(rx, 3.8), ey - 0.5); ctx.stroke();
        }
    });
    ctx.restore();
}
function drawHumanHeadEnhancement(ctx, x, y, scale, faceState, id) {
    if (!HUMAN_FACE_PROFILES[id]) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.save();
    ctx.translate(0, Math.max(0, HUMAN_FACE_PROFILES[id].chin - 1));
    drawHumanNeckAccent(ctx, id);
    ctx.restore();
    drawHumanFaceStateExpression(ctx, id, faceState);
    ctx.restore();
}



// Phase 3 FX for mech / inorganic / boss styles. Pure effects: NO eyes / mouth / lamps / LCD here.
function drawBossMechFx(ctx, id, st, fs, isLowHp, t) {
    const T = Math.floor(t);
    const loop = (i, n, per) => ((t * 0.7 + i * per) % n) / n;
    const hurt = (fs === 'hit' || fs === 'heavyHit');
    const dead = (fs === 'down' || fs === 'ko');
    const rage = (fs === 'attack' || fs === 'special');
    const puff = (px, py, r, col, a) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
    const spark = (px, py, dx, dy, col) => { ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + dx, py + dy); ctx.stroke(); };
    if (st === 'dragon') {
        const isBodyRender = !!_activeHeadExprCtx;
        const isBreathActive = !!(_activeHeadExprCtx && _activeHeadExprCtx.isDragonBreath);
        if (!rage && !hurt && !dead) {
            for (let i = 0; i < 3; i++) { const a = loop(i, 18, 6); puff(33 + a * 10, -27 - a * 20, 2 + a * 5, '#27272a', (1 - a) * 0.4); }
            for (let i = 0; i < 2; i++) { const a = loop(i, 10, 4); puff(35 + a * 8, -28 - a * 14, 1.1, '#fb923c', 1 - a); }
        }
        if (rage) {
            // 口内のマグマ発光（別方向へ伸びる巨大な第2の炎柱は描かない）
            puff(18, -10, isBreathActive ? 7.5 : 5.5, isBreathActive ? '#fef08a' : '#fb923c', isBreathActive ? 0.46 : 0.36);
            if (isBreathActive) {
                // ブレス本演出中：傾いた頭部の口元 (+x = ブレス方向) に沿った微細な火の粉・熱気のみ
                for (let i = 0; i < 3; i++) {
                    const a = loop(i, 9, 2.7);
                    spark(30 + a * 10, -6 + (i - 1) * 3.2, 4.5, (i - 1) * 0.7, i % 2 ? '#fef08a' : '#fb923c');
                }
            } else if (!isBodyRender) {
                // HUDポートレート／カットイン単体描画時：枠内に収まる口元の小火粉
                for (let i = 0; i < 4; i++) {
                    const a = loop(i, 10, 2.2);
                    puff(32 + a * 10, -10 + Math.sin(i * 2.1 + t) * 2.5 * a, 1.4 + a * 1.2, i % 2 ? '#fde047' : '#f97316', (1 - a) * 0.8);
                }
            } else {
                // 通常の近接攻撃（噛みつき・鉤爪等）やブレス溜め中：小さな火の粉のみに抑えブレス時と明確に差別化
                for (let i = 0; i < 2; i++) {
                    const a = loop(i, 10, 4.1);
                    puff(32 + a * 6, -10 + (i ? 2 : -2), 1.3, '#fde047', (1 - a) * 0.75);
                }
            }
        }
        if (fs === 'guard') { for (let i = 0; i < 4; i++) { if ((T + i) % 3 === 0) spark(-6 + i * 6, -34 + (i % 2) * 5, 4, -3, '#fde047'); } }
        if (hurt) {
            for (let i = 0; i < 7; i++) { const a = loop(i, 14, 2); const px = -16 - a * 34, py = -28 - a * 8 + a * a * 20;
                if (i % 3 === 0) { ctx.globalAlpha = 1 - a; ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 4, py + 1); ctx.lineTo(px + 1, py + 4); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
                else if (i % 3 === 1) spark(px, py, -4, 1.5, '#fde047'); else puff(px, py - 4, 3 + a * 3, '#18181b', (1 - a) * 0.5); }
        }
        if (dead) { for (let i = 0; i < 4; i++) { const a = loop(i, 20, 5); puff(8 + i * 3, -38 - a * 26, 3 + a * 6, '#3f3f46', (1 - a) * 0.5); } }
        if (isLowHp) {
            ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t * 0.4); ctx.fillStyle = _cGrad(ctx, 'dragonRage', 'r', [10, -22, 4, 10, -22, 46], [[0, 'rgba(255,120,30,0.9)'], [1, 'rgba(255,40,0,0)']]);
            ctx.beginPath(); ctx.arc(10, -22, 46, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, -36); ctx.lineTo(0, -30); ctx.lineTo(-3, -24); ctx.moveTo(18, -33); ctx.lineTo(22, -28); ctx.stroke();
            if (!isBreathActive) {
                for (let i = 0; i < 3; i++) { const a = loop(i, 9, 3); puff(36 + a * 5, -14 - a * 14, 2.2, '#f97316', 1 - a); }
            }
        }
    } else if (st === 'demon') {
        if (!hurt && !dead && !rage) { for (let i = 0; i < 4; i++) { const a = loop(i, 16, 4); puff(-14 - i * 4 + Math.sin(t * 0.2 + i) * 3, -20 - a * 40, 3 + a * 4, '#1c1020', (1 - a) * 0.6); if (i % 2) puff(-10 + i * 5, -30 - a * 36, 1, '#ef4444', 1 - a); } }
        if (rage) {
            ctx.strokeStyle = 'rgba(248,113,113,0.95)'; ctx.lineWidth = 1.5;
            for (let b = 0; b < 3; b++) { if ((T + b) % 2) continue; ctx.beginPath(); let px = -30 + b * 30, py = -64; ctx.moveTo(px, py); for (let k = 1; k < 5; k++) { px += ((b * 7 + k * 5 + T) % 9) - 4; py += 9; ctx.lineTo(px, py); } ctx.stroke(); }
        }
        if (fs === 'guard') {
            ctx.strokeStyle = 'rgba(167,139,250,0.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(8, -26, 36, 44, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(239,68,68,0.7)'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + t * 0.05; ctx.moveTo(8 + Math.cos(a) * 30, -26 + Math.sin(a) * 37); ctx.lineTo(8 + Math.cos(a + 0.4) * 36, -26 + Math.sin(a + 0.4) * 44); } ctx.stroke();
        }
        if (hurt) { for (let i = 0; i < 8; i++) { const a = loop(i, 12, 1.7); const px = -14 - a * 34, py = -30 + Math.sin(i * 3) * 10 + a * 12; if (i % 2) spark(px, py, -5, 1, '#fef08a'); else puff(px, py, 2.4, '#7c3aed', 1 - a); } }
        if (dead || isLowHp) {
            ctx.strokeStyle = dead ? 'rgba(220,38,38,0.9)' : 'rgba(239,68,68,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath();
            ctx.moveTo(-10, -62); ctx.lineTo(-5, -53); ctx.lineTo(-9, -46); ctx.lineTo(-4, -40);
            ctx.moveTo(30, -70); ctx.lineTo(33, -60); ctx.lineTo(28, -54);
            ctx.moveTo(-16, -34); ctx.lineTo(-11, -28);
            ctx.stroke();
        }
        if (dead) { for (let i = 0; i < 5; i++) { const a = loop(i, 22, 4); puff(-6 + i * 5, -40 - a * 34, 4 + a * 7, '#1c1020', (1 - a) * 0.5); } }
        if (isLowHp) {
            ctx.globalAlpha = 0.4 + 0.25 * Math.sin(t * 0.5); ctx.fillStyle = _cGrad(ctx, 'maouRage', 'r', [0, -30, 8, 0, -30, 70], [[0, 'rgba(239,68,68,0.8)'], [1, 'rgba(127,29,29,0)']]);
            ctx.beginPath(); ctx.arc(0, -30, 70, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        }
    } else if (st === 'signal') {
        if (hurt) { for (let i = 0; i < 5; i++) { if ((T + i) % 2) continue; spark(2 + (i - 2) * 7, -40 + (i % 3) * 15, (i % 2 ? 6 : -6), -4, '#fde047'); } }
        if (dead) { for (let i = 0; i < 4; i++) { const a = loop(i, 20, 5); puff(-2 + i * 3, -52 - a * 30, 3 + a * 6, '#27272a', (1 - a) * 0.6); } }
        if (isLowHp && (T % 6) < 2) spark(-12, -45, 7, 5, '#fde047');
    } else if (st === 'slot') {
        if (hurt) { for (let i = 0; i < 6; i++) { const a = loop(i, 14, 2.2); const px = -18 - a * 34, py = -30 - a * 14 + a * a * 30; puff(px, py, 2.6, '#facc15', 1 - a); spark(px - 1, py, 2, 0, '#fff7ed'); } }
        if (dead || isLowHp) { ctx.strokeStyle = 'rgba(248,250,252,0.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(-4, -26); ctx.lineTo(-9, -18); ctx.lineTo(2, -10); ctx.moveTo(10, -34); ctx.lineTo(14, -22); ctx.stroke(); }
        if (rage && (T % 4) < 2) { spark(-24, -48, -5, -4, '#fef08a'); spark(24, -48, 5, -4, '#fef08a'); }
        if (dead) { for (let i = 0; i < 3; i++) { const a = loop(i, 18, 6); puff(i * 6 - 6, -48 - a * 24, 3 + a * 5, '#3f3f46', (1 - a) * 0.5); } }
    } else if (st === 'vend') {
        if (hurt) { for (let i = 0; i < 6; i++) { const a = loop(i, 14, 2); const px = -14 - a * 34, py = -28 - a * 10 + a * a * 28; if (i % 2) puff(px, py, 2.2, '#fde047', 1 - a); else { ctx.globalAlpha = 1 - a; ctx.fillStyle = '#38bdf8'; ctx.fillRect(px, py, 4, 6); ctx.globalAlpha = 1; } } }
        if (dead) { for (let i = 0; i < 4; i++) { const a = loop(i, 20, 5); puff(-4 + i * 4, -50 - a * 28, 3 + a * 6, '#3f3f46', (1 - a) * 0.5); if ((T + i) % 5 === 0) spark(i * 6 - 8, -40, 5, -3, '#fde047'); } }
        if (isLowHp && (T % 7) < 2) spark(-10, -30, 8, 4, '#fde047');
    } else if (st === 'time') {
        if (hurt) { const a = (t * 0.4) % 1; ctx.globalAlpha = (1 - a) * 0.8; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -24, 14 + a * 30, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
        if (dead || isLowHp) { ctx.strokeStyle = 'rgba(253,230,138,0.9)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-12, -38); ctx.lineTo(-4, -28); ctx.lineTo(-10, -20); ctx.lineTo(0, -10); ctx.moveTo(12, -36); ctx.lineTo(8, -26); ctx.stroke(); }
        if (isLowHp && (T % 5) < 2) { ctx.strokeStyle = 'rgba(34,211,238,0.7)'; ctx.beginPath(); ctx.moveTo(-18, -30 + (T % 9)); ctx.lineTo(18, -30 + (T % 9)); ctx.stroke(); }
    } else if (st === 'orb') {
        if (fs === 'heavyHit') { const a = (t * 0.35) % 1; ctx.globalAlpha = (1 - a); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -24, 20 + a * 26, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
        if (dead) { for (let i = 0; i < 4; i++) { const a = loop(i, 18, 4.5); puff(-6 + i * 4, -30 - a * 26, 3 + a * 5, '#52525b', (1 - a) * 0.45); } }
        if (isLowHp && (T % 4) < 2) { ctx.strokeStyle = 'rgba(248,250,252,0.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(0, -24, 30, 0, Math.PI * 2); ctx.stroke(); }
    } else if (st === 'armor') {
        if (hurt) { for (let i = 0; i < 6; i++) { const a = loop(i, 12, 1.6); spark(-14 - a * 30, -30 + Math.sin(i * 2.3) * 12, -5, 1.5, '#fef08a'); } }
        if (dead || isLowHp) { ctx.strokeStyle = 'rgba(15,23,42,0.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-10, -44); ctx.lineTo(-4, -36); ctx.lineTo(-9, -28); ctx.moveTo(12, -40); ctx.lineTo(8, -32); ctx.stroke(); }
    }
}

// Non-face reaction FX for creatures (never draws eyes / mouth / jaw: those live in each head function).
function drawCreatureReactionFx(ctx, id, fs, isLowHp, t) {
    const st = CREATURE_STYLE[id];
    if (!st) return;
    ctx.save();
    ctx.lineCap = 'round';
    if (st === 'dragon' || st === 'demon' || st === 'signal' || st === 'slot' || st === 'vend' || st === 'time' || st === 'orb' || st === 'armor') {
        drawBossMechFx(ctx, id, st, fs, isLowHp, t);
        ctx.restore();
        return;
    }
    if (fs === 'heavyHit') {
        for (let i = 0; i < 6; i++) {
            const age = ((t * 0.7 + i * 3.1) % 16) / 16;
            const px = -16 - age * 30 - i * 2.5, py = -34 - age * 12 * ((i % 2) ? 1 : -0.4) + age * age * 26;
            ctx.globalAlpha = 1 - age;
            if (st === 'bone') { ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 3.2, py + 1.2); ctx.lineTo(px + 0.6, py + 3.4); ctx.closePath(); ctx.fill(); }
            else if (st === 'slime') { ctx.fillStyle = (i % 2) ? 'rgba(163,230,53,0.9)' : 'rgba(190,242,100,0.55)'; ctx.beginPath(); ctx.arc(px, py, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.7; ctx.stroke(); }
            else if (st === 'feather') { ctx.fillStyle = (i % 2) ? '#fef3c7' : '#f59e0b'; ctx.save(); ctx.translate(px, py); ctx.rotate(age * 5 + i); ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 1.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
            else if (st === 'glitch' || st === 'xray') { ctx.fillStyle = (i % 2) ? 'rgba(34,211,238,0.85)' : 'rgba(244,114,182,0.8)'; ctx.fillRect(px, py, 5 + (i % 3) * 3, 1.6); }
            else { ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.ellipse(px, py, 1.6, 2.4, 0.4, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
    }
    if (st === 'glitch' || st === 'xray') {
        if (fs === 'hit' || fs === 'heavyHit') {
            const on = (Math.floor(t) % 4) < 2;
            if (on) {
                ctx.fillStyle = 'rgba(34,211,238,0.35)'; ctx.fillRect(-20, -38 + (t % 7), 40, 3);
                ctx.fillStyle = 'rgba(244,114,182,0.35)'; ctx.fillRect(-18, -22 - (t % 5), 40, 3);
            }
        }
    }
    if (isLowHp) {
        ctx.strokeStyle = (st === 'slime') ? 'rgba(132,204,22,0.85)' : (st === 'glitch' || st === 'xray') ? 'rgba(34,211,238,0.8)' : (st === 'bone') ? 'rgba(30,41,59,0.9)' : 'rgba(120,53,15,0.8)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        if (st === 'bone') { ctx.moveTo(-8, -44); ctx.lineTo(-4, -37); ctx.lineTo(-8, -32); ctx.lineTo(-5, -27); ctx.moveTo(11, -40); ctx.lineTo(8, -35); ctx.lineTo(12, -31); }
        else if (st === 'slime') { ctx.moveTo(-10, -30); ctx.lineTo(-10, -22 + Math.sin(t * 0.2) * 2); ctx.moveTo(8, -34); ctx.lineTo(8, -25 + Math.sin(t * 0.25) * 2); ctx.moveTo(14, -20); ctx.lineTo(14, -13); }
        else if (st === 'glitch' || st === 'xray') { const o = (Math.floor(t) % 6) * 1.5; ctx.moveTo(-18, -40 + o); ctx.lineTo(18, -40 + o); ctx.moveTo(-16, -26 - o); ctx.lineTo(16, -26 - o); }
        else { ctx.moveTo(-15, -22); ctx.lineTo(-7, -17); ctx.moveTo(-15, -17); ctx.lineTo(-9, -13); ctx.moveTo(-16, -44); ctx.lineTo(-24, -47); ctx.moveTo(15, -46); ctx.lineTo(22, -50); }
        ctx.stroke();
        if (st === 'beast' || st === 'feather') { ctx.fillStyle = 'rgba(224,242,254,0.9)'; ctx.beginPath(); ctx.ellipse(-13, -34, 1.3, 2.1, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
}
function applyCreatureReactionTransform(ctx, fighter, fs, bossScale) {
    const st = CREATURE_STYLE[fighter.id];
    if (!st) return;
    const t = fighter.animTime || 0;
    const hurt = (fs === 'hit' || fs === 'heavyHit');
    if (st === 'slime' && hurt) {
        const k = Math.sin(t * 1.7) * (fs === 'heavyHit' ? 0.11 : 0.07);
        ctx.translate(0, -70 * bossScale); ctx.scale(1 + k, 1 - k); ctx.translate(0, 70 * bossScale);
    } else if ((st === 'glitch' || st === 'xray') && hurt) {
        if (Math.floor(t) % 6 < 2) ctx.translate((Math.floor(t) % 3 - 1) * 4, 0);
        ctx.globalAlpha *= (Math.floor(t) % 4 < 2) ? 0.55 : 0.95;
    } else if ((st === 'glitch' || st === 'xray') && (fs === 'ko' || fs === 'down')) {
        ctx.globalAlpha *= Math.max(0.3, 0.6 + 0.2 * Math.sin(t * 0.35));
    } else if ((st === 'signal' || st === 'vend' || st === 'slot') && hurt) {
        ctx.translate(Math.sin(t * 3.2) * 2.2, 0);
    } else if (st === 'time' && hurt) {
        ctx.globalAlpha *= (Math.floor(t) % 4 < 2) ? 0.6 : 0.95;
    } else if ((st === 'time' || st === 'orb') && (fs === 'ko' || fs === 'down')) {
        ctx.globalAlpha *= Math.max(0.35, 0.65 + 0.15 * Math.sin(t * 0.3));
    } else if (st === 'bone' && fs === 'heavyHit') {
        ctx.translate(Math.sin(t * 2.2) * 1.8, 0);
    }
}
function creatureSprayColors(id) {
    const st = CREATURE_STYLE[id];
    if (st === 'slime') return ['#bef264', '#84cc16'];
    if (st === 'feather') return ['#fef3c7', '#f59e0b'];
    if (st === 'glitch' || st === 'xray') return ['#67e8f9', '#f472b6'];
    if (st === 'bone') return ['#f8fafc', '#cbd5e1'];
    if (st === 'dragon') return ['#fde047', '#7f1d1d'];
    if (st === 'demon') return ['#a78bfa', '#fef08a'];
    if (st === 'slot') return ['#facc15', '#fff7ed'];
    if (st === 'signal' || st === 'armor') return ['#fde047', '#e5e7eb'];
    return ['#ffffff', '#bae6fd'];
}

function applyActiveHeadOverlayIfNeeded(ctx) {
    if (_inRealisticHeadDispatch || !_activeHeadExprCtx) return;
    drawHumanHeadEnhancement(ctx, 0, 0, 1, _activeHeadExprCtx.faceState, _activeHeadExprCtx.id);
    drawUniversalFaceStateOverlay(ctx, 0, 0, 1, _activeHeadExprCtx.faceState, _activeHeadExprCtx.isLowHp, _activeHeadExprCtx.id);
}

// AIKI専用：腫れレベルに応じた目のサイズ・外側押し出し・左右非重複レイアウト計算
function computeAikiEyeLayout(swellLv = 0, faceState = 'normal') {
    const lv = Math.max(0, Math.min(4, Math.floor(swellLv || 0)));
    const faceLeftX = -18.0;
    const faceRightX = 20.0;
    const headRx = 19.0;
    const headRy = 27.0;
    const midX = 2.6;
    const eyeY = -25.0;

    // Lv.0: 重めの前髪下の極細目 -> Lv.4: 輪郭左右へ大きく張り出す金魚の出目金MAX
    const sizes = [
        { rx: 3.1,  ry: 1.50, lidPad: 0.0, pupilR: 1.18, pushOut: 0.0,  strokeW: 1.4 },
        { rx: 4.4,  ry: 2.95, lidPad: 1.2, pupilR: 1.48, pushOut: 2.0,  strokeW: 1.5 },
        { rx: 6.1,  ry: 5.15, lidPad: 1.8, pupilR: 1.88, pushOut: 4.5,  strokeW: 1.6 },
        { rx: 8.6,  ry: 7.90, lidPad: 2.3, pupilR: 2.25, pushOut: 8.6,  strokeW: 2.0 },
        { rx: 11.4, ry: 10.5, lidPad: 2.8, pupilR: 2.65, pushOut: 12.8, strokeW: 2.2 }
    ];
    const sz = sizes[lv];
    const isClosed = (faceState === 'ko' || faceState === 'down' || (faceState === 'hit' && lv <= 1));
    const openScaleX = isClosed ? 1.0 : (faceState === 'heavyHit' ? 1.10 : (faceState === 'guard' ? 0.78 : 1.0));
    const openScaleY = isClosed ? (lv >= 2 ? 0.90 : 0.45) : (faceState === 'heavyHit' ? 1.12 : (faceState === 'guard' ? 0.54 : 1.0));

    const leftScleraRx = sz.rx * 0.95 * openScaleX;
    const leftScleraRy = sz.ry * openScaleY;
    const rightScleraRx = sz.rx * 1.03 * openScaleX;
    const rightScleraRy = sz.ry * openScaleY;

    const leftLidRx = leftScleraRx + sz.lidPad;
    const leftLidRy = leftScleraRy + sz.lidPad * 0.92;
    const rightLidRx = rightScleraRx + sz.lidPad;
    const rightLidRy = rightScleraRy + sz.lidPad * 0.92;

    const strokeHalf = sz.strokeW * 0.5 + (lv >= 1 ? 0.6 : 0);
    const leftOuterRx = leftLidRx + strokeHalf;
    const rightOuterRx = rightLidRx + strokeHalf;

    let leftCx = (midX - 8.4) - sz.pushOut;
    let rightCx = (midX + 8.2) + sz.pushOut * 1.04;
    const minGap = Math.max(3.4, headRx * 0.16);

    // 鼻筋（midX ± minGap * 0.5）を越えて中央側へ絶対に入らないクランプ
    if (leftCx + leftOuterRx > midX - minGap * 0.5) {
        leftCx = midX - minGap * 0.5 - leftOuterRx;
    }
    if (rightCx - rightOuterRx < midX + minGap * 0.5) {
        rightCx = midX + minGap * 0.5 + rightOuterRx;
    }
    const reqDist = leftOuterRx + rightOuterRx + minGap;
    if (rightCx - leftCx < reqDist) {
        const extra = (reqDist - (rightCx - leftCx)) * 0.5;
        leftCx -= extra;
        rightCx += extra;
    }

    return {
        lv, eyeY, midX, headRx, headRy, faceLeftX, faceRightX, minGap, isClosed,
        pupilR: sz.pupilR,
        strokeW: sz.strokeW,
        lidPad: sz.lidPad,
        left: {
            cx: leftCx, scleraRx: leftScleraRx, scleraRy: leftScleraRy,
            lidRx: leftLidRx, lidRy: leftLidRy, outerRx: leftOuterRx, isLeft: true
        },
        right: {
            cx: rightCx, scleraRx: rightScleraRx, scleraRy: rightScleraRy,
            lidRx: rightLidRx, lidRy: rightLidRy, outerRx: rightOuterRx, isLeft: false
        }
    };
}

// Dedicated AIKI head & portrait renderer (Single Source of Truth + 5-stage non-overlapping eye swell)
function drawAikiHead(ctx, x, y, scale = 1, faceState = 'normal', isLowHp = false, swellLv = 0, hairSway = 0, isSuperLaser = false) {
    const lv = Math.max(0, Math.min(4, Math.floor(swellLv || 0)));
    const sway = Math.max(-0.4, Math.min(0.4, hairSway || 0));
    const layout = computeAikiEyeLayout(lv, faceState);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 0. 首（ジャケット襟元へ自然に接続）
    const neckGrad = _cGrad(ctx, 'aiki_neck_grad', 'linear', [-9, 0, 10, 17], [
        [0, '#b87c58'],
        [0.45, '#efc19e'],
        [1, '#d39772']
    ]);
    ctx.fillStyle = neckGrad;
    ctx.strokeStyle = '#6c422a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8.4, -1);
    ctx.lineTo(9.4, -1);
    ctx.lineTo(10.2, 17);
    ctx.lineTo(-9.2, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 1. 後ろ髪（首・襟足のベース）
    ctx.save();
    ctx.rotate(sway * 0.25);
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-21, -24);
    ctx.quadraticCurveTo(-23, -49, -1, -55);
    ctx.quadraticCurveTo(22, -52, 22, -23);
    ctx.lineTo(18, -6);
    ctx.quadraticCurveTo(9, -12, -4, -11);
    ctx.quadraticCurveTo(-18, -9, -21, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. 耳（Lv3以上では飛び出した左目の奥へ自然に収める）
    ctx.fillStyle = '#e7b591';
    ctx.strokeStyle = '#7c4e32';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(lv >= 3 ? -17.5 : -19.2, -20.5, 3.5, 5.4, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. 小顔・端正なアイドル輪郭（顎ライン）
    const skinGrad = _cGrad(ctx, 'aiki_skin_grad', 'linear', [-18, -48, 20, 6], [
        [0, '#fae0cb'],
        [0.55, '#efc19e'],
        [1, '#d39772']
    ]);
    ctx.fillStyle = skinGrad;
    ctx.strokeStyle = '#6c422a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-18.0, -35);
    ctx.quadraticCurveTo(-19.0, -49, 1.0, -50);
    ctx.quadraticCurveTo(20.0, -49, 20.0, -33);
    ctx.lineTo(19.0, -16);
    ctx.quadraticCurveTo(17.5, -2, 4.5, 5.5);
    ctx.quadraticCurveTo(-8.5, 4.5, -16.5, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 頬のわずかな陰影・腫れLv2以上でのうっすら赤み（下頬配置で目と被らない）
    if (lv >= 2) {
        ctx.fillStyle = `rgba(225, 29, 72, ${0.07 + lv * 0.03})`;
        ctx.beginPath();
        ctx.ellipse(-6.5, -12.5, 5.2, 2.8, 0, 0, Math.PI * 2);
        ctx.ellipse(12.2, -12.5, 5.2, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // 4. 鼻（1つのみ、Y = -23.0..-16.6 で口より確実に上）
    ctx.strokeStyle = '#8b5a3c';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3.4, -23.0);
    ctx.lineTo(5.6, -17.5);
    ctx.lineTo(3.0, -16.6);
    ctx.stroke();

    // 5. 口（1つのみ、Single Source of Truth、鼻の下 Y = -8.6）
    const mouthY = -8.6;
    ctx.save();
    if (faceState === 'heavyHit' || faceState === 'ko') {
        ctx.fillStyle = '#581c1c';
        ctx.strokeStyle = '#3f1d14';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(3.2, mouthY + 0.5, 5.2, 4.1, -0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-0.5, mouthY - 2.5, 7.2, 1.8);
    } else if (faceState === 'hit') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-2.8, mouthY);
        ctx.quadraticCurveTo(3.2, mouthY - 2.2, 9.0, mouthY + 0.6);
        ctx.quadraticCurveTo(3.2, mouthY + 3.0, -2.8, mouthY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else if (faceState === 'down') {
        ctx.fillStyle = '#7f1d1d';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(3.0, mouthY + 0.5, 3.6, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else if (faceState === 'guard') {
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2.5, mouthY);
        ctx.lineTo(8.6, mouthY - 0.5);
        ctx.stroke();
    } else if (faceState === 'attack' || faceState === 'special') {
        ctx.fillStyle = '#7c2d12';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(3.3, mouthY, 4.6, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0.0, mouthY - 2.2, 6.6, 1.5);
    } else if (faceState === 'win') {
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2.2, mouthY + 0.2);
        ctx.quadraticCurveTo(3.6, mouthY + 3.2, 9.4, mouthY - 1.4);
        ctx.stroke();
    } else {
        ctx.strokeStyle = '#5c3420';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-1.4, mouthY + 0.3);
        ctx.quadraticCurveTo(3.4, mouthY + 1.6, 8.0, mouthY - 0.5);
        ctx.stroke();
    }
    ctx.restore();

    // 両目ヘルパー（computeAikiEyeLayout により Lv.0..4 すべてで左右絶対非重複＆外向き張り出し）
    const drawEyePairAndBrows = () => {
        const eyeY = layout.eyeY;
        const eyeCoords = [layout.left, layout.right];
        const puffAlpha = [0, 0.44, 0.64, 0.82, 0.94][lv];

        for (let i = 0; i < eyeCoords.length; i++) {
            const eye = eyeCoords[i];
            const cx = eye.cx;
            const curRx = eye.scleraRx;
            const curRy = eye.scleraRy;

            // Lv.3〜4 出目金：こめかみ輪郭から外側へボコッとせり出す目袋の付け根（中央midXへは食い込まない）
            if (lv >= 3) {
                const templeX = eye.isLeft ? -14.5 : 16.5;
                const attachX = eye.isLeft
                    ? Math.min(cx + eye.lidRx * 0.45, -8.5)
                    : Math.max(cx - eye.lidRx * 0.45, 11.5);
                ctx.fillStyle = '#e49e89';
                ctx.strokeStyle = '#7c2d12';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(templeX, eyeY - curRy * 0.72);
                ctx.lineTo(attachX, eyeY - eye.lidRy * 0.82);
                ctx.lineTo(attachX, eyeY + eye.lidRy * 0.82);
                ctx.lineTo(templeX, eyeY + curRy * 0.72);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            // まぶたの赤い腫れ輪郭（半径は厳密に lidRx / lidRy に収める）
            if (lv >= 1) {
                const swellGrad = _cGrad(ctx, `aiki_puff_${lv}_${eye.isLeft ? 'L' : 'R'}`, 'radial', [cx, eyeY, Math.max(1, curRx * 0.35), cx, eyeY, eye.lidRx], [
                    [0, `rgba(244, 63, 94, ${puffAlpha})`],
                    [0.72, `rgba(225, 29, 72, ${puffAlpha * 0.78})`],
                    [1, `rgba(190, 18, 60, ${puffAlpha * 0.35})`]
                ]);
                ctx.fillStyle = swellGrad;
                ctx.beginPath();
                ctx.ellipse(cx, eyeY, eye.lidRx, eye.lidRy, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            if (layout.isClosed) {
                if (lv >= 2) {
                    ctx.fillStyle = '#f1a59b';
                    ctx.strokeStyle = '#7f1d1d';
                    ctx.lineWidth = layout.strokeW;
                    ctx.beginPath();
                    ctx.ellipse(cx, eyeY, curRx, curRy, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();

                    ctx.strokeStyle = '#27130d';
                    ctx.lineWidth = 2.0;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    if (faceState === 'ko') {
                        ctx.moveTo(cx - curRx * 0.45, eyeY - curRy * 0.35);
                        ctx.lineTo(cx + curRx * 0.45, eyeY + curRy * 0.35);
                        ctx.moveTo(cx + curRx * 0.45, eyeY - curRy * 0.35);
                        ctx.lineTo(cx - curRx * 0.45, eyeY + curRy * 0.35);
                    } else {
                        ctx.moveTo(cx - curRx * 0.52, eyeY - curRy * 0.24);
                        ctx.quadraticCurveTo(cx, eyeY + curRy * 0.35, cx + curRx * 0.52, eyeY - curRy * 0.24);
                    }
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = '#18181b';
                    ctx.lineWidth = 1.9;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    if (faceState === 'ko') {
                        ctx.moveTo(cx - 2.6, eyeY - 2.0); ctx.lineTo(cx + 2.6, eyeY + 2.0);
                        ctx.moveTo(cx + 2.6, eyeY - 2.0); ctx.lineTo(cx - 2.6, eyeY + 2.0);
                    } else {
                        ctx.moveTo(cx - curRx, eyeY);
                        ctx.quadraticCurveTo(cx, eyeY + 2.4, cx + curRx, eyeY);
                    }
                    ctx.stroke();
                }
            } else {
                // 開眼：Lv.0 の細目〜Lv.4 の半球出目金
                if (lv >= 3) {
                    const orbGrad = _cGrad(ctx, `aiki_orb_${lv}_${eye.isLeft ? 'L' : 'R'}`, 'radial', [cx - curRx * 0.25, eyeY - curRy * 0.28, 1, cx, eyeY, curRx * 1.12], [
                        [0, '#ffffff'],
                        [0.62, '#fff1f2'],
                        [1, '#fecdd3']
                    ]);
                    ctx.fillStyle = orbGrad;
                } else {
                    ctx.fillStyle = '#ffffff';
                }
                ctx.strokeStyle = lv >= 2 ? '#881337' : '#27130d';
                ctx.lineWidth = layout.strokeW;
                ctx.beginPath();
                ctx.ellipse(cx, eyeY, curRx, curRy, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // 充血血管ライン（Lv.2〜4）
                if (lv >= 2) {
                    ctx.strokeStyle = `rgba(220, 38, 38, ${lv >= 4 ? 0.88 : 0.62})`;
                    ctx.lineWidth = lv >= 4 ? 1.25 : 0.9;
                    ctx.beginPath();
                    ctx.moveTo(cx - curRx * 0.85, eyeY - curRy * 0.14);
                    ctx.lineTo(cx - curRx * 0.42, eyeY - curRy * 0.04);
                    ctx.lineTo(cx - curRx * 0.60, eyeY + curRy * 0.22);
                    ctx.moveTo(cx + curRx * 0.84, eyeY + curRy * 0.12);
                    ctx.lineTo(cx + curRx * 0.44, eyeY + curRy * 0.05);
                    if (lv >= 3) {
                        ctx.moveTo(cx - curRx * 0.20, eyeY - curRy * 0.85);
                        ctx.lineTo(cx - curRx * 0.06, eyeY - curRy * 0.45);
                        ctx.moveTo(cx + curRx * 0.18, eyeY + curRy * 0.84);
                        ctx.lineTo(cx + curRx * 0.08, eyeY + curRy * 0.45);
                    }
                    ctx.stroke();
                }

                // 瞳・虹彩（Lv3-4 は外側やや前寄りの金魚視線、superLaser中は赤白発光コア）
                const pupilOffX = lv >= 3 ? (eye.isLeft ? -0.4 : 1.1) : 0.6;
                const pupilR = (faceState === 'heavyHit') ? Math.max(1.0, layout.pupilR * 0.55) : layout.pupilR;
                if (isSuperLaser) {
                    ctx.fillStyle = '#f43f5e';
                    ctx.beginPath();
                    ctx.arc(cx + pupilOffX, eyeY, Math.max(1.8, pupilR * 1.45), 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#fef9c3';
                    ctx.beginPath();
                    ctx.arc(cx + pupilOffX, eyeY, Math.max(1.1, pupilR * 0.78), 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillStyle = '#18181b';
                    ctx.beginPath();
                    ctx.ellipse(cx + pupilOffX, eyeY, pupilR, Math.min(curRy * 0.86, pupilR * (lv >= 3 ? 1.05 : 0.95)), 0, 0, Math.PI * 2);
                    ctx.fill();

                    // キャッチライト
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(cx + pupilOffX - pupilR * 0.35, eyeY - pupilR * 0.35, Math.max(0.75, pupilR * 0.42), 0, Math.PI * 2);
                    ctx.fill();
                    if (lv >= 3) {
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
                        ctx.beginPath();
                        ctx.ellipse(cx - curRx * 0.42, eyeY - curRy * 0.44, curRx * 0.21, curRy * 0.13, -0.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                // Lv.0 は細めのキレのある上まぶた強調
                if (lv === 0) {
                    ctx.strokeStyle = '#09090b';
                    ctx.lineWidth = 1.9;
                    ctx.beginPath();
                    ctx.moveTo(cx - curRx - 0.8, eyeY - 0.2);
                    ctx.quadraticCurveTo(cx, eyeY - curRy - 0.8, cx + curRx + 0.9, eyeY - 0.1);
                    ctx.stroke();
                }
            }
        }
    };

    // Lv.0〜2：重めマッシュ前髪の下から目が覗く
    if (lv <= 2) {
        drawEyePairAndBrows();
    }

    // 6. 額が隠れる重めの丸いマッシュヘア（前髪レイヤー）
    ctx.save();
    ctx.rotate(sway * 0.35);
    const hairGrad = _cGrad(ctx, 'aiki_mash_hair', 'linear', [-20, -56, 18, -16], [
        [0, '#27272a'],
        [0.45, '#18181b'],
        [1, '#09090b']
    ]);
    ctx.fillStyle = hairGrad;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -23);
    ctx.quadraticCurveTo(-24, -50, 0.5, -55);
    ctx.quadraticCurveTo(23, -52, 22, -28);
    if (lv >= 3) {
        // Lv.3〜4：出目金眼球の谷間（midX 付近）に重いセンター前髪が落ち、左右の目とは綺麗に分離
        ctx.quadraticCurveTo(15, -31, 8.2, -30);
        ctx.quadraticCurveTo(3.0, -21.5, -3.5, -30);
        ctx.quadraticCurveTo(-13, -31, -19.5, -19.5);
    } else if (lv === 2) {
        // Lv.2：大きく膨らみ始めた目の上縁をわずかに避けるマッシュライン
        ctx.quadraticCurveTo(15, -28.0, 8.5, -28.6);
        ctx.quadraticCurveTo(2.5, -26.2, -4.5, -28.6);
        ctx.quadraticCurveTo(-13.5, -27.2, -19.5, -19.5);
    } else {
        // Lv.0〜1：目元ギリギリまで覆う重めの前髪
        ctx.quadraticCurveTo(15, -24.5, 8.5, -25.8);
        ctx.quadraticCurveTo(2.5, -23.8, -4.5, -25.6);
        ctx.quadraticCurveTo(-13.5, -24.2, -19.5, -19.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // マッシュの丸みと自然な髪のツヤ（天使の輪）
    ctx.strokeStyle = 'rgba(161, 161, 170, 0.42)';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -43);
    ctx.quadraticCurveTo(0, -47.5, 13, -42);
    ctx.stroke();

    // 前髪の房ライン
    const tipY = lv >= 2 ? -28.5 : -25.5;
    ctx.strokeStyle = 'rgba(9, 9, 11, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-7, -38); ctx.quadraticCurveTo(-6, -32, -5.5, tipY);
    ctx.moveTo(1.5, -39); ctx.quadraticCurveTo(2.2, -31, 2.0, lv >= 3 ? -23.5 : (tipY + 1));
    ctx.moveTo(9.5, -38); ctx.quadraticCurveTo(10.5, -32, 10.5, tipY - 0.5);
    ctx.stroke();
    ctx.restore();

    // Lv.3〜4：前髪＆顔輪郭の左右外側へボコッと飛び出す出目金眼球を最前面に描画
    if (lv >= 3) {
        drawEyePairAndBrows();
    }

    // 7. 状態連動エフェクト（汗・ピンチ擦り傷・強被弾飛沫・KO暗影）
    if (isLowHp && faceState !== 'ko') {
        if (lv >= 3) {
            ctx.save();
            ctx.strokeStyle = 'rgba(115, 28, 20, 0.74)';
            ctx.lineWidth = 1.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-12, -11); ctx.lineTo(-7.5, -8.5);
            ctx.moveTo(-11, -8); ctx.lineTo(-7, -6);
            ctx.moveTo(10, -10.5); ctx.lineTo(14.5, -12.5);
            ctx.moveTo(11, -7.8); ctx.lineTo(14.5, -9.4);
            ctx.stroke();
            drawTempleSweatDrop(ctx, -14.0, -40.0, 0.98);
            drawTempleSweatDrop(ctx, -13.0, -6.5, 0.78);
            ctx.restore();
        } else {
            drawPinchCheekScratchesAndSweat(ctx);
        }
    } else if (faceState === 'guard' || faceState === 'hit') {
        drawTempleSweatDrop(ctx, lv >= 3 ? -14.0 : -14.8, lv >= 3 ? -40.0 : -28.0, 0.90);
    }
    if (faceState === 'heavyHit') {
        drawHeavyHitHeadSpray(ctx);
    }
    if (faceState === 'ko') {
        drawKoDarkFaceShadow(ctx, false);
    }
    if (faceState === 'win') {
        drawRyujiToothGlint(ctx, 11.2, -10.5, 0.85);
    }

    ctx.restore();
}

// Unified realistic head & portrait renderer for all 34 characters
function drawRealisticHead(ctx, id, x, y, scale = 1, isHit = false, exprOpts = null) {
    const ctxExpr = exprOpts || _activeHeadExprCtx || null;
    const faceState = (ctxExpr && ctxExpr.faceState)
        ? ctxExpr.faceState
        : (isHit ? 'hit' : 'normal');
    const isLowHp = !!(ctxExpr && ctxExpr.isLowHp);
    const isHurtLike = (faceState === 'hit' || faceState === 'heavyHit' || faceState === 'down' || faceState === 'ko' || isHit);
    const isAtkLike = (faceState === 'attack' || faceState === 'special' || faceState === 'win');

    if (id === SMILE_DUMMY_ID) {
        drawSmileDummyHead(
            ctx, x, y, scale, faceState,
            (ctxExpr && typeof ctxExpr.damageRatio === 'number') ? ctxExpr.damageRatio : 0,
            (ctxExpr && typeof ctxExpr.animTime === 'number') ? ctxExpr.animTime : 0
        );
        return;
    }

    if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(id)) {
        BABCharRegistry.renderFace(ctx, id, x, y, scale, faceState, isLowHp, ctxExpr);
        return;
    }

    if (id === 'aiki') {
        drawAikiHead(
            ctx, x, y, scale, faceState, isLowHp,
            (ctxExpr && typeof ctxExpr.eyeSwellLevel === 'number') ? ctxExpr.eyeSwellLevel : 0,
            (ctxExpr && typeof ctxExpr.hairSway === 'number') ? ctxExpr.hairSway : 0,
            !!(ctxExpr && ctxExpr.isSuperLaser)
        );
        return;
    }

    if (id !== 'ryuji' && id !== 'takeshi') {
        _inRealisticHeadDispatch = true;
        _dispatchFaceState = faceState;
        try {
            if (id === 'musashi')   { drawMusashiHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'father')    { drawFatherHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'matron')    { drawMatronHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'gensan')    { drawGensanHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'kraken')    { drawKrakenHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'drskull')   { drawDrSkullHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'totonoi')   { drawTotonoiHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'stretcher') { drawStretcherHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'roentgen')  { drawRoentgenHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'traffic')   { drawTrafficHead(ctx, x, y, scale, isHurtLike, isAtkLike, 'red'); }
            else if (id === 'slotjack')  { drawSlotJackHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'abyss')     { drawAbyssCore(ctx, x, y - 22 * scale, 28 * scale, frameCounter, isHurtLike, isAtkLike); }
            else if (id === 'helios')    { drawHeliosCore(ctx, x, y - 22 * scale, 28 * scale, frameCounter, isHurtLike, isAtkLike); }
            else if (id === 'phantom')   { drawPhantomHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'chronos')   { drawChronosDialHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'pulserobo') { drawPulseRoboHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'vending')   { drawVendingHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'doppel')    { drawDoppelHead(ctx, x, y, scale, isHurtLike, isAtkLike, false); }
            else if (id === 'gigapump')  { drawGigaPumpHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'venus')     { drawVenusPlanetCore(ctx, x, y - 22 * scale, 28 * scale, frameCounter, isHurtLike, isAtkLike); }
            else if (id === 'gallo')     { drawRoosterHead(ctx, x, y, scale, faceState === 'heavyHit' ? 0.95 : (isHurtLike ? 0.72 : 0.25)); }
            else if (id === 'sayuri')    { drawNurseHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'hanako')    { drawGhostHead(ctx, x, y, scale, isAtkLike || !isHurtLike, frameCounter); }
            else if (id === 'keita')     { drawCentaurHumanHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'ume')       { drawGrannyHead(ctx, x, y, scale, isHurtLike, faceState === 'heavyHit' ? 1.0 : (isHurtLike ? 0.6 : 0.35)); }
            else if (id === 'tyrant')    { drawTyrantHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'incho')     { drawInchoHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'baby')      { drawBabyZombieHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'dragon')    { drawDragonHead(ctx, x, y, scale, isHurtLike, faceState === 'heavyHit' ? 0.95 : (isAtkLike ? 0.75 : 0.25)); }
            else if (id === 'bacteria')  { drawBacteriaColonyHead(ctx, x, y, scale, isHurtLike, isAtkLike); }
            else if (id === 'maou')      { drawDemonBossHead(ctx, x, y, scale, isAtkLike); }
        } finally {
            _inRealisticHeadDispatch = false;
            _dispatchFaceState = null;
        }
        drawHumanHeadEnhancement(ctx, x, y, scale, faceState, id);
        drawUniversalFaceStateOverlay(ctx, x, y, scale, faceState, isLowHp, id);
        return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (faceState === 'heavyHit') {
        ctx.translate(-2.5, -2.5);
        ctx.rotate(-0.26);
    }

    if (id === 'ryuji') {
        const hairSway = (exprOpts && typeof exprOpts.hairSway === 'number') ? exprOpts.hairSway : 0;
        ctx.save();
        ctx.translate(-17, -18);
        ctx.rotate(hairSway);

        // Deep under-layer shadow lock behind neck
        ctx.fillStyle = '#090b0f';
        ctx.beginPath();
        ctx.moveTo(4, -6);
        ctx.bezierCurveTo(-10, -2, -22, 10, -19, 26);
        ctx.quadraticCurveTo(-13, 35, -7, 36);
        ctx.bezierCurveTo(-5, 22, 1, 10, 6, 4);
        ctx.closePath();
        ctx.fill();

        // Outer flowing wavy nape locks flaring toward shoulder
        ctx.fillStyle = '#14161a';
        ctx.beginPath();
        // Lock 1
        ctx.moveTo(0, -4);
        ctx.bezierCurveTo(-12, 2, -23, 12, -25.5, 25);
        ctx.quadraticCurveTo(-20.5, 23, -15, 16);
        ctx.quadraticCurveTo(-10, 8, -2, 2);
        // Lock 2
        ctx.moveTo(2, 0);
        ctx.bezierCurveTo(-8, 8, -19, 19, -22.5, 32.5);
        ctx.quadraticCurveTo(-15.5, 30, -11, 21);
        ctx.quadraticCurveTo(-6, 12, 2, 5);
        // Lock 3
        ctx.moveTo(3, 4);
        ctx.bezierCurveTo(-4, 14, -12, 25, -14.5, 35.5);
        ctx.quadraticCurveTo(-8.5, 33, -4, 21);
        ctx.quadraticCurveTo(0, 13, 5, 8);
        ctx.closePath();
        ctx.fill();

        // Neon alley specular strand highlights on flowing back hair
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.46)';
        ctx.lineWidth = 1.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -1); ctx.bezierCurveTo(-11, 6, -18, 15, -21.5, 23.5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(1, 3); ctx.bezierCurveTo(-6, 12, -14, 21, -18, 29.5);
        ctx.stroke();
        ctx.restore();
    }

    const isBodyNeck = !!(exprOpts && exprOpts.inBody && id === 'ryuji');
    if (isBodyNeck) {
        const bNeckGrad = ctx.createLinearGradient(0, -3, 2, 11);
        bNeckGrad.addColorStop(0, '#9e5f38');
        bNeckGrad.addColorStop(0.45, '#d5966a');
        bNeckGrad.addColorStop(1, '#e2a578');
        ctx.fillStyle = bNeckGrad;
        ctx.beginPath();
        ctx.moveTo(-11.2, -2);
        ctx.lineTo(11.8, -2);
        ctx.quadraticCurveTo(12.2, 6.5, 10.8, 10.2);
        ctx.quadraticCurveTo(2.0, 11.4, -10.2, 10.2);
        ctx.quadraticCurveTo(-11.8, 6.5, -11.2, -2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(84, 34, 12, 0.52)';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-9.0, -1); ctx.quadraticCurveTo(-4.2, 5.2, 0.8, 9.6);
        ctx.moveTo(10.0, -1); ctx.quadraticCurveTo(7.2, 5.2, 4.2, 9.6);
        ctx.stroke();
    } else {
        const neckGrad = ctx.createLinearGradient(-18, -5, 18, 30);
        neckGrad.addColorStop(0, '#a3663e');
        neckGrad.addColorStop(0.5, '#d2956b');
        neckGrad.addColorStop(1, '#7c4728');
        ctx.fillStyle = neckGrad;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(15, 0);
        ctx.lineTo(19, 28);
        ctx.lineTo(-18, 28);
        ctx.closePath();
        ctx.fill();
    }

    ctx.fillStyle = '#b87a52';
    ctx.beginPath();
    ctx.ellipse(-24, -18, 6, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();

    const faceGrad = ctx.createRadialGradient(6, -26, 4, 0, -20, 38);
    faceGrad.addColorStop(0, '#f3c39e');
    faceGrad.addColorStop(0.55, '#d4956a');
    faceGrad.addColorStop(0.88, '#a66840');
    faceGrad.addColorStop(1, '#6e3f20');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(-23, -36);
    ctx.quadraticCurveTo(-25, -55, 0, -56);
    ctx.quadraticCurveTo(25, -55, 25, -34);
    ctx.lineTo(23, -12);
    ctx.quadraticCurveTo(21, 3, 6, 9);
    ctx.lineTo(-4, 9);
    ctx.quadraticCurveTo(-20, 3, -23, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(62, 29, 12, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-6, -25, 8, 5, 0.1, 0, Math.PI * 2);
    ctx.ellipse(12, -25, 8, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(92, 45, 20, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -27);
    ctx.lineTo(8, -14);
    ctx.lineTo(2, -12);
    ctx.stroke();

    if (id === 'ryuji') {
        const fs = faceState;
        const glintAlpha = (!isHurtLike && exprOpts && typeof exprOpts.glintAlpha === 'number')
            ? Math.max(0, Math.min(1, exprOpts.glintAlpha))
            : 0;

        if (fs === 'heavyHit') {
            // Shocked wide-open eyes + shrunken pinpoint pupils + high brows
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(-6, -25.4, 5.4, 4.0, 0.08, 0, Math.PI * 2);
            ctx.ellipse(12, -25.4, 5.4, 4.0, -0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#180c06';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            ctx.fillStyle = 'rgba(62, 28, 12, 0.50)';
            ctx.beginPath();
            ctx.arc(-4.6, -25.4, 1.65, 0, Math.PI * 2);
            ctx.arc(12.8, -25.4, 1.65, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#090604';
            ctx.beginPath();
            ctx.arc(-4.6, -25.4, 0.95, 0, Math.PI * 2);
            ctx.arc(12.8, -25.4, 0.95, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#0a0d14';
            ctx.lineWidth = 3.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-16.2, -35.4); ctx.quadraticCurveTo(-8.5, -34.0, -1.2, -32.0);
            ctx.moveTo(21.2, -35.4); ctx.quadraticCurveTo(14.0, -34.0, 7.2, -32.0);
            ctx.stroke();

            // Wide-open jaw-dropped mouth ("ガツンと効いた" やられ顔)
            const traceShockMouth = (ins) => {
                ctx.beginPath();
                ctx.moveTo(-10.5 + ins, -7.2 + ins * 0.3);
                ctx.quadraticCurveTo(3.0, -9.8 + ins, 16.8 - ins, -7.2 + ins * 0.3);
                ctx.quadraticCurveTo(17.2 - ins * 0.8, 2.2 - ins, 12.0 - ins * 0.7, 4.8 - ins);
                ctx.quadraticCurveTo(3.0, 5.6 - ins, -5.8 + ins * 0.7, 4.8 - ins);
                ctx.quadraticCurveTo(-11.0 + ins * 0.8, 2.2 - ins, -10.5 + ins, -7.2 + ins * 0.3);
                ctx.closePath();
            };
            traceShockMouth(0);
            ctx.fillStyle = '#200408';
            ctx.fill();
            ctx.strokeStyle = '#3b0a10';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            ctx.save();
            traceShockMouth(1.0);
            ctx.clip();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-10, -9.4, 27, 3.2);
            ctx.fillRect(-9, 2.4, 25, 2.4);
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath();
            ctx.ellipse(3.0, 2.2, 8.2, 3.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(71, 85, 105, 0.58)';
            ctx.lineWidth = 0.65;
            ctx.beginPath();
            [-5.5, -1.5, 3.0, 7.5, 11.5].forEach(tx => {
                ctx.moveTo(tx, -9.4); ctx.lineTo(tx, -6.2);
                ctx.moveTo(tx, 2.4); ctx.lineTo(tx, 4.8);
            });
            ctx.stroke();
            ctx.restore();

            drawHeavyHitHeadSpray(ctx);
        } else if (fs === 'hit') {
            // Tightly squeezed-shut eyes + drooping outer brow tails + twisted asymmetrical grimace
            ctx.strokeStyle = '#120a06';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(-13.6, -27.0); ctx.lineTo(-3.2, -24.6); ctx.lineTo(-12.6, -21.6);
            ctx.moveTo(19.2, -27.0); ctx.lineTo(9.0, -24.6); ctx.lineTo(18.4, -21.6);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(68, 26, 12, 0.68)';
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(-11.8, -20.0); ctx.lineTo(-5.0, -21.8);
            ctx.moveTo(17.6, -20.0); ctx.lineTo(11.0, -21.8);
            ctx.stroke();

            // Outer brow tails pulled downward in pain (眉尻を下げて)
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(-16.4, -26.4); ctx.quadraticCurveTo(-8.8, -30.5, -1.2, -31.2);
            ctx.moveTo(21.4, -26.4); ctx.quadraticCurveTo(14.2, -30.5, 7.2, -31.2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(58, 20, 8, 0.85)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(1.5, -31.8); ctx.lineTo(1.8, -25.2);
            ctx.moveTo(4.5, -31.8); ctx.lineTo(4.2, -25.2);
            ctx.moveTo(1.0, -23.8); ctx.lineTo(5.0, -23.8);
            ctx.stroke();

            // Twisted grimace with clenched teeth
            const traceTwistMouth = (ins) => {
                ctx.beginPath();
                ctx.moveTo(-10.2 + ins, -1.4);
                ctx.bezierCurveTo(-4.0, -8.8 + ins, 4.0, -5.8 + ins, 15.6 - ins, -3.4);
                ctx.quadraticCurveTo(14.2 - ins, 0.8 - ins * 0.6, 5.2, -0.4 - ins * 0.4);
                ctx.quadraticCurveTo(-4.5, 2.2 - ins * 0.7, -10.2 + ins, -1.4);
                ctx.closePath();
            };
            traceTwistMouth(0);
            ctx.fillStyle = '#240609';
            ctx.fill();
            ctx.strokeStyle = '#3f0d12';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            traceTwistMouth(1.05);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();

            ctx.save();
            traceTwistMouth(1.05);
            ctx.clip();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(-9.5, -3.8);
            ctx.quadraticCurveTo(2.5, -5.2, 15.0, -2.2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(71, 85, 105, 0.68)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            [-5.0, -1.2, 2.8, 6.8, 10.6].forEach(tx => {
                ctx.moveTo(tx, -8.8); ctx.lineTo(tx, 2.0);
            });
            ctx.stroke();
            ctx.restore();
        } else if (fs === 'down' || fs === 'ko') {
            const isKo = (fs === 'ko');
            // Closed eyes (drooping/relaxed curved lids)
            ctx.strokeStyle = '#0c0604';
            ctx.lineWidth = isKo ? 2.2 : 2.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-11.4, -24.2); ctx.quadraticCurveTo(-6.0, -22.2, -1.0, -24.2);
            ctx.moveTo(7.0, -24.2); ctx.quadraticCurveTo(12.2, -22.2, 17.2, -24.2);
            ctx.stroke();

            ctx.strokeStyle = '#0a0d14';
            ctx.lineWidth = isKo ? 3.2 : 3.4;
            ctx.beginPath();
            if (isKo) {
                ctx.moveTo(-15.2, -28.2); ctx.quadraticCurveTo(-8.2, -30.0, -1.4, -29.2);
                ctx.moveTo(20.2, -28.2); ctx.quadraticCurveTo(13.8, -30.0, 7.2, -29.2);
            } else {
                // Furrowed brows while groggy/down (目を閉じて眉をひそめ)
                ctx.moveTo(-15.2, -28.6); ctx.quadraticCurveTo(-7.5, -31.2, -0.8, -27.0);
                ctx.moveTo(20.2, -28.6); ctx.quadraticCurveTo(13.5, -31.2, 6.8, -27.0);
            }
            ctx.stroke();

            if (!isKo) {
                ctx.strokeStyle = 'rgba(58, 20, 8, 0.72)';
                ctx.lineWidth = 1.15;
                ctx.beginPath();
                ctx.moveTo(1.6, -30.4); ctx.lineTo(1.9, -26.2);
                ctx.moveTo(4.4, -30.4); ctx.lineTo(4.1, -26.2);
                ctx.stroke();
            }

            // Half-open slack groggy mouth
            ctx.fillStyle = '#24060a';
            ctx.strokeStyle = '#3b0a10';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            if (isKo) {
                ctx.ellipse(2.6, -3.4, 8.2, 2.4, 0.04, 0, Math.PI * 2);
            } else {
                ctx.ellipse(2.8, -3.2, 9.6, 3.3, -0.04, 0, Math.PI * 2);
            }
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(-3.6, -5.6, 12.2, 1.45);

            if (isKo) {
                drawKoDarkFaceShadow(ctx, true);
            }
        } else if (fs === 'guard') {
            // Narrowed squinting eyes + tightly clenched teeth + temple sweat
            ctx.fillStyle = 'rgba(36, 14, 6, 0.50)';
            ctx.beginPath();
            ctx.ellipse(-6.5, -26.0, 8.2, 3.6, 0.16, 0, Math.PI * 2);
            ctx.ellipse(12.5, -26.0, 8.2, 3.6, -0.16, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(-6, -24.8, 4.5, 1.25, 0.12, 0, Math.PI * 2);
            ctx.ellipse(12, -24.8, 4.5, 1.25, -0.12, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#100805';
            ctx.beginPath();
            ctx.arc(-4.7, -24.8, 1.5, 0, Math.PI * 2);
            ctx.arc(12.7, -24.8, 1.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#07090e';
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-11.0, -26.2); ctx.lineTo(-1.2, -24.6);
            ctx.moveTo(17.0, -26.2); ctx.lineTo(7.2, -24.6);
            ctx.moveTo(-10.5, -23.5); ctx.lineTo(-1.6, -23.4);
            ctx.moveTo(16.5, -23.5); ctx.lineTo(7.6, -23.4);
            ctx.stroke();

            ctx.strokeStyle = '#0a0d14';
            ctx.lineWidth = 3.7;
            ctx.beginPath();
            ctx.moveTo(-16.5, -31.2); ctx.quadraticCurveTo(-8.2, -30.2, -0.5, -25.4);
            ctx.moveTo(21.5, -31.2); ctx.quadraticCurveTo(13.8, -30.2, 6.5, -25.4);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(48, 16, 6, 0.88)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(1.5, -31.6); ctx.lineTo(1.7, -25.0);
            ctx.moveTo(4.5, -31.6); ctx.lineTo(4.3, -25.0);
            ctx.stroke();

            // Tightly compressed gritted teeth
            ctx.fillStyle = '#180406';
            ctx.beginPath(); ctx.roundRect(-10.5, -7.2, 26.8, 5.8, 2.2); ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.roundRect(-9.2, -6.0, 24.2, 3.6, 1.5); ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(-9.0, -4.2); ctx.lineTo(14.8, -4.2);
            [-5.0, -1.0, 3.0, 7.0, 11.0].forEach(tx => {
                ctx.moveTo(tx, -6.0); ctx.lineTo(tx, -2.4);
            });
            ctx.stroke();

            drawTempleSweatDrop(ctx, -15.6, -29.8, 0.98);
        } else {
            // 'normal' | 'attack' | 'win'
            const isAtk = (fs === 'attack');
            const isWin = (fs === 'win');

            ctx.fillStyle = 'rgba(36, 14, 6, 0.50)';
            ctx.beginPath();
            ctx.ellipse(-6.5, -26.2, 8.4, 3.8, isAtk ? 0.28 : 0.22, 0, Math.PI * 2);
            ctx.ellipse(12.5, -26.2, 8.4, 3.8, isAtk ? -0.28 : -0.22, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(-6, -24.8, 4.7, isAtk ? 2.15 : 2.0, isAtk ? 0.18 : 0.15, 0, Math.PI * 2);
            ctx.ellipse(12, -24.8, 4.7, isAtk ? 2.15 : 2.0, isAtk ? -0.18 : -0.15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#100805';
            ctx.beginPath();
            ctx.arc(-4.7, -24.8, 2.05, 0, Math.PI * 2);
            ctx.arc(12.7, -24.8, 2.05, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(-5.3, -25.4, isAtk ? 0.90 : 0.75, 0, Math.PI * 2);
            ctx.arc(12.1, -25.4, isAtk ? 0.90 : 0.75, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#07090e';
            ctx.lineWidth = isAtk ? 2.6 : 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-11.2, -26.5); ctx.lineTo(-1.0, -24.4);
            ctx.moveTo(17.2, -26.5); ctx.lineTo(7.0, -24.4);
            ctx.stroke();

            // Sharply lowered inner eyebrows + 2 vertical glabella shadow furrows
            ctx.strokeStyle = '#0a0d14';
            ctx.lineWidth = isAtk ? 3.9 : 3.7;
            ctx.beginPath();
            ctx.moveTo(isAtk ? -17.4 : -16.8, isAtk ? -34.8 : (isWin ? -34.0 : -33.6));
            ctx.quadraticCurveTo(-8.2, -31.8, isAtk ? -0.2 : -0.4, isAtk ? -24.6 : -25.4);
            ctx.moveTo(isAtk ? 22.4 : 21.8, isAtk ? -34.8 : (isWin ? -34.0 : -33.6));
            ctx.quadraticCurveTo(13.8, -31.8, isAtk ? 6.2 : 6.4, isAtk ? -24.6 : -25.4);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(48, 16, 6, 0.90)';
            ctx.lineWidth = isAtk ? 1.6 : 1.45;
            ctx.beginPath();
            ctx.moveTo(1.4, -32.4); ctx.quadraticCurveTo(1.9, -28.6, 1.6, -24.8);
            ctx.moveTo(4.6, -32.4); ctx.quadraticCurveTo(4.1, -28.6, 4.4, -24.8);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(48, 16, 6, 0.65)';
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(1.1, -24.3); ctx.lineTo(4.9, -24.3);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255, 222, 192, 0.36)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(3.0, -31.5); ctx.lineTo(3.0, -25.5);
            ctx.stroke();

            // Lateral cheek-corner snarl brackets
            ctx.strokeStyle = 'rgba(64, 24, 10, 0.58)';
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(-13.4, -8.4); ctx.quadraticCurveTo(-14.4, -5.4, -12.8, -2.0);
            ctx.moveTo(19.4, -8.4); ctx.quadraticCurveTo(20.4, -5.4, 18.8, -2.0);
            ctx.stroke();

            // High-contrast wild brawler snarl (#FFFFFF teeth rows)
            const cornerY = isWin ? -8.4 : -6.5;
            const bottomLift = isWin ? 1.2 : 0;
            const traceWildSnarl = (ins) => {
                ctx.beginPath();
                ctx.moveTo(-12.2 + ins, cornerY + ins * 0.25);
                ctx.bezierCurveTo(-8.2, -9.5 + ins, -1.5, -8.8 + ins, 3.0, -8.5 + ins);
                ctx.bezierCurveTo(7.5, -8.8 + ins, 14.2, -9.5 + ins, 18.2 - ins, cornerY + ins * 0.25);
                ctx.quadraticCurveTo(17.2 - ins * 0.85, -1.2, 14.4 - ins * 0.7, 0.3 + bottomLift - ins * 0.75);
                ctx.quadraticCurveTo(3.0, -0.6 + bottomLift - ins * 0.65, -8.4 + ins * 0.7, 0.3 + bottomLift - ins * 0.75);
                ctx.quadraticCurveTo(-11.2 + ins * 0.85, -1.2, -12.2 + ins, cornerY + ins * 0.25);
                ctx.closePath();
            };

            traceWildSnarl(0);
            ctx.fillStyle = '#180406';
            ctx.fill();
            ctx.strokeStyle = '#2b080c';
            ctx.lineWidth = 1.75;
            ctx.stroke();

            ctx.strokeStyle = 'rgba(58, 20, 8, 0.50)';
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(-3.2, 2.2 + bottomLift * 0.7); ctx.quadraticCurveTo(3.0, 1.5 + bottomLift * 0.7, 9.2, 2.2 + bottomLift * 0.7);
            ctx.stroke();

            traceWildSnarl(1.25);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();

            ctx.save();
            traceWildSnarl(1.25);
            ctx.clip();

            ctx.fillStyle = '#230609';
            ctx.fillRect(-12.6, -10.0, 3.2, 13.0);
            ctx.fillRect(15.4, -10.0, 3.2, 13.0);

            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(-11.6, -4.4 + bottomLift * 0.2);
            ctx.quadraticCurveTo(3.0, isWin ? -3.4 : -4.6, 17.6, -4.4 + bottomLift * 0.2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(71, 85, 105, 0.60)';
            ctx.lineWidth = 0.68;
            ctx.beginPath();
            [-7.4, -3.9, -0.5, 3.0, 6.5, 9.9, 13.4].forEach(tx => {
                ctx.moveTo(tx, -9.8);
                ctx.lineTo(tx, -4.2);
            });
            ctx.stroke();

            ctx.strokeStyle = 'rgba(71, 85, 105, 0.52)';
            ctx.lineWidth = 0.62;
            ctx.beginPath();
            [-6.8, -3.5, -0.2, 3.0, 6.2, 9.5, 12.8].forEach(tx => {
                ctx.moveTo(tx, -4.4);
                ctx.lineTo(tx, 2.2);
            });
            ctx.stroke();
            ctx.restore();

            const effectiveGlint = isWin ? Math.max(glintAlpha, 0.90) : (isAtk ? Math.max(glintAlpha, 0.55) : glintAlpha);
            if (effectiveGlint > 0.02) {
                drawRyujiToothGlint(ctx, 14.0, isWin ? -6.6 : -6.2, effectiveGlint);
            }
        }

        if (isLowHp) {
            drawPinchCheekScratchesAndSweat(ctx);
        }

        // Multi-layered wavy center-parted front hair + outward-flicking temple bangs (#14161a + #090b0f)
        ctx.fillStyle = '#090b0f';
        ctx.beginPath();
        ctx.moveTo(2.6, -57.2);
        ctx.bezierCurveTo(-18, -63, -34, -48, -32, -21);
        ctx.quadraticCurveTo(-24, -27, -18, -36);
        ctx.quadraticCurveTo(-8, -46, 2.8, -46);
        ctx.quadraticCurveTo(14, -46, 22, -35);
        ctx.quadraticCurveTo(26, -26, 31, -21);
        ctx.bezierCurveTo(34, -48, 20, -63, 2.6, -57.2);
        ctx.closePath();
        ctx.fill();

        // Crown base fully covering skull top
        ctx.fillStyle = '#14161a';
        ctx.beginPath();
        ctx.moveTo(2.8, -56.8);
        ctx.bezierCurveTo(-16, -63.5, -31, -50, -29, -31);
        ctx.quadraticCurveTo(-15, -45, 2.8, -46.8);
        ctx.quadraticCurveTo(17, -44, 27, -30);
        ctx.bezierCurveTo(30, -50, 18, -63.5, 2.8, -56.8);
        ctx.closePath();
        ctx.fill();

        // Left Wavy Locks (L1 main inner wave, L2 outer wave, L3 lower framing wave, L4 wispy forehead strand)
        ctx.fillStyle = '#14161a';
        ctx.beginPath();
        ctx.moveTo(2.6, -47.5);
        ctx.bezierCurveTo(-7, -51, -18, -46, -23, -31);
        ctx.quadraticCurveTo(-26, -23, -32.2, -19.5);
        ctx.quadraticCurveTo(-24, -18.5, -20.5, -29.5);
        ctx.bezierCurveTo(-15, -40, -6, -44, 2.6, -46.2);
        ctx.moveTo(1.2, -53.2);
        ctx.bezierCurveTo(-17, -55, -29, -43, -29.5, -23);
        ctx.quadraticCurveTo(-31, -14, -35.5, -10.5);
        ctx.quadraticCurveTo(-27.5, -10.5, -24.5, -21);
        ctx.bezierCurveTo(-22, -37, -12, -47, 1.2, -50.2);
        ctx.moveTo(-20, -34);
        ctx.bezierCurveTo(-30, -24, -30.5, -11, -31.5, -1.5);
        ctx.quadraticCurveTo(-25, -4, -22, -16);
        ctx.quadraticCurveTo(-19, -25, -18, -32);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#14161a';
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(2.2, -46.8);
        ctx.bezierCurveTo(-6, -44.5, -11, -39, -15.5, -36.5);
        ctx.stroke();

        // Right Wavy Locks (R1 main front wave, R2 outer flick wave, R3 wispy strand)
        ctx.fillStyle = '#14161a';
        ctx.beginPath();
        ctx.moveTo(3.2, -47.5);
        ctx.bezierCurveTo(13, -51, 23, -44, 26, -31);
        ctx.quadraticCurveTo(28, -23, 32.5, -20);
        ctx.quadraticCurveTo(25.5, -19, 23, -29);
        ctx.bezierCurveTo(18, -39.5, 11, -44, 3.2, -46.2);
        ctx.moveTo(4.2, -53.2);
        ctx.bezierCurveTo(20, -55, 29, -42, 29, -24);
        ctx.quadraticCurveTo(30.5, -15, 34.5, -12);
        ctx.quadraticCurveTo(27.5, -12, 25, -21);
        ctx.bezierCurveTo(23, -36, 15, -46, 4.2, -50.2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#14161a';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(3.6, -46.8);
        ctx.bezierCurveTo(11, -44.5, 15, -39.5, 19.2, -36.5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-21, -47); ctx.bezierCurveTo(-13, -53, -4, -53.5, 0.8, -49.5);
        ctx.moveTo(4.8, -49.5); ctx.bezierCurveTo(10, -53.5, 18, -52.5, 24, -46);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.44)';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-18, -44); ctx.bezierCurveTo(-24, -36, -26, -26, -30.5, -19);
        ctx.moveTo(19, -43); ctx.bezierCurveTo(24, -35, 26, -26, 29.8, -20.5);
        ctx.stroke();
    } else {
        // B-PAN (takeshi): 8-state face switching + 5 o'clock stubble
        const fs = faceState;

        if (fs === 'heavyHit') {
            // Shocked wide-open eyes + shrunken pupils
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(-6, -25.4, 5.2, 3.9, 0.06, 0, Math.PI * 2);
            ctx.ellipse(12, -25.4, 5.2, 3.9, -0.06, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#180c06';
            ctx.lineWidth = 1.3;
            ctx.stroke();

            ctx.fillStyle = 'rgba(62, 28, 12, 0.50)';
            ctx.beginPath();
            ctx.arc(-4.7, -25.4, 1.6, 0, Math.PI * 2);
            ctx.arc(12.7, -25.4, 1.6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#090604';
            ctx.beginPath();
            ctx.arc(-4.7, -25.4, 0.95, 0, Math.PI * 2);
            ctx.arc(12.7, -25.4, 0.95, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#111317';
            ctx.lineWidth = 3.3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-15.5, -34.8); ctx.quadraticCurveTo(-8.2, -33.6, -1.2, -31.8);
            ctx.moveTo(20.5, -34.8); ctx.quadraticCurveTo(13.8, -33.6, 7.0, -31.8);
            ctx.stroke();
        } else if (fs === 'hit') {
            // Squeezed eyes + drooping outer brow tails
            ctx.strokeStyle = '#120a06';
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(-13.2, -26.8); ctx.lineTo(-3.4, -24.6); ctx.lineTo(-12.2, -21.8);
            ctx.moveTo(19.0, -26.8); ctx.lineTo(9.2, -24.6); ctx.lineTo(18.0, -21.8);
            ctx.stroke();

            ctx.strokeStyle = '#111317';
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(-15.8, -26.2); ctx.quadraticCurveTo(-8.2, -30.2, -1.2, -30.8);
            ctx.moveTo(20.8, -26.2); ctx.quadraticCurveTo(13.8, -30.2, 7.0, -30.8);
            ctx.stroke();
        } else if (fs === 'down' || fs === 'ko') {
            const isKo = (fs === 'ko');
            ctx.strokeStyle = '#120a06';
            ctx.lineWidth = 2.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-11.0, -24.2); ctx.quadraticCurveTo(-6.0, -22.2, -1.2, -24.2);
            ctx.moveTo(7.2, -24.2); ctx.quadraticCurveTo(12.2, -22.2, 17.0, -24.2);
            ctx.stroke();

            ctx.strokeStyle = '#111317';
            ctx.lineWidth = isKo ? 3.2 : 3.4;
            ctx.beginPath();
            if (isKo) {
                ctx.moveTo(-15.2, -28.0); ctx.quadraticCurveTo(-8.2, -29.6, -1.4, -28.8);
                ctx.moveTo(20.2, -28.0); ctx.quadraticCurveTo(13.8, -29.6, 7.2, -28.8);
            } else {
                ctx.moveTo(-15.2, -28.6); ctx.quadraticCurveTo(-7.5, -30.8, -1.0, -27.2);
                ctx.moveTo(20.2, -28.6); ctx.quadraticCurveTo(13.5, -30.8, 7.0, -27.2);
            }
            ctx.stroke();
        } else if (fs === 'guard') {
            ctx.fillStyle = '#f1f5f9';
            ctx.beginPath();
            ctx.ellipse(-6, -24.8, 4.3, 1.15, 0.06, 0, Math.PI * 2);
            ctx.ellipse(12, -24.8, 4.3, 1.15, -0.06, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#120b07';
            ctx.beginPath();
            ctx.arc(-4.8, -24.8, 1.45, 0, Math.PI * 2);
            ctx.arc(12.8, -24.8, 1.45, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-10.5, -26.0); ctx.lineTo(-1.5, -25.6);
            ctx.moveTo(16.5, -26.0); ctx.lineTo(7.5, -25.6);
            ctx.stroke();

            ctx.strokeStyle = '#111317';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(-15.5, -30.2); ctx.lineTo(-1.0, -27.4);
            ctx.moveTo(20.5, -30.2); ctx.lineTo(6.8, -27.4);
            ctx.stroke();
        } else {
            const isAtk = (fs === 'attack');
            ctx.fillStyle = '#f1f5f9';
            ctx.beginPath();
            ctx.ellipse(-6, -25.0, 4.4, 1.8, isAtk ? 0.08 : 0.04, 0, Math.PI * 2);
            ctx.ellipse(12, -25.0, 4.4, 1.8, isAtk ? -0.08 : -0.04, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#120b07';
            ctx.beginPath();
            ctx.arc(-4.8, -25.0, 1.85, 0, Math.PI * 2);
            ctx.arc(12.8, -25.0, 1.85, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-5.3, -25.4, 0.58, 0, Math.PI * 2);
            ctx.arc(12.3, -25.4, 0.58, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-10.6, -26.5); ctx.lineTo(-1.4, -26.2);
            ctx.moveTo(16.6, -26.5); ctx.lineTo(7.4, -26.2);
            ctx.stroke();

            ctx.strokeStyle = '#111317';
            ctx.lineWidth = isAtk ? 3.7 : 3.5;
            ctx.beginPath();
            ctx.moveTo(isAtk ? -16.0 : -15.5, isAtk ? -31.2 : -29.8);
            ctx.lineTo(-1.0, isAtk ? -26.8 : -27.8);
            ctx.moveTo(isAtk ? 21.0 : 20.5, isAtk ? -31.2 : -29.8);
            ctx.lineTo(6.8, isAtk ? -26.8 : -27.8);
            ctx.stroke();
        }

        const buzzGrad = ctx.createLinearGradient(0, -58, 0, -32);
        buzzGrad.addColorStop(0, '#09090b');
        buzzGrad.addColorStop(0.75, '#18181b');
        buzzGrad.addColorStop(1, 'rgba(39, 39, 42, 0.25)');
        ctx.fillStyle = buzzGrad;
        ctx.beginPath();
        ctx.moveTo(-24, -32);
        ctx.quadraticCurveTo(-25, -57, 0, -57);
        ctx.quadraticCurveTo(25, -57, 24, -33);
        ctx.quadraticCurveTo(12, -42, 1, -39);
        ctx.quadraticCurveTo(-12, -42, -24, -32);
        ctx.closePath();
        ctx.fill();

        // Subtle five-o'clock stubble across jaw, chin, and upper lip
        ctx.fillStyle = 'rgba(20, 24, 30, 0.19)';
        ctx.beginPath();
        ctx.moveTo(-19, -9);
        ctx.lineTo(-17, 1);
        ctx.quadraticCurveTo(-12, 7.5, -4, 8.6);
        ctx.lineTo(6, 8.6);
        ctx.quadraticCurveTo(15, 7.5, 20, 1);
        ctx.lineTo(22, -9);
        ctx.quadraticCurveTo(11, -1.5, 3, -1.5);
        ctx.quadraticCurveTo(-6, -1.5, -19, -9);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(20, 24, 30, 0.16)';
        ctx.beginPath();
        ctx.roundRect(-7.5, -8.4, 20.5, 3.3, 1.6);
        ctx.fill();

        ctx.fillStyle = 'rgba(15, 18, 24, 0.34)';
        for (let i = 0; i < 20; i++) {
            const sx = -11 + ((i * 7.3) % 26);
            const sy = -0.5 + ((i * 2.9) % 7.3);
            ctx.beginPath();
            ctx.arc(sx, sy, 0.58, 0, Math.PI * 2);
            ctx.fill();
        }
        for (let i = 0; i < 8; i++) {
            const sx = -6 + i * 2.5;
            const sy = -7.0 + (i % 2) * 1.2;
            ctx.beginPath();
            ctx.arc(sx, sy, 0.52, 0, Math.PI * 2);
            ctx.fill();
        }

        // B-PAN Mouth per faceState
        if (fs === 'heavyHit') {
            const traceBPanShock = (ins) => {
                ctx.beginPath();
                ctx.moveTo(-9.2 + ins, -6.8 + ins * 0.3);
                ctx.quadraticCurveTo(3.0, -9.2 + ins, 15.6 - ins, -6.8 + ins * 0.3);
                ctx.quadraticCurveTo(16.0 - ins * 0.8, 1.8 - ins, 11.2 - ins * 0.7, 4.4 - ins);
                ctx.quadraticCurveTo(3.0, 5.2 - ins, -5.0 + ins * 0.7, 4.4 - ins);
                ctx.quadraticCurveTo(-9.6 + ins * 0.8, 1.8 - ins, -9.2 + ins, -6.8 + ins * 0.3);
                ctx.closePath();
            };
            traceBPanShock(0);
            ctx.fillStyle = '#200408';
            ctx.fill();
            ctx.strokeStyle = '#3b0a10';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.save();
            traceBPanShock(1.0);
            ctx.clip();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-9, -8.8, 25, 2.9);
            ctx.fillRect(-8, 2.1, 23, 2.2);
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath(); ctx.ellipse(3.0, 1.8, 7.5, 3.0, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

            drawHeavyHitHeadSpray(ctx);
        } else if (fs === 'hit') {
            ctx.strokeStyle = '#271008';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-8.2, -2.5);
            ctx.bezierCurveTo(-3.0, -6.6, 5.0, -6.0, 12.6, -2.8);
            ctx.stroke();
        } else if (fs === 'down' || fs === 'ko') {
            const isKo = (fs === 'ko');
            ctx.fillStyle = '#24060a';
            ctx.strokeStyle = '#3b0a10';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(2.8, -3.5, isKo ? 7.2 : 8.5, isKo ? 2.1 : 3.0, -0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(-2.6, -5.6, 10.6, 1.2);
            if (isKo) {
                drawKoDarkFaceShadow(ctx, true);
            }
        } else if (fs === 'guard') {
            ctx.fillStyle = '#240609';
            ctx.beginPath(); ctx.roundRect(-7.5, -5.8, 20.5, 3.8, 1.5); ctx.fill();
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath(); ctx.roundRect(-6.5, -5.0, 18.5, 2.2, 1.0); ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(-6.2, -3.9); ctx.lineTo(11.6, -3.9); ctx.stroke();
            drawTempleSweatDrop(ctx, -15.6, -29.6, 0.98);
        } else if (fs === 'attack') {
            // Fierce battle shout: mouth slightly open
            ctx.fillStyle = '#22070a';
            ctx.strokeStyle = '#3b0a10';
            ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.roundRect(-5.8, -6.2, 16.8, 4.8, 1.8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-4.6, -5.8, 14.4, 1.35);
            ctx.fillStyle = '#6b1620';
            ctx.fillRect(-4.2, -3.4, 13.6, 1.6);
        } else {
            // 'normal' | 'win'
            ctx.fillStyle = 'rgba(88, 40, 22, 0.32)';
            ctx.fillRect(-6.8, -5.6, 19.2, 1.3);

            ctx.strokeStyle = '#271008';
            ctx.lineWidth = 2.35;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-7.2, -4.3);
            if (fs === 'win') {
                ctx.quadraticCurveTo(4.0, -3.6, 13.4, -5.8);
            } else {
                ctx.lineTo(12.8, -4.3);
            }
            ctx.stroke();

            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(-7.7, -4.8); ctx.lineTo(-6.8, -3.9);
            ctx.moveTo(13.3, fs === 'win' ? -6.3 : -4.8); ctx.lineTo(12.4, fs === 'win' ? -5.3 : -3.9);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(68, 30, 14, 0.45)';
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(-0.5, -1.3);
            ctx.lineTo(6.5, -1.3);
            ctx.stroke();
        }

        if (isLowHp) {
            drawPinchCheekScratchesAndSweat(ctx);
        }
    }
    ctx.restore();
}


function drawAikiStewPotSprite(ctx, x, y, rot = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    // 両手持ち手（鍋耳）
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-19, 1, 5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(19, 1, 5, 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 鍋本体（メタリック暗鉄グレー）
    const potGrad = _cGrad(ctx, 'aiki_pot_body', 'linear', [-17, -4, 17, 16], [
        [0, '#64748b'],
        [0.45, '#334155'],
        [1, '#0f172a']
    ]);
    ctx.fillStyle = potGrad;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-17, -4, 34, 21, 6);
    ctx.fill();
    ctx.stroke();

    // 鍋のフチと濃厚デミグラスソース
    ctx.fillStyle = '#5c1d0c';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -4, 17, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 煮込みハンバーグ（肉汁パティ＋焼き目＋バター・彩り野菜）
    ctx.fillStyle = '#3f1508';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -6.5, 10.5, 5.0, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(-2, -8, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.arc(8, -5.5, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(-8, -5.2, 2.2, 0, Math.PI * 2); ctx.fill();

    // 立ち上る湯気
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -12); ctx.quadraticCurveTo(-9, -18, -5, -24);
    ctx.moveTo(4, -13); ctx.quadraticCurveTo(8, -19, 4, -26);
    ctx.stroke();

    ctx.restore();
}

function drawAikiStewPots(ctx) {
    if (typeof aikiStewPots === 'undefined') return;
    for (let i = 0; i < aikiStewPots.length; i++) {
        const pot = aikiStewPots[i];
        const potScale = pot.scale || (pot.isTokumori ? 5.0 : 1.0);
        drawAikiStewPotSprite(ctx, pot.x, pot.y, pot.rot || 0, potScale);
    }
}

function drawAikiVisualEffects(ctx) {
    if (typeof aikiVisualEffects === 'undefined') return;
    for (let i = 0; i < aikiVisualEffects.length; i++) {
        const fx = aikiVisualEffects[i];
        const prog = 1 - Math.max(0, fx.life) / Math.max(1, fx.maxLife || 22);
        const fScale = fx.scale || 1.0;
        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.scale(fScale, fScale);
        ctx.globalAlpha = Math.max(0, 1 - prog * 0.9);

        // デミグラス爆散リング
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 6 * (1 - prog * 0.65);
        ctx.beginPath();
        ctx.arc(0, 0, 18 + prog * 46, 0, Math.PI * 2);
        ctx.stroke();

        // 熱々ソース飛沫＆飛び散るハンバーグ片
        for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2 + prog * 0.6;
            const d = 14 + prog * 44;
            ctx.fillStyle = (k % 2 === 0) ? '#78350f' : '#f59e0b';
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d - prog * 12, (k % 2 === 0 ? 5.5 : 4) * (1 - prog * 0.4), 0, Math.PI * 2);
            ctx.fill();
        }

        // 白い湯気フラッシュ
        ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.beginPath();
        ctx.arc(0, -prog * 18, 16 + prog * 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawAikiSummons(ctx) {
    if (typeof aikiSummons === 'undefined') return;
    for (let i = 0; i < aikiSummons.length; i++) {
        const s = aikiSummons[i];
        const maxF = Math.max(1, s.maxFrames || 30);
        const p = (s.frame || 0) / maxF;
        const alpha = p < 0.14 ? (p / 0.14) : (p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = alpha;
        ctx.scale(s.facing || 1, 1);

        if (s.kind === 'saunaManager') {
            // 接地影
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.beginPath(); ctx.ellipse(0, 0, 38, 9, 0, 0, Math.PI * 2); ctx.fill();

            // ガッチリ体格の足＆黒ハーフパンツ
            drawRoundedLimb(ctx, -12, -72, -20, -4, 13, 10, '#e09f76', '#431407');
            drawRoundedLimb(ctx, 12, -72, 24, -4, 13, 10, '#e09f76', '#431407');
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.roundRect(-24, -84, 48, 28, 6); ctx.fill(); ctx.stroke();

            // 店長の熱い上半身＋肩掛け白タオル
            const mgrGrad = _cGrad(ctx, 'aiki_sauna_mgr', 'linear', [-24, -142, 24, -80], [
                [0, '#fb923c'],
                [0.6, '#ea580c'],
                [1, '#c2410c']
            ]);
            ctx.fillStyle = mgrGrad;
            ctx.strokeStyle = '#431407';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(-24, -140, 48, 60, 10); ctx.fill(); ctx.stroke();

            // 首掛け白タオル
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(-22, -144, 44, 14, 5); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.roundRect(4, -134, 11, 34, 3); ctx.fill(); ctx.stroke();

            // 頭部＋髭＋熱波師サウナハット
            ctx.fillStyle = '#eab38f';
            ctx.strokeStyle = '#431407';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.ellipse(2, -158, 17, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#18181b';
            ctx.fillRect(-3, -151, 14, 4); // 貫禄ヒゲ
            ctx.fillRect(-4, -163, 16, 3.5); // 鋭い眉
            // ウールサウナハット
            ctx.fillStyle = '#fef3c7';
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-18, -164);
            ctx.quadraticCurveTo(0, -196, 18, -164);
            ctx.quadraticCurveTo(22, -159, 0, -159);
            ctx.quadraticCurveTo(-22, -159, -18, -164);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 強烈な熱波アウフグース掌底＆熱気アーク
            const ext = Math.sin(Math.min(1, p * 2.1) * Math.PI * 0.5) * 38;
            drawRoundedLimb(ctx, 14, -128, 30 + ext, -112, 12, 10, '#e09f76', '#431407');
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(30 + ext, -112, 26, -0.9, 0.9);
            ctx.stroke();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(36 + ext, -112, 36, -0.75, 0.75);
            ctx.stroke();

            // 頭上バッジ
            ctx.save();
            ctx.scale(s.facing || 1, 1);
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(-62, -210, 124, 16, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fed7aa';
            ctx.fillText(s.isBreak ? '🧖‍♂️ 熱波店長・崩し打!!' : '🧖‍♂️ サウナ店長 参戦!!', 0, -199);
            ctx.restore();
        } else if (s.kind === 'badFriend') {
            // 悪友・高速穴掘り召喚
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.beginPath(); ctx.ellipse(0, 0, 34, 8, 0, 0, Math.PI * 2); ctx.fill();

            // しゃがみ気味のヤンチャ脚＆スカジャン胴体
            drawRoundedLimb(ctx, -10, -56, -18, -4, 11, 9, '#18181b', '#09090b');
            drawRoundedLimb(ctx, 10, -56, 20, -4, 11, 9, '#312e81', '#09090b');
            ctx.fillStyle = '#7f1d1d';
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.roundRect(-20, -108, 40, 54, 8); ctx.fill(); ctx.stroke();
            // 金チェーン
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(4, -100, 9, 0.1, Math.PI - 0.1); ctx.stroke();

            // 頭部＋リーゼント＋サングラス
            ctx.fillStyle = '#e7b591';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(2, -124, 15, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // リーゼント
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = '#09090b';
            ctx.beginPath();
            ctx.moveTo(-14, -128);
            ctx.quadraticCurveTo(-10, -152, 24, -144);
            ctx.quadraticCurveTo(22, -132, 6, -130);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 黒サングラス
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-3, -128, 17, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(1, -127, 4, 1.5);

            // 高速スコップ掘りモーション
            const digY = Math.sin((s.frame || 0) * 0.95) * 10;
            drawRoundedLimb(ctx, 10, -96, 28, -58 + digY, 9, 7, '#991b1b', '#09090b');
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(16, -86 + digY * 0.6);
            ctx.lineTo(44, -8 + digY);
            ctx.stroke();
            // スコップ先端ブレード
            ctx.fillStyle = '#cbd5e1';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(39, -12 + digY);
            ctx.lineTo(52, -2 + digY);
            ctx.lineTo(46, 5 + digY * 0.4);
            ctx.lineTo(34, -4 + digY);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 頭上バッジ
            ctx.save();
            ctx.scale(s.facing || 1, 1);
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(-58, -166, 116, 16, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde68a';
            ctx.fillText('🕶️ 悪友・生き埋め掘り!!', 0, -155);
            ctx.restore();
        }
        ctx.restore();
    }
}

function drawAikiSuperEyeBeam(fighter, ctx) {
    const lv = (typeof fighter.activeSuperSwellLevel === 'number') ? fighter.activeSuperSwellLevel : (fighter.eyeSwellLevel || 0);
    const spec = (typeof getAikiSuperLaserSpec === 'function') ? getAikiSuperLaserSpec(lv) : { startup: 10, beamSpeed: 40, coreR: 12, outerR: 26 };
    const f = fighter.attackFrame || 0;
    const orig = fighter._eyeBeamOrigin || { midX: 24, midY: -195, leftX: 10, leftY: -195, rightX: 34, rightY: -195 };

    ctx.save();
    if (f < spec.startup) {
        // 発射前チャージ発光：両眼から同時にチャージ光が収束
        const chargeP = (f + 1) / Math.max(1, spec.startup);
        const cr = (7 + lv * 4.5) * (1.2 - chargeP * 0.35);
        const eyePts = [
            [orig.leftX, orig.leftY],
            [orig.rightX, orig.rightY]
        ];
        for (let i = 0; i < eyePts.length; i++) {
            const ex = eyePts[i][0];
            const ey = eyePts[i][1];
            ctx.fillStyle = `rgba(244, 63, 94, ${0.46 + lv * 0.11})`;
            ctx.beginPath();
            ctx.arc(ex, ey, cr * 1.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(ex, ey, cr, 0, Math.PI * 2);
            ctx.stroke();
        }
    } else if (f <= 40) {
        const beamLen = Math.min(920, (f - spec.startup + 1) * spec.beamSpeed);
        const alpha = f > 35 ? Math.max(0, 1 - (f - 35) / 5) : 1;
        const pulse = 1 + Math.sin(f * 1.4) * 0.08;
        const mergeX = orig.midX + 18;
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';

        // 両眼からのツイン収束ビーム
        const eyePts = [
            [orig.leftX, orig.leftY],
            [orig.rightX, orig.rightY]
        ];
        for (let i = 0; i < eyePts.length; i++) {
            const ex = eyePts[i][0];
            const ey = eyePts[i][1];
            ctx.strokeStyle = lv >= 3 ? '#fb7185' : '#f59e0b';
            ctx.lineWidth = Math.max(4, spec.coreR * 0.42);
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(mergeX, orig.midY);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(2, spec.coreR * 0.22);
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(mergeX, orig.midY);
            ctx.stroke();
        }

        // 1. 外側プラズマオーラ
        ctx.strokeStyle = lv >= 3 ? 'rgba(225, 29, 72, 0.56)' : 'rgba(244, 63, 94, 0.46)';
        ctx.lineWidth = spec.outerR * 2 * pulse;
        ctx.beginPath();
        ctx.moveTo(orig.midX, orig.midY);
        ctx.lineTo(orig.midX + beamLen, orig.midY);
        ctx.stroke();

        // 2. 中間エネルギー層（黄金〜赤橙）
        ctx.strokeStyle = lv >= 3 ? '#fb7185' : '#f59e0b';
        ctx.lineWidth = spec.coreR * 1.45 * pulse;
        ctx.beginPath();
        ctx.moveTo(orig.midX, orig.midY);
        ctx.lineTo(orig.midX + beamLen, orig.midY);
        ctx.stroke();

        // 3. 純白コアレーザー
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(3, spec.coreR * 0.72 * pulse);
        ctx.beginPath();
        ctx.moveTo(orig.midX, orig.midY);
        ctx.lineTo(orig.midX + beamLen, orig.midY);
        ctx.stroke();

        // 4. 発射口フレア＆衝撃リング
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.ellipse(mergeX, orig.midY, Math.max(9, spec.coreR * 0.48), Math.max(12, spec.outerR * 0.8), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 2.4;
        for (let rx = 70; rx < beamLen; rx += 110) {
            ctx.beginPath();
            ctx.ellipse(orig.midX + rx, orig.midY, 6 + lv * 1.5, spec.outerR * 0.85, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    ctx.restore();
}

function drawAiki_body(ctx) {
    const t = this.animTime || 0;
    const f = this.attackFrame || 0;
    const breath = Math.sin(t * 0.11) * 2.0;

    let hipX = 0;
    let hipY = -98 + breath * 0.5;
    let torsoLean = 0.06;
    let headBob = breath;

    let lFootX = -24, lFootY = -6;
    let rFootX = 26, rFootY = -6;
    let lHandX = -6, lHandY = -142 + breath;
    let rHandX = 36, rHandY = -152 + breath;

    const vr = this.attackVariant || this.attackType || '';
    const isPhoneAtk = (this.state === 'attack' && (vr === 'special' || vr === 'fwdHeavy'));
    const isHoldingPot = (this.state === 'attack' && (((vr === 'heavy' || vr === 'airHeavy') && f <= 11) || vr === 'comboHeavy' || vr === 'comboFinish'));
    const isSuper = (this.state === 'attack' && this.attackType === 'super');

    if (this.state === 'walk') {
        const cycle = t * 0.28;
        const stride = Math.sin(cycle) * 30;
        lFootX = -4 + stride;
        rFootX = 4 - stride;
        lFootY = -6 - Math.max(0, Math.cos(cycle) * 14);
        rFootY = -6 - Math.max(0, -Math.cos(cycle) * 14);
        hipY = -96 + Math.abs(Math.sin(cycle)) * 3.5;
        torsoLean = 0.13;
        lHandX = -10 - stride * 0.45; lHandY = -140;
        rHandX = 26 + stride * 0.45;  rHandY = -148;
    } else if (this.state === 'jump') {
        lFootX = -18; lFootY = -22;
        rFootX = 22;  rFootY = -28;
    } else if (this.state === 'crouch') {
        hipY = -72; torsoLean = 0.16;
        lHandX = 18; lHandY = -126; rHandX = 30; rHandY = -132;
    } else if (this.state === 'hit' && this.faceState === 'heavyHit') {
        hipX = -14; torsoLean = -0.40; headBob = -4;
        lHandX = -26; lHandY = -126; rHandX = 16; rHandY = -124;
    } else if (this.state === 'hit') {
        hipX = -8; torsoLean = -0.30; headBob = 5;
        lHandX = -20; lHandY = -122; rHandX = 14; rHandY = -118;
    } else if (this.state === 'dizzy') {
        const sway = Math.sin(t * 0.22);
        hipX = sway * 6;
        torsoLean = sway * 0.22;
        lHandX = -16; lHandY = -116; rHandX = 18; rHandY = -114;
    } else if (this.state === 'ko') {
        ctx.translate(0, -18);
        ctx.rotate(-Math.PI / 2);
        ctx.translate(0, 95);
    } else if (this.state === 'attack') {
        if (vr === 'lowLight') {
            const active = (f >= 3 && f <= 12);
            hipY = -64; torsoLean = 0.24;
            rFootX = active ? 80 : 32;
            rFootY = active ? -12 : -10;
            rHandX = 26; rHandY = -112;
        } else if (vr === 'light3' || vr === 'wakeupAtk') {
            const active = (f >= 4 && f <= 14);
            hipY = -96; torsoLean = active ? -0.18 : 0.08;
            rFootX = active ? 88 : 34;
            rFootY = active ? (vr === 'light3' ? -122 : -96) : -28;
            lHandX = -20; lHandY = -142;
            rHandX = 24; rHandY = -138;
        } else if (vr === 'chainLight') {
            // ジム仕込み・高速ワンツー連撃
            const ext = (f >= 2 && f <= 11) ? 1 : 0.25;
            hipY = -92; torsoLean = 0.34 * ext;
            rHandX = 36 + ext * 64; rHandY = -148;
            lHandX = 20 + ext * 44; lHandY = -138;
            rFootX = 36; lFootX = -26;
        } else if (vr === 'light' || vr === 'light2' || vr === 'airLight') {
            const ext = (f >= 3 && f <= 11) ? 1 : 0.25;
            torsoLean = 0.22 * ext;
            if (vr === 'light2') {
                lHandX = 32 + ext * 58; lHandY = -156;
                rHandX = 10; rHandY = -144;
            } else {
                rHandX = 34 + ext * 62; rHandY = -158;
                lHandX = 8; lHandY = -142;
            }
        } else if (isPhoneAtk) {
            torsoLean = 0.04;
            lHandX = -12; lHandY = -132;
        } else if (vr === 'chainLow') {
            // 悪友スコップ・土煙すくい上げ（低く潜って跳ね上げ！）
            const active = (f >= 4 && f <= 16);
            hipY = active ? -80 : -56;
            torsoLean = active ? -0.22 : 0.34;
            rHandX = active ? 78 : 22; rHandY = active ? -164 : -76;
            lHandX = active ? 36 : 8;  lHandY = active ? -136 : -94;
            rFootX = 34; lFootX = -26;
        } else if (vr === 'chainFwd') {
            // サウナ熱波・タオル旋風撃（大きく前傾して熱波タオルを振り回す！）
            const active = (f >= 4 && f <= 17);
            const sw = Math.sin(f * 1.15);
            hipY = -90; torsoLean = active ? 0.42 : -0.14;
            rHandX = active ? (64 + sw * 32) : -14; rHandY = active ? (-142 + sw * 22) : -148;
            lHandX = active ? -18 : 26; lHandY = -130;
            rFootX = 42; lFootX = -28;
        } else if (vr === 'heavy2') {
            // 出目金プレッシャー・渾身ハイキック
            const active = (f >= 5 && f <= 18);
            hipY = active ? -108 : -94;
            torsoLean = active ? -0.36 : 0.14;
            rFootX = active ? 116 : 38; rFootY = active ? -150 : -34;
            lHandX = -26; lHandY = -136; rHandX = 28; rHandY = -132;
        } else if (vr === 'lowHeavy') {
            const active = (f >= 5 && f <= 18);
            hipY = -68; torsoLean = active ? 0.28 : 0.14;
            lHandX = -14; lHandY = -118;
            rHandX = active ? 48 : 26; rHandY = active ? -80 : -102;
        } else if (isHoldingPot) {
            const wind = Math.min(1, f / 9);
            const isFin = (vr === 'comboFinish');
            torsoLean = f <= 5 ? (isFin ? -0.32 : -0.16) : (isFin ? 0.42 : 0.28);
            lHandX = (isFin ? 28 : 20) + wind * (isFin ? 34 : 18); lHandY = hipY - (isFin ? 56 : 46);
            rHandX = (isFin ? 38 : 30) + wind * (isFin ? 38 : 20); rHandY = hipY - (isFin ? 54 : 46);
        } else if (vr === 'heavy' || vr === 'airHeavy') {
            torsoLean = 0.28;
            lHandX = 18; lHandY = -136;
            rHandX = 56; rHandY = -140;
        } else if (isSuper) {
            hipY = -94; torsoLean = 0.14;
            lHandX = -14; lHandY = -154;
            rHandX = 22;  rHandY = -150;
        }
    }

    const cosT = Math.cos(torsoLean);
    const sinT = Math.sin(torsoLean);
    const shoulderCenterX = hipX + sinT * 63;
    const shoulderCenterY = hipY - cosT * 63;
    const lShoulderX = shoulderCenterX - 15;
    const lShoulderY = shoulderCenterY + 5;
    const rShoulderX = shoulderCenterX + 14;
    const rShoulderY = shoulderCenterY + 5;

    if (isPhoneAtk) {
        rHandX = rShoulderX + 6;
        rHandY = rShoulderY - 26;
    }

    // 頭部・ビーム発射座標を正確に同期計算（bodyと頭は同じ98%標準スケール）
    const headLocalX = 2;
    const headLocalY = -75 + headBob * 0.3;
    const headScale = 0.98;
    const lvNow = this.eyeSwellLevel || 0;
    const eyeLayout = computeAikiEyeLayout(lvNow, 'special');
    const transformHeadPt = (lx, ly) => {
        const tx = headLocalX + lx * headScale;
        const ty = headLocalY + ly * headScale;
        return {
            x: hipX + tx * cosT - ty * sinT,
            y: hipY + tx * sinT + ty * cosT
        };
    };
    const leftEyePos = transformHeadPt(eyeLayout.left.cx, eyeLayout.eyeY);
    const rightEyePos = transformHeadPt(eyeLayout.right.cx, eyeLayout.eyeY);
    this._eyeBeamOrigin = {
        midX: (leftEyePos.x + rightEyePos.x) * 0.5,
        midY: (leftEyePos.y + rightEyePos.y) * 0.5,
        leftX: leftEyePos.x,
        leftY: leftEyePos.y,
        rightX: rightEyePos.x,
        rightY: rightEyePos.y
    };

    // 後ろ腕（2関節IK）
    const drawAikiArm = (sx, sy, hx, hy, isFront) => {
        const elbow = solveIK(sx, sy, hx, hy, 33, 33, 1, 'arm');
        const sleeveCol = isFront ? '#27272a' : '#18181b';
        drawRoundedLimb(ctx, sx, sy, elbow.jx, elbow.jy, 11.0, 9.0, sleeveCol, '#09090b');
        drawRoundedLimb(ctx, elbow.jx, elbow.jy, hx, hy, 8.8, 6.8, sleeveCol, '#09090b');
        ctx.fillStyle = isFront ? '#efc19e' : '#d8a47f';
        ctx.strokeStyle = '#6c422a';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(hx, hy, 6.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    drawAikiArm(lShoulderX, lShoulderY, lHandX, lHandY, false);

    // スリムな細身パンツ＆ハイカットスニーカー（2関節IK・靴底 y = 0 厳密接地）
    const lKnee = solveIK(hipX - 9, hipY, lFootX, lFootY, 48, 46, 1, 'leg');
    const rKnee = solveIK(hipX + 9, hipY, rFootX, rFootY, 48, 46, 1, 'leg');
    const drawAikiLeg = (hx, hy, kx, ky, fx, fy, isFront) => {
        const pantCol = isFront ? '#1e293b' : '#0f172a';
        drawRoundedLimb(ctx, hx, hy, kx, ky, 13.2, 10.0, pantCol, '#020617');
        drawRoundedLimb(ctx, kx, ky, fx, fy, 10.0, 7.5, pantCol, '#020617');

        // ハイカットスニーカー（靴底下端 = fy + 6 = 0）
        ctx.fillStyle = '#27272a';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(fx - 8, fy - 10, 15, 7, 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(fx - 10, fy - 5, 27, 8, 3.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(fx - 4, fy - 3, 10, 2.2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(fx - 10, fy + 2, 27, 4);
    };
    drawAikiLeg(hipX - 9, hipY, lKnee.jx, lKnee.jy, lFootX, lFootY, false);
    drawAikiLeg(hipX + 9, hipY, rKnee.jx, rKnee.jy, rFootX, rFootY, true);

    // スタイリッシュな細身シルエットのストリートジャケット胴体
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(torsoLean);

    // 白インナー裾チラ見せ＆スマートベルト
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-16, -4, 32, 9, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.roundRect(-17, -9, 34, 6, 2); ctx.fill();

    // 逆V字型の細身ブラック・チャコールテックジャケット
    const jktGrad = _cGrad(ctx, 'aiki_jacket_grad', 'linear', [-20, -72, 20, 0], [
        [0, '#3f3f46'],
        [0.5, '#27272a'],
        [1, '#18181b']
    ]);
    ctx.fillStyle = jktGrad;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-21, -68);
    ctx.quadraticCurveTo(0, -75, 21, -68);
    ctx.quadraticCurveTo(22, -48, 17.5, -28);
    ctx.lineTo(16.5, -3);
    ctx.lineTo(-16.5, -3);
    ctx.lineTo(-17.5, -28);
    ctx.quadraticCurveTo(-22, -48, -21, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 白インナーVネック＆シルバーファスナー・立体フード襟
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-4, -70); ctx.lineTo(7, -70); ctx.lineTo(1.5, -42); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a1a1aa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(1.5, -42); ctx.lineTo(1.5, -4);
    ctx.moveTo(-13, -34); ctx.lineTo(-9, -18);
    ctx.moveTo(14, -34); ctx.lineTo(10, -18);
    ctx.stroke();

    // 立ち上がったフード襟
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -71); ctx.quadraticCurveTo(-18, -79, -7, -75); ctx.lineTo(-5, -69); ctx.closePath();
    ctx.moveTo(15, -71); ctx.quadraticCurveTo(19, -79, 8, -75); ctx.lineTo(6, -69); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 髪揺れスプリング更新
    if (this._lastHairSimTick !== this.animTime) {
        this._lastHairSimTick = this.animTime;
        const localVx = (this.vx || 0) * (this.facing || 1);
        const vy = (this.vy || 0);
        const targetSway = Math.max(-0.28, Math.min(0.32,
            -localVx * 0.032 - vy * 0.02 + Math.sin(t * 0.085) * 0.025
        ));
        this._hairSpringVel = ((this._hairSpringVel || 0) + (targetSway - (this._hairSpringAngle || 0)) * 0.18) * 0.78;
        this._hairSpringAngle = Math.max(-0.34, Math.min(0.36, (this._hairSpringAngle || 0) + this._hairSpringVel));
    }

    const bodyFaceState = this.faceState || resolveFighterFaceState(this, this._trueState || this.state);
    const bodyLowHp = (this.isLowHpPinch !== undefined) ? this.isLowHpPinch : isFighterLowHpPinch(this);
    const isDmgFace = (bodyFaceState === 'hit' || bodyFaceState === 'heavyHit' || bodyFaceState === 'down' || bodyFaceState === 'ko');
    drawRealisticHead(ctx, 'aiki', headLocalX, headLocalY, headScale, isDmgFace, {
        faceState: bodyFaceState,
        isLowHp: bodyLowHp,
        hairSway: this._hairSpringAngle || 0,
        eyeSwellLevel: lvNow,
        isSuperLaser: isSuper
    });
    ctx.restore();

    // 前腕（2関節IK）＆アイテム
    drawAikiArm(rShoulderX, rShoulderY, rHandX, rHandY, true);

    if (isPhoneAtk) {
        // 耳元の光るスマートフォン＆プルル発信波紋
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(rHandX - 3, rHandY - 13, 8, 15, 2.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(rHandX - 1.5, rHandY - 11, 5, 11);
        const ringR = 9 + ((f * 2.4) % 20);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(rHandX + 5, rHandY - 8, ringR, -0.8, 0.8); ctx.stroke();
    } else if (isHoldingPot) {
        const isTokumoriHold = (typeof isAikiShurabaMentalActive === 'function' && isAikiShurabaMentalActive(this));
        drawAikiStewPotSprite(ctx, rHandX + (isTokumoriHold ? 22 : 12), rHandY - (isTokumoriHold ? 42 : 6), -0.14, isTokumoriHold ? 5.0 : 1.0);
    }
}

// ===== 練習モード専用「にこにこ人形」(SMILE DUMMY) =====
// 顔パーツ（目・口・頬）は drawSmileDummyHead 内で1回ずつだけ描画する（Single Source of Truth）。
// テスト用に部位ごとの描画回数を記録する。
const _smileDummyPartCounts = { head: 0, eyes: 0, mouth: 0, blush: 0, nose: 0 };

function drawSmileDummyStar(ctx, cx, cy, r, rot, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const rr = (i % 2 === 0) ? r : r * 0.45;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

// 縫い目から飛び出す綿・星・汗
function drawSmileDummyBurst(ctx, cx, cy, t, strength, spread) {
    const n = strength >= 2 ? 8 : 5;
    for (let i = 0; i < n; i++) {
        const phase = ((t * 0.12 + i * 0.37) % 1);
        const ang = i * 2.399 + 0.6;
        const dist = spread * (0.35 + phase * 0.75);
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist * 0.8 - phase * 6;
        const alpha = Math.max(0, 1 - phase);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (i % 3 === 0) {
            drawSmileDummyStar(ctx, px, py, 4.4, t * 0.2 + i, '#fde047');
        } else if (i % 3 === 1) {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.arc(px, py, 3.2 + (i % 2), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else {
            drawTempleSweatDrop(ctx, px, py, 1.1);
        }
        ctx.restore();
    }
}

function getSmileDummyDamageLevel(damageRatio) {
    const r = Math.max(0, Math.min(1, damageRatio || 0));
    if (r >= 0.72) return 4;
    if (r >= 0.52) return 3;
    if (r >= 0.32) return 2;
    if (r >= 0.12) return 1;
    return 0;
}

// 頭部（顔）— チン位置を原点(0,0)、頭頂が約 y=-54。顔パーツはここだけで描く。
function drawSmileDummyHead(ctx, x, y, scale = 1, faceState = 'normal', damageRatio = 0, animTime = 0) {
    _smileDummyPartCounts.head++;
    const fs = faceState || 'normal';
    const hurt = (fs === 'hit' || fs === 'heavyHit');
    const downLike = (fs === 'down' || fs === 'ko');
    const heavy = (fs === 'heavyHit');
    const lv = getSmileDummyDamageLevel(damageRatio);
    const t = animTime || 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // やられ時は頭が大きく後ろへのけぞる
    const headTilt = heavy ? -0.38 : (hurt ? -0.2 : (downLike ? Math.sin(t * 0.6) * 0.12 : 0));
    ctx.rotate(headTilt);

    const cx = 0, cy = -27, rx = 27.5, ry = 25.5;

    // 毛糸の房（頭頂）
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.arc(k * 7, cy - ry + 1.5 - (k === 0 ? 3 : 0), 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    // 耳（布の丸耳）
    ctx.fillStyle = '#f3d9a8';
    ctx.strokeStyle = '#a8793a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(-rx + 1.5, cy - 2, 6.5, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(rx - 1.5, cy - 2, 6.5, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 頭の布地
    ctx.fillStyle = '#f6dfb0';
    ctx.strokeStyle = '#a8793a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 縫い目（内側の破線）＋おでこのパッチワーク
    ctx.save();
    ctx.setLineDash([2.6, 2.6]);
    ctx.strokeStyle = 'rgba(146, 92, 36, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 3.4, ry - 3.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#93c5fd';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.rect(8, cy - 21, 11, 9); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.setLineDash([1.8, 1.8]);
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.rect(9.3, cy - 19.7, 8.4, 6.4); ctx.stroke();
    ctx.restore();

    // ---- 顔パーツ（各1回のみ） ----
    // ほっぺ
    _smileDummyPartCounts.blush++;
    ctx.fillStyle = 'rgba(251, 113, 133, 0.62)';
    ctx.beginPath();
    ctx.ellipse(-16.5, cy + 6, 6.6, 4.1, 0, 0, Math.PI * 2);
    ctx.ellipse(16.5, cy + 6, 6.6, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // 目：通常/ガード＝ボタン目、被弾・ダウン＝にっこり細目（笑顔キープ）
    _smileDummyPartCounts.eyes++;
    const eyeY = cy - 3;
    if (hurt || downLike) {
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        const sq = heavy ? 1.2 : 0;
        ctx.beginPath();
        ctx.moveTo(-14.5, eyeY + 2.2 + sq);
        ctx.quadraticCurveTo(-9.5, eyeY - 5.2 - sq, -4.5, eyeY + 2.2 + sq);
        ctx.moveTo(4.5, eyeY + 2.2 + sq);
        ctx.quadraticCurveTo(9.5, eyeY - 5.2 - sq, 14.5, eyeY + 2.2 + sq);
        ctx.stroke();
    } else {
        const guardN = (fs === 'guard') ? 0.82 : 1;
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(-9.5, eyeY, 4.2, 4.2 * guardN, 0, 0, Math.PI * 2);
        ctx.ellipse(9.5, eyeY, 4.2, 4.2 * guardN, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-10.8, eyeY - 1.4, 1.2, 0, Math.PI * 2);
        ctx.arc(8.2, eyeY - 1.4, 1.2, 0, Math.PI * 2);
        ctx.fill();
        // 糸のボタン穴
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-11.3, eyeY + 0.6); ctx.lineTo(-7.7, eyeY + 0.6);
        ctx.moveTo(7.7, eyeY + 0.6); ctx.lineTo(11.3, eyeY + 0.6);
        ctx.stroke();
    }

    // 鼻（小さな縫い目ボタン）
    _smileDummyPartCounts.nose++;
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(0, cy + 3.8, 2.2, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 口：常に満面の笑み（被弾時はぴくぴく震える）
    _smileDummyPartCounts.mouth++;
    const twitch = (hurt || downLike) ? Math.sin(t * 1.9) * (heavy ? 1.1 : 0.7) : 0;
    const depth = (fs === 'guard') ? 5.4 : (heavy ? 8.2 : 9.4);
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12.5, cy + 9.5);
    ctx.quadraticCurveTo(0, cy + 9.5 + depth * 1.9 + twitch, 12.5, cy + 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(0, cy + 9.5 + depth * 0.82, 4.8, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // ---- 累積ダメージ表現（絆創膏・たんこぶ。笑顔は崩さない） ----
    if (lv >= 1) {
        ctx.save();
        ctx.translate(17.5, cy + 2);
        ctx.rotate(0.55);
        ctx.fillStyle = '#fcd9b6';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.roundRect(-6.5, -2.8, 13, 5.6, 1.6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e8b98a';
        ctx.fillRect(-2, -2.8, 4, 5.6);
        ctx.restore();
    }
    if (lv >= 2) {
        ctx.fillStyle = '#f9a8a8';
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(-14, cy - 17, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(-15.6, cy - 18.8, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    if (lv >= 3) {
        ctx.save();
        ctx.translate(-17.5, cy + 4);
        ctx.rotate(-0.5);
        ctx.fillStyle = '#fcd9b6';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.roundRect(-6.5, -2.8, 13, 5.6, 1.6); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#f9a8a8';
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(3, cy - 22, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (lv >= 4) {
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.roundRect(-24, cy - 12, 12, 5.2, 1.6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f9a8a8';
        ctx.strokeStyle = '#be123c';
        ctx.beginPath(); ctx.arc(20, cy - 16, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // 汗（被弾時）＆綿・星のバースト
    if (hurt) {
        drawTempleSweatDrop(ctx, rx - 4, cy - 12, 1.3);
        drawSmileDummyBurst(ctx, 0, cy, t, heavy ? 2 : 1, heavy ? 44 : 36);
    } else if (downLike) {
        for (let k = 0; k < 3; k++) {
            const ang = t * 0.25 + k * 2.09;
            drawSmileDummyStar(ctx, Math.cos(ang) * 32, cy - 24 + Math.sin(ang) * 5, 3.8, ang, '#fde047');
        }
    }

    ctx.restore();
}

function drawSmileDummyLimb(ctx, x1, y1, cx, cy, x2, y2, w) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#a8793a';
    ctx.lineWidth = w + 3;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
    ctx.strokeStyle = '#f6dfb0';
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
    ctx.fillStyle = '#f6dfb0';
    ctx.strokeStyle = '#a8793a';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x2, y2, w * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
}

function drawSmileDummy_body(ctx) {
    const t = this.animTime || 0;
    const fs = this.faceState || 'normal';
    const st = this.state;
    const buried = (this.buriedTimer || 0) > 0;
    const hurt = (fs === 'hit' || fs === 'heavyHit' || buried);
    const heavy = (fs === 'heavyHit');
    const damageRatio = (this.maxHp > 0) ? (1 - Math.max(0, this.hp) / this.maxHp) : 0;

    let lean = Math.sin(t * 0.07) * 0.035;
    let hipX = 0;
    let squash = 1 + Math.sin(t * 0.11) * 0.012;
    let lHand = [-44, -82 + Math.sin(t * 0.09) * 2], rHand = [44, -82 - Math.sin(t * 0.09) * 2];
    let footSwing = 0;

    if (heavy) {
        lean = -0.68 + Math.sin(t * 1.9) * 0.04; hipX = -14;
        lHand = [-52, -150]; rHand = [18, -156];
    } else if (hurt) {
        lean = -0.36; hipX = -7;
        lHand = [-48, -128]; rHand = [26, -132];
    } else if (fs === 'guard') {
        lean = 0.09; squash = 0.94;
        lHand = [20, -122]; rHand = [30, -108];
    } else if (st === 'attack') {
        lean = 0.24;
        lHand = [-30, -96]; rHand = [64, -112];
    } else if (st === 'walk') {
        footSwing = Math.sin(t * 0.3) * 12;
        lean += 0.06;
    }

    ctx.save();
    if (st === 'ko') {
        // ダルマ起き上がりこぼし：倒れても左右にゆらゆら揺れて即復帰
        const rock = Math.sin(t * 0.75) * 0.32;
        ctx.translate(0, -46);
        ctx.rotate(-1.28 + rock);
        ctx.translate(0, 46);
        lean = 0;
    }
    ctx.translate(hipX, 0);

    // 足
    ctx.save();
    ctx.lineCap = 'round';
    for (let side = -1; side <= 1; side += 2) {
        const sw = footSwing * side;
        ctx.strokeStyle = '#a8793a';
        ctx.lineWidth = 20;
        ctx.beginPath(); ctx.moveTo(side * 15, -52); ctx.lineTo(side * 17 + sw, -10); ctx.stroke();
        ctx.strokeStyle = '#f6dfb0';
        ctx.lineWidth = 17;
        ctx.beginPath(); ctx.moveTo(side * 15, -52); ctx.lineTo(side * 17 + sw, -10); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(side * 19 + sw + 3, -5, 14, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // 上半身（腰を支点にのけぞる）
    ctx.save();
    ctx.translate(0, -58);
    ctx.rotate(lean);
    ctx.scale(1, squash);
    ctx.translate(0, 58);

    drawSmileDummyLimb(ctx, -29, -108, -44, -96, lHand[0], lHand[1], 13);

    // 胴
    ctx.fillStyle = '#f6dfb0';
    ctx.strokeStyle = '#a8793a';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, -90, 37, 41, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // パッチワーク
    ctx.fillStyle = '#f9a8d4';
    ctx.strokeStyle = '#db2777';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-27, -78, 19, 17); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#93c5fd';
    ctx.strokeStyle = '#3b82f6';
    ctx.beginPath(); ctx.rect(11, -118, 18, 15); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.setLineDash([2.4, 2.4]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-25, -76, 15, 13); ctx.stroke();
    ctx.beginPath(); ctx.rect(13, -116, 14, 11); ctx.stroke();
    ctx.strokeStyle = 'rgba(146, 92, 36, 0.8)';
    ctx.beginPath();
    ctx.moveTo(0, -128); ctx.lineTo(0, -52);
    ctx.stroke();
    ctx.restore();
    // 的（ターゲットマーク）
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, -90, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -90, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, -90, 4.6, 0, Math.PI * 2); ctx.fill();
    // ボタン
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(-12, -121, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    drawSmileDummyLimb(ctx, 29, -108, 46, -98, rHand[0], rHand[1], 13);

    if (hurt) {
        drawSmileDummyBurst(ctx, -30, -108, t, heavy ? 2 : 1, 36);
        drawSmileDummyBurst(ctx, 30, -108, t + 3, heavy ? 2 : 1, 36);
        drawSmileDummyBurst(ctx, 0, -62, t + 6, 1, 30);
    }

    // 頭（顔は drawRealisticHead → drawSmileDummyHead の1箇所のみ）
    drawRealisticHead(ctx, SMILE_DUMMY_ID, 0, -118, 1.75, hurt, {
        faceState: fs,
        isLowHp: false,
        damageRatio: damageRatio,
        animTime: t
    });

    ctx.restore();
    ctx.restore();
}

const CHARACTER_BODY_RENDERERS = {
    ryuji:     drawRyujiOrTakeshi_body,
    takeshi:   drawRyujiOrTakeshi_body,
    aiki:      drawAiki_body,
    smiledummy: drawSmileDummy_body,
    sayuri:    drawSayuri_body,
    hanako:    drawHanako_body,
    keita:     drawKeita_body,
    ume:       drawUme_body,
    tyrant:    drawTyrant_body,
    gallo:     drawGallo_body,
    incho:     drawIncho_body,
    baby:      drawBaby_body,
    dragon:    drawDragon_body,
    bacteria:  drawBacteria_body,
    maou:      drawMaou_body,
    gensan:    drawGensan_body,
    kraken:    drawKraken_body,
    drskull:   drawDrSkull_body,
    totonoi:   drawTotonoi_body,
    stretcher: drawStretcher_body,
    roentgen:  drawRoentgen_body,
    traffic:   drawTraffic_body,
    slotjack:  drawSlotJack_body,
    phantom:   drawPhantom_body,
    chronos:   drawChronos_body,
    pulserobo: drawPulseRobo_body,
    vending:   drawVending_body,
    doppel:    drawDoppel_body,
    gigapump:  drawGigaPump_body,
    venus:     drawVenus_body,
    abyss:     drawAbyss_body,
    helios:    drawHelios_body,
    musashi:   drawMusashi_body,
    father:    drawFather_body,
    matron:    drawMatron_body
};

const CHARACTER_SHIELD_COLORS = {
    maou:     ['rgba(239, 68, 68, 0.85)',  'rgba(153, 27, 27, 0.28)'],
    venus:    ['rgba(239, 68, 68, 0.85)',  'rgba(153, 27, 27, 0.28)'],
    abyss:    ['rgba(239, 68, 68, 0.85)',  'rgba(153, 27, 27, 0.28)'],
    helios:   ['rgba(239, 68, 68, 0.85)',  'rgba(153, 27, 27, 0.28)'],
    bacteria: ['rgba(74, 222, 128, 0.88)', 'rgba(6, 95, 70, 0.28)'],
    dragon:   ['rgba(251, 146, 60, 0.88)', 'rgba(194, 65, 12, 0.28)'],
    baby:     ['rgba(163, 230, 53, 0.88)', 'rgba(63, 98, 18, 0.28)'],
    incho:    ['rgba(250, 204, 21, 0.88)', 'rgba(202, 138, 4, 0.26)'],
    tyrant:   ['rgba(34, 211, 238, 0.85)', 'rgba(8, 145, 178, 0.24)'],
    gallo:    ['rgba(56, 189, 248, 0.8)',  'rgba(14, 165, 233, 0.22)'],
    sayuri:   ['rgba(244, 114, 182, 0.85)','rgba(236, 72, 153, 0.22)'],
    hanako:   ['rgba(244, 63, 94, 0.85)',  'rgba(153, 27, 27, 0.28)'],
    keita:    ['rgba(52, 211, 153, 0.85)', 'rgba(16, 185, 129, 0.24)'],
    ume:      ['rgba(163, 230, 53, 0.85)', 'rgba(101, 163, 13, 0.24)'],
    aiki:     ['rgba(244, 63, 94, 0.85)',  'rgba(251, 113, 133, 0.24)'],
    smiledummy: ['rgba(251, 191, 36, 0.85)', 'rgba(253, 224, 71, 0.2)']
};

function renderFighter(fighter, ctx) {
    if (fighter.isP1 && gensanChiliPools.length > 0) {
        for (let pIdx = 0; pIdx < gensanChiliPools.length; pIdx++) {
            const pool = gensanChiliPools[pIdx];
            ctx.save();
            const oilGrad = ctx.createRadialGradient(pool.x, GROUND_Y, 6, pool.x, GROUND_Y, pool.radius);
            oilGrad.addColorStop(0, 'rgba(239, 68, 68, 0.88)');
            oilGrad.addColorStop(0.65, 'rgba(234, 88, 12, 0.72)');
            oilGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
            ctx.fillStyle = oilGrad;
            ctx.beginPath();
            ctx.ellipse(pool.x, GROUND_Y + 2, pool.radius, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    const renderY = Math.min(GROUND_Y, fighter.y);
    if ((fighter._swallowedTimer || 0) > 0 && fighter.state !== 'ko') {
        if ((!fighter.isP1 || !player2) && typeof BABCharRegistry !== 'undefined') {
            BABCharRegistry.renderEffects(ctx);
        }
        return;
    }
    const isPhantomStealthed = (fighter.id === 'phantom' && fighter.isInvisible && fighter.state !== 'ko' && fighter.state !== 'knockdown' && gameState === 'playing');
    const isAddonChar = (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(fighter.id));
    const bodyRenderer = CHARACTER_BODY_RENDERERS[fighter.id] ||
        (isAddonChar ? BABCharRegistry.getBodyRenderer(fighter.id) : drawRyujiOrTakeshi_body);
    const isGiantBoss = (fighter.id === 'maou' || fighter.id === 'venus' || fighter.id === 'abyss' || fighter.id === 'helios') ||
        (isAddonChar && BABCharRegistry.isGiant(fighter.id));
    const bossScale = isGiantBoss ? 1.75 : 1.0;

    if (fighter.state === 'knockdown' && !fighter.knockdownLanded && !fighter.isGrounded) {
        if (fighter._lastKdSimTick !== fighter.animTime) {
            fighter._lastKdSimTick = fighter.animTime;
            fighter._airKnockdownTicks = (fighter._airKnockdownTicks || 0) + 1;
        }
    } else {
        fighter._airKnockdownTicks = 0;
    }

    const activeFaceState = resolveFighterFaceState(fighter, fighter.state);
    const activeLowHp = isFighterLowHpPinch(fighter);
    fighter.faceState = activeFaceState;
    fighter.isLowHpPinch = activeLowHp;

    if (activeFaceState === 'heavyHit') {
        if (fighter._prevRenderedFaceState !== 'heavyHit') fighter._heavySprayBursts = 0;
        if ((fighter._heavySprayBursts || 0) < 3 && fighter._lastSprayAnim !== fighter.animTime && typeof pushParticle === 'function') {
            fighter._heavySprayBursts = (fighter._heavySprayBursts || 0) + 1;
            fighter._lastSprayAnim = fighter.animTime;
            for (let si = 0; si < 7; si++) {
                pushParticle({
                    x: fighter.x - fighter.facing * (4 + (si % 3) * 5),
                    y: renderY - 164 * bossScale + (si % 3) * 6,
                    vx: -fighter.facing * (4.6 + (si % 5) * 1.45),
                    vy: -2.2 - (si % 4) * 1.15,
                    size: 2.4 + (si % 3) * 0.85,
                    color: creatureSprayColors(fighter.id)[si % 2],
                    life: 20 + (si % 3) * 4,
                    maxLife: 24
                });
            }
        }
    } else {
        fighter._heavySprayBursts = 0;
    }
    fighter._prevRenderedFaceState = activeFaceState;

    const drawFighterPoseWithMotion = () => {
        const origState = fighter.state;
        const isInvuln = (fighter.invincibleTimer || 0) > 0 && gameState === 'playing';
        fighter._trueState = origState;
        _activeHeadExprCtx = {
            id: fighter.id,
            fighter: fighter,
            faceState: activeFaceState,
            isLowHp: activeLowHp,
            animTime: fighter.animTime || 0,
            hairSway: fighter._hairSpringAngle || 0,
            eyeSwellLevel: fighter.id === 'aiki' ? (fighter.eyeSwellLevel || 0) : 0,
            damageRatio: (fighter.maxHp > 0) ? (1 - Math.max(0, fighter.hp) / fighter.maxHp) : 0,
            isSuperLaser: (fighter.id === 'aiki' && origState === 'attack' && fighter.attackType === 'super')
        };
        ctx.save();
        applyCreatureReactionTransform(ctx, fighter, activeFaceState, bossScale);
        if (isInvuln) {
            ctx.globalAlpha = (fighter.animTime % 4 < 2) ? 0.40 : 0.86;
        }
        try {
            if (origState === 'knockdown') {
                if (!fighter.knockdownLanded && !fighter.isGrounded && (fighter._airKnockdownTicks || 0) < 10) {
                    const pAir = (fighter._airKnockdownTicks || 0) / 10;
                    const pivotY = -88 * bossScale;
                    ctx.translate(0, pivotY);
                    ctx.rotate(-pAir * 0.58);
                    ctx.translate(0, -pivotY);
                    fighter.state = 'hit';
                    bodyRenderer.call(fighter, ctx);
                } else {
                    fighter.state = 'ko';
                    bodyRenderer.call(fighter, ctx);
                }
            } else if (origState === 'wakeup') {
                if (fighter.wakeupType === 'roll') {
                    const p = Math.max(0, Math.min(1, (fighter.wakeupTimer || 0) / BACKROLL_FRAMES));
                    const pivotY = -52 * bossScale;
                    ctx.translate(0, pivotY);
                    ctx.rotate(-p * Math.PI * 1.65);
                    ctx.translate(0, -pivotY);
                    fighter.state = 'crouch';
                    bodyRenderer.call(fighter, ctx);
                } else {
                    const p = 1 - Math.max(0, Math.min(1, (fighter.wakeupTimer || 0) / WAKEUP_FRAMES));
                    ctx.translate(0, (1 - p) * 20);
                    fighter.state = p < 0.55 ? 'crouch' : 'idle';
                    bodyRenderer.call(fighter, ctx);
                }
            } else {
                bodyRenderer.call(fighter, ctx);
            }
        } finally {
            fighter.state = origState;
            _activeHeadExprCtx = null;
        }
        ctx.restore();
    };

    if ((fighter.justLinkFlashTimer || 0) > 0) {
        ctx.save();
        const jProg = Math.min(1, fighter.justLinkFlashTimer / 14);
        ctx.globalAlpha = jProg * 0.45;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(fighter.x, renderY - 102, 56 + (1 - jProg) * 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    if ((fighter.commandFlashTimer || 0) > 0) {
        ctx.save();
        const prog = Math.min(1, fighter.commandFlashTimer / 20);
        const glowCol = fighter.commandFlashColor || '#fde047';
        const gRad = 86 + (1 - prog) * 34;
        const cg = ctx.createRadialGradient(fighter.x, renderY - 102, 12, fighter.x, renderY - 102, gRad);
        cg.addColorStop(0, 'rgba(255, 255, 255, ' + (prog * 0.58).toFixed(2) + ')');
        cg.addColorStop(0.55, glowCol);
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = prog * 0.62;
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(fighter.x, renderY - 102, gRad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    if (fighter.isDashing && fighter.state === 'walk' && fighter.dashDir) {
        ctx.save();
        const dDir = fighter.dashDir;
        const isBackD = (dDir === -fighter.facing);
        ctx.strokeStyle = isBackD ? 'rgba(148, 163, 184, 0.72)' : 'rgba(56, 189, 248, 0.78)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        for (let sl = 0; sl < 4; sl++) {
            const sy = renderY - 32 - sl * 36 + Math.sin((frameCounter + sl * 7) * 0.6) * 4;
            const sx = fighter.x - dDir * (22 + (sl % 2) * 14);
            const slen = 28 + ((frameCounter * 5 + sl * 13) % 24);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - dDir * slen, sy);
            ctx.stroke();
        }
        ctx.restore();
    }

    if (isPhantomStealthed) {
        ctx.save();
        ctx.translate(fighter.x, renderY);
        ctx.scale(fighter.facing, 1);
        drawFighterPoseWithMotion();
        ctx.restore();
    } else {
        if (fighter.state === 'attack' || fighter.state === 'knockdown' || (fighter.state === 'wakeup' && fighter.wakeupType === 'roll') || Math.abs(fighter.vx) > 6.5) {
            for (let i = 0; i < fighter.afterimages.length; i++) {
                const ai = fighter.afterimages[i];
                ctx.save();
                ctx.translate(ai.x, Math.min(GROUND_Y, ai.y));
                ctx.scale(ai.facing, 1);
                ctx.fillStyle = fighter.isP1 ? `rgba(56, 189, 248, ${ai.alpha * 0.45})` : `rgba(244, 63, 94, ${ai.alpha * 0.45})`;
                ctx.beginPath();
                ctx.ellipse(0, -92, 34, 82, 0.08, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        ctx.save();
        ctx.translate(fighter.x, renderY);

        const shadowScale = Math.max(0.45, 1 - (GROUND_Y - renderY) / 260) * (isGiantBoss ? 1.85 : 1.0);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(0, GROUND_Y - renderY, 54 * shadowScale, 13 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.scale(fighter.facing, 1);

        const onlineOn = (typeof isOnlineActive === 'function' && isOnlineActive());
        const auraIdToRender = onlineOn ? (fighter.auraId || 'none') : (fighter.isP1 ? equippedAuraId : 'none');
        if (auraIdToRender !== 'none') {
            const auraObj = AURA_CATALOG.find(a => a.id === auraIdToRender);
            if (auraObj) {
                ctx.save();
                const pulse = Math.sin(fighter.animTime * 0.18) * 7;
                const grad = ctx.createRadialGradient(0, -100, 12, 0, -100, 92 + pulse);
                grad.addColorStop(0, auraObj.color1);
                grad.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.ellipse(0, -100, 68 + pulse, 112 + pulse, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        if (fighter.state === 'attack' && fighter.attackType === 'special' && fighter.attackFrame < 23) {
            ctx.save();
            const centerY = -105 * bossScale;
            const pulse = Math.sin(fighter.animTime * 0.85) * 9;
            const auraGrad = ctx.createRadialGradient(0, centerY, 12 * bossScale, 0, centerY, (98 + pulse) * bossScale);
            auraGrad.addColorStop(0, 'rgba(255, 40, 80, 0.68)');
            auraGrad.addColorStop(0.55, 'rgba(225, 29, 72, 0.42)');
            auraGrad.addColorStop(1, 'rgba(159, 18, 57, 0)');
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.ellipse(0, centerY, (78 + pulse) * bossScale, (118 + pulse * 0.6) * bossScale, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = fighter.isVulnerableToCounter ? '#fda4af' : 'rgba(251, 113, 133, 0.9)';
            ctx.lineWidth = (fighter.isVulnerableToCounter ? 4.2 : 2.8) * bossScale;
            ctx.beginPath();
            ctx.ellipse(0, centerY, (66 + pulse * 0.8) * bossScale, (106 + pulse * 0.5) * bossScale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        if (fighter.state === 'attack' && fighter.attackType === 'super') {
            ctx.save();
            const centerY = -105 * bossScale;
            ctx.strokeStyle = '#fbbf24';
            ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
            ctx.lineWidth = 4 * bossScale;
            ctx.beginPath();
            ctx.ellipse(0, centerY, 82 * bossScale, 122 * bossScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        if (fighter.debuffTimer > 0 && fighter.activeDebuff) {
            const debuffAura = AURA_CATALOG.find(a => a.id === fighter.activeDebuff);
            if (debuffAura) {
                ctx.save();
                ctx.strokeStyle = debuffAura.color2;
                ctx.lineWidth = 2.8;
                ctx.setLineDash([7, 5]);
                const dPulse = Math.sin(fighter.animTime * 0.25) * 5;
                ctx.beginPath();
                ctx.ellipse(0, -90, 48 + dPulse, 85 + dPulse, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.scale(fighter.facing, 1);
                ctx.font = '900 11px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                const headTagY = isGiantBoss ? -295 : -198;
                ctx.fillStyle = 'rgba(9, 10, 15, 0.85)';
                ctx.strokeStyle = debuffAura.color2;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-72, headTagY - 13, 144, 18, 6);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = debuffAura.color2;
                ctx.fillText(debuffAura.debuffLabel, 0, headTagY);
                ctx.restore();
            }
        }

        if (fighter.infectionTimer > 0) {
            ctx.save();
            const infPulse = Math.sin(fighter.animTime * 0.35) * 6;
            ctx.strokeStyle = '#a3e635';
            ctx.fillStyle = 'rgba(132, 204, 22, 0.16)';
            ctx.lineWidth = 3.0;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.ellipse(0, -90, 52 + infPulse, 88 + infPulse * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.scale(fighter.facing, 1);
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            const moveMap = { light: '弱', heavy: '強', special: '崩', super: '超必殺' };
            const sealedLbl = moveMap[fighter.infectedSealedMove] || '技';
            const tagY = isGiantBoss ? -316 : -218;
            ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
            ctx.strokeStyle = '#a3e635';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(-94, tagY - 13, 188, 18, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ecfccb';
            ctx.fillText(`🦠感染:操作あべこべ＆【${sealedLbl}】封印(${(fighter.infectionTimer / 60).toFixed(1)}s)`, 0, tagY);
            ctx.restore();
        }

        const isBuried = (fighter.buriedTimer || 0) > 0 && fighter.state !== 'ko';
        if (isBuried) {
            ctx.save();
            ctx.fillStyle = 'rgba(28, 12, 4, 0.85)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 44 * bossScale, 10 * bossScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.rect(-180 * bossScale, -380 * bossScale, 360 * bossScale, 381 * bossScale);
            ctx.clip();
            const wig = Math.sin((fighter.animTime || 0) * 0.65);
            ctx.translate(wig * 2.6, 74 * bossScale);
            ctx.rotate(wig * 0.045);
            drawFighterPoseWithMotion();
            ctx.restore();

            // 手前の3D盛り土＋小石・じたばた土しぶき
            ctx.save();
            const moundGrad = _cGrad(ctx, 'aiki_buried_mound', 'linear', [-48, -20, 48, 8], [
                [0, '#b45309'],
                [0.5, '#78350f'],
                [1, '#451a03']
            ]);
            ctx.fillStyle = moundGrad;
            ctx.strokeStyle = '#290f02';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, -3, 46 * bossScale, 15 * bossScale, 0, Math.PI, Math.PI * 2);
            ctx.lineTo(46 * bossScale, 5);
            ctx.lineTo(-46 * bossScale, 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#92400e';
            const clodX = [-28, -12, 4, 21, 33];
            for (let c = 0; c < clodX.length; c++) {
                ctx.beginPath();
                ctx.arc(clodX[c] * bossScale, -1 - (c % 2) * 3, (4.8 - (c % 2) * 1.1) * bossScale, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.strokeStyle = '#fcd34d';
            ctx.lineWidth = 1.6;
            const fl = ((fighter.animTime || 0) % 12 < 6) ? 1 : -1;
            ctx.beginPath();
            ctx.moveTo(-42 * bossScale, -16 * bossScale); ctx.lineTo(-50 * bossScale, (-22 + fl * 2) * bossScale);
            ctx.moveTo(42 * bossScale, -16 * bossScale); ctx.lineTo(50 * bossScale, (-22 - fl * 2) * bossScale);
            ctx.stroke();
            ctx.restore();
        } else {
            drawFighterPoseWithMotion();
        }

        // STEP 3: アーキタイプ・固有派生技・トリッキー道具の攻撃軌道エフェクト
        if (fighter.state === 'attack' && typeof fighter.getCurrentMove === 'function') {
            const mv = fighter.getCurrentMove();
            if (mv && fighter.attackFrame >= mv.startup - 1 && fighter.attackFrame <= mv.activeEnd + 2) {
                drawVariantAttackFX(fighter, mv, ctx, bossScale);
            }
        }
        if (fighter.id === 'aiki' && fighter.state === 'attack' && fighter.attackType === 'super') {
            drawAikiSuperEyeBeam(fighter, ctx);
        }

        // STEP 4: 後方受け身トレイル & ダウン/起き上がり無敵の白い輪郭オーラ
        if (fighter.state === 'wakeup' && fighter.wakeupType === 'roll') {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.lineWidth = 3.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.arc(0, -52 * bossScale, 52 * bossScale, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((fighter.invincibleTimer || 0) > 0 && gameState === 'playing' && (fighter.state === 'knockdown' || fighter.state === 'wakeup')) {
            ctx.save();
            const invBlink = (fighter.animTime % 6 < 3);
            const isDown = (fighter.state === 'knockdown');
            const rx = (isDown ? 74 : 48) * bossScale;
            const ry = (isDown ? 28 : 84) * bossScale;
            const cy = (isDown ? -24 : -86) * bossScale;
            ctx.fillStyle = invBlink ? 'rgba(224, 242, 254, 0.22)' : 'rgba(255, 255, 255, 0.12)';
            ctx.beginPath();
            ctx.ellipse(0, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = invBlink ? '#ffffff' : '#bae6fd';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        if (fighter.state === 'dizzy') {
            for (let i = 0; i < 3; i++) {
                const ang = fighter.animTime * 0.14 + (i * Math.PI * 2) / 3;
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(Math.cos(ang) * 28, -195 + Math.sin(ang) * 8, 5.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        const oppForShield = fighter.isP1 ? player2 : player1;
        const showShield = (fighter.state === 'crouch') || (fighter.guardStunTimer > 0) ||
            (fighter.guardStance === 'stand' && oppForShield && oppForShield.state === 'attack');
        if (showShield) {
            const shieldPair = CHARACTER_SHIELD_COLORS[fighter.id] || ['rgba(56, 189, 248, 0.8)', 'rgba(14, 165, 233, 0.22)'];
            ctx.strokeStyle = shieldPair[0];
            ctx.fillStyle = shieldPair[1];
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(22, fighter.state === 'crouch' ? -68 : -106, 54, -Math.PI * 0.42, Math.PI * 0.42);
            ctx.fill();
            ctx.stroke();
        }

        // STEP 2: ⚡ JUST GUARD 衝撃波エフェクト
        if ((fighter.justGuardFlash || 0) > 0) {
            ctx.save();
            const prog = 1 - fighter.justGuardFlash / 18;
            ctx.globalAlpha = Math.max(0, 1 - prog);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(26, -98, 42 + prog * 58, -Math.PI * 0.55, Math.PI * 0.55);
            ctx.stroke();
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(26, -98, 30 + prog * 46, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        ctx.restore();

        // STEP 2: ダウン / 起き上がり無敵ステータスバッジ
        if (gameState === 'playing' && (fighter.state === 'knockdown' || (fighter.state === 'wakeup' && (fighter.invincibleTimer || 0) > 0))) {
            ctx.save();
            ctx.translate(fighter.x, renderY - (fighter.state === 'knockdown' ? 76 : 165 * bossScale));
            const isDownPrompt = fighter.state === 'knockdown';
            const badgeText = isDownPrompt
                ? (fighter.isP1 ? '⬇ DOWN [◀後転 / 弱・強:反撃]' : '⬇ DOWN（無敵中）')
                : (fighter.wakeupType === 'roll' ? '↩ 後方受け身（無敵）' : '🛡️ 起き上がり無敵');
            const bCol = isDownPrompt ? '#fb923c' : '#fde047';
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            const boxW = isDownPrompt && fighter.isP1 ? 168 : 112;
            ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
            ctx.strokeStyle = bCol;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(-boxW / 2, -13, boxW, 17, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = bCol;
            ctx.fillText(badgeText, 0, -1);
            ctx.restore();
        }
    }

    if ((fighter.buriedTimer || 0) > 0 && fighter.state !== 'ko' && gameState === 'playing') {
        ctx.save();
        ctx.translate(fighter.x, renderY - 126 * bossScale);
        ctx.fillStyle = 'rgba(9, 10, 15, 0.90)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(-78, -12, 156, 17, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🕳️ 生き埋め拘束中!! ${(fighter.buriedTimer / 60).toFixed(1)}s`, 0, 0);
        ctx.restore();
    }

    if (fighter.id === 'aiki' && fighter.state !== 'ko' && gameState === 'playing' && (fighter.eyeSwellLevel || 0) > 0) {
        ctx.save();
        const lv = fighter.eyeSwellLevel;
        ctx.translate(fighter.x, renderY - 242);
        const col = lv >= 4 ? '#f43f5e' : (lv >= 2 ? '#fb7185' : '#fda4af');
        const txt = lv >= 4 ? '🐟 出目金Lv.4 MAX!!' : `👁️ 目腫れ Lv.${lv}`;
        ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-64, -12, 128, 17, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
    }

    if (!fighter.isP1 || !player2) {
        if (typeof aikiSummons !== 'undefined' && aikiSummons.length > 0 && typeof drawAikiSummons === 'function') {
            drawAikiSummons(ctx);
        }
        if (typeof aikiStewPots !== 'undefined' && aikiStewPots.length > 0 && typeof drawAikiStewPots === 'function') {
            drawAikiStewPots(ctx);
        }
        if (typeof aikiVisualEffects !== 'undefined' && aikiVisualEffects.length > 0 && typeof drawAikiVisualEffects === 'function') {
            drawAikiVisualEffects(ctx);
        }
        if (typeof BABCharRegistry !== 'undefined') {
            BABCharRegistry.renderEffects(ctx);
        }
    }

    if (fighter.id === 'traffic' && fighter.state !== 'ko' && gameState === 'playing') {
        ctx.save();
        ctx.translate(fighter.x, renderY - 195);
        const mode = fighter.trafficColor || 'green';
        const badgeCol = mode === 'red' ? '#ef4444' : (mode === 'yellow' ? '#facc15' : '#10b981');
        const badgeTxt = mode === 'red' ? '🔴赤信号:動くと違反雷撃!' : (mode === 'yellow' ? '🟡黄信号:ゲージ加速中' : '🟢青信号:スピードUP');
        ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
        ctx.strokeStyle = badgeCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-68, -12, 136, 17, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = badgeCol;
        ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(badgeTxt, 0, 0);
        ctx.restore();
    }

    if (fighter.id === 'slotjack' && fighter.state !== 'ko' && gameState === 'playing') {
        ctx.save();
        ctx.translate(fighter.x, renderY - 195);
        const isFev = (fighter.slotFeverTimer || 0) > 0;
        const rArr = fighter.slotReels || ['7', '7', '7'];
        ctx.fillStyle = 'rgba(9, 10, 15, 0.9)';
        ctx.strokeStyle = isFev ? '#f43f5e' : '#facc15';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-66, -12, 132, 17, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isFev ? '#fde047' : '#ffffff';
        ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isFev ? '🎰 777 FEVER!! (攻撃1.6倍)' : (`🎰出目: [${rArr.join('|')}]`), 0, 0);
        ctx.restore();
    }

    if (fighter.id === 'matron' && fighter.state !== 'ko' && gameState === 'playing') {
        ctx.save();
        ctx.translate(fighter.x, renderY - 196);
        const drainPerFrame = fighter.maxHp / (26 * 60);
        const remainSec = Math.max(0, Math.ceil(fighter.hp / Math.max(0.01, drainPerFrame * 60)));
        ctx.fillStyle = 'rgba(9, 10, 15, 0.90)';
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-78, -12, 156, 17, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = remainSec <= 8 ? '#ef4444' : '#fbcfe8';
        ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`👓全攻撃反射! (過労自滅まで残り${remainSec}秒)`, 0, 0);
        ctx.restore();
    }

    if (fighter.timeStopTimer > 0 || fighter.freezeTimer > 0 || fighter.zeroGravityTimer > 0 || fighter.xrayExposedTimer > 0 || fighter.inkBlindTimer > 0 || (fighter.saunaHeatStacks || 0) > 0) {
        ctx.save();
        ctx.translate(fighter.x, renderY);
        if (fighter.freezeTimer > 0) {
            const fSrc = fighter.freezeSource || 'vending';
            const isMashIce = !!(fighter.freezeMashable && fSrc === 'vending');
            const iceJx = (isMashIce && (fighter.freezeMashShake || 0) > 0) ? Math.sin(frameCounter * 3.1) * 5.5 : 0;
            ctx.save();
            ctx.translate(iceJx, 0);
            if (fSrc === 'vending') {
                // 暴走自販機のみ青い氷ブロック（弱連打ヒビ割れ脱出）
                ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
                ctx.strokeStyle = '#bae6fd';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(-42, 0); ctx.lineTo(-28, -155); ctx.lineTo(0, -185); ctx.lineTo(32, -150); ctx.lineTo(42, 0);
                ctx.closePath(); ctx.fill(); ctx.stroke();

                if (isMashIce) {
                    const cracked = 1 - Math.min(1, fighter.freezeTimer / 90);
                    if (cracked > 0.18) {
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 2.0;
                        ctx.beginPath();
                        ctx.moveTo(-14, -148); ctx.lineTo(4, -112); ctx.lineTo(-8, -76);
                        if (cracked > 0.45) {
                            ctx.moveTo(22, -135); ctx.lineTo(2, -96); ctx.lineTo(18, -52);
                        }
                        if (cracked > 0.72) {
                            ctx.moveTo(-26, -72); ctx.lineTo(14, -64); ctx.lineTo(-10, -24);
                        }
                        ctx.stroke();
                    }
                    const blink = (frameCounter % 16) < 10;
                    ctx.fillStyle = blink ? 'rgba(14, 116, 144, 0.92)' : 'rgba(15, 23, 42, 0.88)';
                    ctx.strokeStyle = blink ? '#fde047' : '#7dd3fc';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.roundRect(-56, -214, 112, 20, 6); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = blink ? '#fde047' : '#e0f2fe';
                    ctx.font = '900 10px "Noto Sans JP", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('❄️ 弱連打で脱出!!', 0, -200);
                }
            } else if (fSrc === 'yamakage') {
                // ヤマカゲ：泥沼＆黄色×黒の KEEP OUT 規制線テープ巻き付き（氷なし！）
                ctx.fillStyle = 'rgba(69, 26, 3, 0.85)';
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(0, -4, 46, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                [[-38, -115, 38, -82], [38, -118, -38, -78], [-34, -52, 34, -34]].forEach(([x1, y1, x2, y2]) => {
                    ctx.strokeStyle = '#09090b'; ctx.lineWidth = 10;
                    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7; ctx.setLineDash([8, 6]);
                    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                    ctx.setLineDash([]);
                });
                ctx.fillStyle = 'rgba(9, 9, 11, 0.88)'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-48, -196, 96, 18, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 9.5px "Noto Sans JP", monospace'; ctx.textAlign = 'center';
                ctx.fillText('🚧 KEEP OUT 拘束', 0, -184);
            } else if (fSrc === 'drkirameki') {
                // Dr.キラメキ：真っ白な特大「術後ガーゼ＆包帯＋赤十字」（氷なし！）
                ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
                ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.roundRect(-34, -158, 68, 46, 8); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(-4, -149, 8, 28); ctx.fillRect(-14, -139, 28, 8);
                ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(0, -134, 48 + Math.sin(frameCounter * 0.35) * 4, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(76, 5, 25, 0.9)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-52, -198, 104, 18, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 9.5px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('🩹 ダウンタイム中!!', 0, -186);
            } else if (fSrc === 'brokerleak') {
                // ブローカー・リーク：ネオンピンク＆赤の光ファイバー拘束＋デジタル警告枠（氷なし！）
                ctx.strokeStyle = (frameCounter % 8 < 4) ? '#ef4444' : '#ec4899';
                ctx.lineWidth = 2.6;
                ctx.strokeRect(-42, -168, 84, 162);
                for (let k = 0; k < 3; k++) {
                    const yy = -132 + k * 42;
                    ctx.beginPath(); ctx.moveTo(-44, yy); ctx.quadraticCurveTo(0, yy + 14, 44, yy - 8); ctx.stroke();
                }
                ctx.fillStyle = 'rgba(24, 6, 36, 0.92)'; ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(-52, -198, 104, 18, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a'; ctx.font = '900 9.5px monospace'; ctx.textAlign = 'center';
                ctx.fillText('🔌 HACKED!!', 0, -186);
            } else if (fSrc === 'bsodzero') {
                // BSOD-ZERO：青い「応答なし」エラー枠＆回転砂時計ロード（氷なし！）
                ctx.fillStyle = 'rgba(0, 51, 204, 0.28)';
                ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2.4;
                ctx.fillRect(-44, -172, 88, 166); ctx.strokeRect(-44, -172, 88, 166);
                ctx.fillStyle = '#000080'; ctx.fillRect(-44, -172, 88, 18);
                ctx.fillStyle = '#ffffff'; ctx.font = '900 9px monospace'; ctx.textAlign = 'center';
                ctx.fillText('⏳ NOT RESPONDING', 0, -160);
            } else {
                // その他の汎用拘束：氷ではなく黄色×紫のリング＆鎖エフェクト
                const p = Math.sin(frameCounter * 0.3) * 4;
                ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3.2; ctx.setLineDash([7, 5]);
                ctx.beginPath(); ctx.ellipse(0, -90, 46 + p, 14, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.ellipse(0, -45, 42 - p, 12, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = 'rgba(24, 10, 38, 0.9)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(-42, -196, 84, 18, 5); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 9.5px monospace'; ctx.textAlign = 'center';
                ctx.fillText('⚡ BIND!!', 0, -184);
            }
            ctx.restore();
        }
        if (fighter.timeStopTimer > 0) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(0, -110, 56, 0, Math.PI * 2); ctx.stroke();
        }
        if (fighter.zeroGravityTimer > 0) {
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 4]);
            ctx.beginPath(); ctx.ellipse(0, -90, 54, 82, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
        }
        if (fighter.xrayExposedTimer > 0) {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(-28, -155, 56, 130);
            for (let ry = -125; ry <= -75; ry += 12) {
                ctx.beginPath(); ctx.moveTo(-18, ry); ctx.lineTo(18, ry); ctx.stroke();
            }
        }
        if (fighter.inkBlindTimer > 0) {
            ctx.fillStyle = 'rgba(9, 10, 15, 0.78)';
            ctx.beginPath();
            ctx.arc(-12, -125, 16, 0, Math.PI * 2);
            ctx.arc(14, -110, 14, 0, Math.PI * 2);
            ctx.fill();
        }
        if ((fighter.saunaHeatStacks || 0) > 0) {
            ctx.fillStyle = '#fb923c';
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('♨️熱波 x' + fighter.saunaHeatStacks + (fighter.saunaHeatStacks >= 2 ? ' (水風呂で整い気絶!)' : ''), 0, -172);
        }
        ctx.restore();
    }

    if (fighter.isP1) {
        for (let i = 0; i < venusDelayedBombs.length; i++) {
            const b = venusDelayedBombs[i];
            const prog = 1 - (b.timer / b.maxTimer);
            const pulseR = 22 + Math.sin(frameCounter * 0.55) * 6;
            ctx.save();
            ctx.translate(b.x, b.y);
            drawVenusPlanetCore(ctx, 0, 0, pulseR, frameCounter * 3, prog > 0.65, true);
            ctx.restore();
        }
        for (let j = 0; j < venusVisualExplosions.length; j++) {
            const ex = venusVisualExplosions[j];
            const p = 1 - (ex.life / ex.maxLife);
            const rad = Math.max(5, ex.maxRadius * p);
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - p);
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.arc(ex.x, ex.y, rad, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
    }
}

function drawSlantedHudPath(ctx, x, y, w, h, leftSkew, rightSkew) {
    ctx.beginPath();
    ctx.moveTo(x + Math.max(0, leftSkew), y);
    ctx.lineTo(x + w + Math.min(0, rightSkew), y);
    ctx.lineTo(x + w + Math.max(0, rightSkew), y + h);
    ctx.lineTo(x + Math.min(0, leftSkew), y + h);
    ctx.closePath();
}

function drawArcadeHpBar(ctx, x, y, w, h, fighter, isLeft) {
    const ls = isLeft ? 0 : 12;
    const rs = isLeft ? -12 : 0;
    const hpRatio = Math.max(0, Math.min(1, fighter.hp / Math.max(1, fighter.maxHp)));
    const delayRatio = Math.max(hpRatio, Math.min(1, fighter.displayHp / Math.max(1, fighter.maxHp)));

    // メタリック外枠＋暗色トレイ
    ctx.save();
    drawSlantedHudPath(ctx, x - 3, y - 3, w + 6, h + 6, ls, rs);
    const frameGrad = ctx.createLinearGradient(0, y - 3, 0, y + h + 3);
    frameGrad.addColorStop(0, '#64748b');
    frameGrad.addColorStop(0.5, '#1e293b');
    frameGrad.addColorStop(1, '#475569');
    ctx.fillStyle = frameGrad;
    ctx.fill();

    drawSlantedHudPath(ctx, x, y, w, h, ls, rs);
    ctx.fillStyle = '#070b14';
    ctx.fill();
    ctx.clip();

    // 赤残像ダメージバー
    const delayW = w * delayRatio;
    if (delayW > 0.5) {
        ctx.fillStyle = '#dc2626';
        if (isLeft) ctx.fillRect(x + (w - delayW), y, delayW, h);
        else ctx.fillRect(x, y, delayW, h);
    }

    // 体力グラデーション（残量に応じて緑→黄→赤）
    const activeW = w * hpRatio;
    if (activeW > 0.5) {
        const hpGrad = ctx.createLinearGradient(0, y, 0, y + h);
        if (hpRatio <= 0.22) {
            const dangerGlow = (typeof frameCounter !== 'undefined' && (frameCounter % 12) < 6);
            hpGrad.addColorStop(0, dangerGlow ? '#fda4af' : '#fb7185');
            hpGrad.addColorStop(0.55, '#ef4444');
            hpGrad.addColorStop(1, '#991b1b');
        } else if (hpRatio <= 0.45) {
            hpGrad.addColorStop(0, '#fef08a');
            hpGrad.addColorStop(0.55, '#f59e0b');
            hpGrad.addColorStop(1, '#b45309');
        } else {
            hpGrad.addColorStop(0, '#86efac');
            hpGrad.addColorStop(0.52, '#22c55e');
            hpGrad.addColorStop(1, '#15803d');
        }
        ctx.fillStyle = hpGrad;
        if (isLeft) ctx.fillRect(x + (w - activeW), y, activeW, h);
        else ctx.fillRect(x, y, activeW, h);

        // 上面ハイライト光沢
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        if (isLeft) ctx.fillRect(x + (w - activeW), y + 1, activeW, 5);
        else ctx.fillRect(x, y + 1, activeW, 5);
    }

    // ゲージ目盛りライン（25%刻み）
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    for (let k = 1; k <= 3; k++) {
        ctx.fillRect(x + (w * k) / 4, y + h - 6, 1.5, 6);
    }
    ctx.restore();

    // ネオン枠線
    ctx.save();
    drawSlantedHudPath(ctx, x, y, w, h, ls, rs);
    ctx.strokeStyle = isLeft ? '#38bdf8' : '#f43f5e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
}

function drawArcadeSuperBar(ctx, x, y, w, h, fighter, isLeft) {
    const ratio = Math.max(0, Math.min(1, (fighter.meter || 0) / 100));
    const isMax = ratio >= 1;
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;

    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();

    const fillW = w * ratio;
    if (fillW > 0.5) {
        const mGrad = ctx.createLinearGradient(x, y, x + w, y);
        if (isMax) {
            const flash = (fc % 10) < 5;
            mGrad.addColorStop(0, flash ? '#fef08a' : '#f59e0b');
            mGrad.addColorStop(0.5, '#ffffff');
            mGrad.addColorStop(1, flash ? '#f59e0b' : '#fde047');
        } else if (isLeft) {
            mGrad.addColorStop(0, '#0284c7');
            mGrad.addColorStop(1, '#38bdf8');
        } else {
            mGrad.addColorStop(0, '#f43f5e');
            mGrad.addColorStop(1, '#be123c');
        }
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        if (isLeft) ctx.roundRect(x, y, fillW, h, 3);
        else ctx.roundRect(x + (w - fillW), y, fillW, h, 3);
        ctx.fill();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let k = 1; k <= 3; k++) {
        ctx.fillRect(x + (w * k) / 4, y + 1, 1.5, h - 2);
    }

    ctx.strokeStyle = isMax ? '#fde047' : '#64748b';
    ctx.lineWidth = isMax ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.stroke();

    if (isMax) {
        ctx.font = '900 9px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.fillStyle = (fc % 10) < 5 ? '#ffffff' : '#fde047';
        ctx.textAlign = isLeft ? 'left' : 'right';
        ctx.fillText('MAX', isLeft ? (x + w + 5) : (x - 5), y + h - 1);
    }
    ctx.restore();
}

function drawArcadeComboCounter(ctx, fighter, isLeft) {
    if (!fighter || fighter.comboCount < 2 || fighter.comboTimer <= 0) return;
    const fc = Math.max(0, fighter.comboTimer - 46);
    const popScale = 1 + fc * 0.032;
    const baseX = isLeft ? 34 : V_WIDTH - 34;

    ctx.save();
    ctx.translate(baseX, 146);
    ctx.scale(popScale, popScale);

    const cardW = 192;
    const cardX = isLeft ? -8 : -cardW + 8;
    const accent = isLeft ? '#38bdf8' : '#f43f5e';
    ctx.fillStyle = 'rgba(7, 11, 24, 0.82)';
    drawSlantedHudPath(ctx, cardX, -22, cardW, 56, isLeft ? 8 : 0, isLeft ? 0 : -8);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.font = '900 28px "Black Ops One", "Noto Sans JP", sans-serif';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 5;
    const comboStr = `${fighter.comboCount} HIT COMBO!!`;
    ctx.strokeText(comboStr, 0, 8);
    ctx.fillStyle = isLeft ? '#7dd3fc' : '#fda4af';
    ctx.fillText(comboStr, 0, 8);

    ctx.font = '900 13px "Noto Sans JP", sans-serif';
    ctx.lineWidth = 4;
    const dmgStr = `TOTAL ${fighter.comboDamage} DMG`;
    ctx.strokeText(dmgStr, isLeft ? 2 : -2, 28);
    ctx.fillStyle = '#fde047';
    ctx.fillText(dmgStr, isLeft ? 2 : -2, 28);
    ctx.restore();
}

function drawHudFighterPortrait(ctx, fighter, boxX, boxY, boxSize, isLeft) {
    if (!fighter) return;
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;
    const rawState = fighter._trueState || fighter.state;
    const fs = resolveFighterFaceState(fighter, rawState);
    const isLowHp = isFighterLowHpPinch(fighter);
    const superReady = (fighter.meter || 0) >= 100 && fs !== 'ko';

    if (fighter._hudLastHp !== undefined && fighter.hp < fighter._hudLastHp) {
        fighter._hudShakeFrames = (fs === 'heavyHit') ? 16 : 11;
    }
    fighter._hudLastHp = fighter.hp;
    if ((fighter._hudShakeFrames || 0) > 0 && fighter._hudShakeTick !== fc) {
        fighter._hudShakeTick = fc;
        fighter._hudShakeFrames--;
    }

    const isShakingHit = (fighter._hudShakeFrames || 0) > 0 || fs === 'hit' || fs === 'heavyHit';
    let jx = 0;
    let jy = 0;
    if (isShakingHit) {
        const mag = (fs === 'heavyHit' ? 3.6 : 2.2) * Math.max(0.45, (fighter._hudShakeFrames || 7) / 14);
        jx = Math.sin(fc * 2.9 + (isLeft ? 0 : 1.7)) * mag;
        jy = Math.cos(fc * 3.7) * mag * 0.7;
    }
    const bx = boxX + jx;
    const by = boxY + jy;
    const c = 7;

    const traceFrame = () => {
        ctx.beginPath();
        ctx.moveTo(bx + c, by);
        ctx.lineTo(bx + boxSize - c, by);
        ctx.lineTo(bx + boxSize, by + c);
        ctx.lineTo(bx + boxSize, by + boxSize - c);
        ctx.lineTo(bx + boxSize - c, by + boxSize);
        ctx.lineTo(bx + c, by + boxSize);
        ctx.lineTo(bx, by + boxSize - c);
        ctx.lineTo(bx, by + c);
        ctx.closePath();
    };

    ctx.save();
    traceFrame();
    const bgGrad = ctx.createLinearGradient(bx, by, bx, by + boxSize);
    bgGrad.addColorStop(0, isShakingHit ? '#7f1d1d' : (fs === 'ko' ? '#070a12' : '#0f172a'));
    bgGrad.addColorStop(1, isShakingHit ? '#230408' : '#020617');
    ctx.fillStyle = bgGrad;
    ctx.fill();

    ctx.save();
    traceFrame();
    ctx.clip();

    const glowGrad = ctx.createRadialGradient(
        bx + boxSize * 0.5, by + boxSize * 0.45, 3,
        bx + boxSize * 0.5, by + boxSize * 0.45, boxSize * 0.72
    );
    glowGrad.addColorStop(0, isShakingHit
        ? 'rgba(239, 68, 68, 0.48)'
        : (fs === 'ko'
            ? 'rgba(15, 23, 42, 0.25)'
            : (superReady ? 'rgba(250, 204, 21, 0.30)' : (isLeft ? 'rgba(56, 189, 248, 0.28)' : 'rgba(244, 63, 94, 0.28)'))));
    glowGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(bx, by, boxSize, boxSize);

    const id = fighter.id || 'ryuji';
    const addonDef = (typeof BABCharRegistry !== 'undefined') ? BABCharRegistry.get(id) : null;
    const isCompactFace = (id === 'ryuji' || id === 'takeshi');
    const aikiSw = (id === 'aiki') ? (fighter.eyeSwellLevel || 0) : 0;
    ctx.translate(bx + boxSize * 0.5, by + boxSize * (id === 'aiki' ? 0.80 : 0.84));
    if (!isLeft) ctx.scale(-1, 1);
    const headX = addonDef
        ? addonDef.portraitOffsetX
        : (isCompactFace ? -1.5 : (id === 'aiki' ? (aikiSw >= 4 ? -1.8 : (aikiSw >= 3 ? -1.4 : -0.6)) : 0));
    const headSc = addonDef
        ? addonDef.portraitScale
        : (isCompactFace ? 0.72 : (id === SMILE_DUMMY_ID ? 0.74 : id === 'aiki' ? (aikiSw >= 4 ? 0.56 : (aikiSw >= 3 ? 0.60 : 0.64)) : 0.62));
    drawRealisticHead(ctx, id, headX, 0, headSc, isShakingHit || fs === 'down' || fs === 'ko', {
        faceState: fs,
        isLowHp: isLowHp,
        fighter: fighter,
        isPortrait: true,
        glintAlpha: fighter._currentGlintAlpha || 0,
        hairSway: fighter._hairSpringAngle || 0,
        eyeSwellLevel: aikiSw,
        damageRatio: (fighter.maxHp > 0) ? (1 - Math.max(0, fighter.hp) / fighter.maxHp) : 0,
        animTime: fighter.animTime || 0,
        isSuperLaser: (id === 'aiki' && fighter.state === 'attack' && fighter.attackType === 'super')
    });
    ctx.restore();

    traceFrame();
    ctx.strokeStyle = isShakingHit
        ? ((fc % 4 < 2) ? '#fca5a5' : '#ef4444')
        : (fs === 'ko'
            ? '#475569'
            : (superReady ? ((fc % 12 < 6) ? '#fef08a' : '#f59e0b') : (isLeft ? '#38bdf8' : '#f43f5e')));
    ctx.lineWidth = (isShakingHit || superReady) ? 2.5 : 2.0;
    ctx.stroke();
    ctx.restore();
}

const TRAINING_BADGE_COLORS = {
    HIGH: '#38bdf8', MID: '#f59e0b', LOW: '#34d399', BREAK: '#e879f9', SUPER: '#fb7185'
};

// 練習モード：コンボがどこまで繋がったかをひと目で確認できる『🎯 COMBO TRACKER』パネル
function drawTrainingReadout(ctx) {
    if (typeof trainingState === 'undefined' || !trainingState) return;
    if (trainingState.showComboTracker === false) return;

    const ct = trainingState.comboTracker;
    const hasSteps = !!(ct && ct.steps && ct.steps.length > 0 && (ct.active || ct.holdTimer > 0));
    const hasBest = !!(ct && ct.bestHits > 0);

    // まだ1発も当てていない＆ベストも無い場合は直近の空振り技ログだけ軽く表示
    if (!hasSteps && !hasBest) {
        const lg = trainingState.log;
        if (!lg || !lg.name || lg.timer <= 0) return;
        const w = 340, h = 42, x = V_WIDTH / 2 - w / 2, y = 104;
        ctx.save();
        ctx.globalAlpha = Math.min(1, lg.timer / 36);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
        ctx.strokeStyle = TRAINING_BADGE_COLORS[lg.badge] || '#94a3b8';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = TRAINING_BADGE_COLORS[lg.badge] || '#94a3b8';
        ctx.beginPath(); ctx.roundRect(x + 7, y + 11, 52, 18, 5); ctx.fill();
        ctx.fillStyle = '#020617'; ctx.font = '900 10.5px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(lg.badge, x + 33, y + 24);
        ctx.fillStyle = '#f8fafc'; ctx.font = '900 12.5px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(lg.name + '（空振り）', x + 66, y + 24, w - 74);
        ctx.restore();
        return;
    }

    const px = 148;
    const py = 100;
    const pw = V_WIDTH - px - 12; // 740px（左のINPUT HISTORYと一切被らない）
    const steps = hasSteps ? ct.steps : [];
    const perRow = 4;
    const stepRows = hasSteps ? Math.min(2, Math.ceil((steps.length + (!ct.active ? 1 : 0)) / perRow)) : 0;
    const ph = 30 + (stepRows > 0 ? stepRows * 34 + 6 : 0) + (hasBest ? 20 : 4);

    const alpha = (ct && !ct.active && ct.holdTimer > 0 && ct.holdTimer < 30 && !hasBest)
        ? Math.max(0.25, ct.holdTimer / 30)
        : 1.0;

    let borderCol = '#38bdf8';
    let statusTxt = '🎯 コンボ待機中';
    let statusBg = '#1e293b';
    let statusFg = '#cbd5e1';
    if (hasSteps) {
        if (ct.active) {
            borderCol = '#34d399';
            statusTxt = '🟢 つながり中!!';
            statusBg = '#065f46';
            statusFg = '#a7f3d0';
        } else if (ct.status === 'finished_super') {
            borderCol = '#fb7185';
            statusTxt = '🔥 SUPER〆完走!!';
            statusBg = '#9f1239';
            statusFg = '#fef08a';
        } else if (ct.status === 'finished_down') {
            borderCol = '#facc15';
            statusTxt = '🏁 DOWN〆完走!!';
            statusBg = '#92400e';
            statusFg = '#fef08a';
        } else {
            borderCol = '#fb923c';
            statusTxt = ct.endReason || '⚠ ここで途切れ';
            statusBg = '#7c2d12';
            statusFg = '#fed7aa';
        }
    }

    ctx.save();
    ctx.globalAlpha = alpha;

    // パネル背景
    ctx.fillStyle = 'rgba(6, 10, 22, 0.86)';
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = ct && ct.active ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 10);
    ctx.fill();
    ctx.stroke();

    // ① ヘッダー行：状態バッジ ＋ 7段進捗ドット ＋ HIT/DMG ＋ BEST
    ctx.fillStyle = statusBg;
    ctx.beginPath(); ctx.roundRect(px + 8, py + 5, 118, 20, 6); ctx.fill();
    ctx.fillStyle = statusFg;
    ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusTxt, px + 67, py + 15.5);

    // 7段進捗ドット（今何段目まで繋がったかを視覚化！）
    const dotCount = 7;
    const filledDots = hasSteps ? Math.min(dotCount, ct.steps.length) : 0;
    const dotStartX = px + 138;
    for (let d = 0; d < dotCount; d++) {
        const dx = dotStartX + d * 14;
        const dy = py + 15.5;
        ctx.beginPath();
        ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
        if (d < filledDots) {
            ctx.fillStyle = ct.active ? '#34d399' : (ct.status === 'dropped' ? '#fb923c' : '#fde047');
            ctx.fill();
        } else {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    // 合計HIT & DMG
    ctx.textAlign = 'left';
    const hitCountText = hasSteps ? `${ct.totalHits} HIT  /  ${ct.totalDmg} DMG` : '攻撃を当てるとつながりを記録';
    ctx.fillStyle = hasSteps ? '#fef08a' : '#94a3b8';
    ctx.font = hasSteps ? '900 13px "Noto Sans JP", monospace' : '700 10.5px "Noto Sans JP", sans-serif';
    ctx.fillText(hitCountText, px + 244, py + 15.5);

    if (hasSteps && ct.isNewBest) {
        ctx.fillStyle = '#fde047';
        ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.fillText('✨NEW BEST!', px + 422, py + 15.5);
    }

    // 右端：キャラ練習ベスト
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '900 10.5px "Noto Sans JP", monospace';
    ctx.fillText(hasBest ? `🏆 BEST: ${ct.bestHits}HIT / ${ct.bestDmg}DMG` : '🏆 BEST: -', px + pw - 10, py + 15.5);

    // ② コンボつながりフロー（各段カード ➔ 連結矢印 ➔ 終端チップ）
    if (hasSteps) {
        const displayItems = steps.slice(-7).map(s => ({ kind: 'step', data: s }));
        if (!ct.active) {
            displayItems.push({
                kind: 'end',
                ok: (ct.status === 'finished_down' || ct.status === 'finished_super'),
                label: ct.status === 'finished_super' ? '🔥SUPER〆' : (ct.status === 'finished_down' ? '🏁DOWN〆' : '✕途切れ')
            });
        }
        const cardW = 166;
        const gapX = 16;
        const cardH = 29;
        for (let i = 0; i < displayItems.length; i++) {
            const row = Math.floor(i / perRow);
            const col = i % perRow;
            const cx = px + 8 + col * (cardW + gapX);
            const cy = py + 31 + row * 34;

            // 前のカードから繋ぐ矢印 ➔
            if (i > 0) {
                const arrowX = cx - gapX * 0.5;
                const arrowY = cy + cardH * 0.5;
                ctx.fillStyle = (displayItems[i].kind === 'end' && !displayItems[i].ok) ? '#fb923c' : '#fde047';
                ctx.font = '900 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                if (col > 0) {
                    ctx.fillText('➔', arrowX, arrowY);
                }
            }

            const item = displayItems[i];
            if (item.kind === 'end') {
                ctx.fillStyle = item.ok ? 'rgba(250, 204, 21, 0.22)' : 'rgba(239, 68, 68, 0.24)';
                ctx.strokeStyle = item.ok ? '#fde047' : '#f87171';
                ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.roundRect(cx, cy, 94, cardH, 7); ctx.fill(); ctx.stroke();
                ctx.fillStyle = item.ok ? '#fef08a' : '#fecaca';
                ctx.font = '900 11px "Noto Sans JP", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(item.label, cx + 47, cy + cardH * 0.5);
                continue;
            }

            const s = item.data;
            const bCol = TRAINING_BADGE_COLORS[s.badge] || '#94a3b8';
            const isLatest = (i === displayItems.length - 1 && ct.active);

            ctx.fillStyle = isLatest ? 'rgba(16, 185, 129, 0.22)' : 'rgba(15, 23, 42, 0.92)';
            ctx.strokeStyle = isLatest ? '#34d399' : bCol;
            ctx.lineWidth = isLatest ? 1.8 : 1.2;
            ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 7); ctx.fill(); ctx.stroke();

            // 番号＋入力バッジ
            ctx.fillStyle = bCol;
            ctx.beginPath(); ctx.roundRect(cx + 3, cy + 4, 34, 21, 5); ctx.fill();
            ctx.fillStyle = '#020617';
            ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${s.stepNum}.${s.cmd}`, cx + 20, cy + 14.5);

            // 技名（上段）＋ ダメージ＆JL/CMDタグ（下段）
            ctx.textAlign = 'left';
            ctx.fillStyle = '#f8fafc';
            ctx.font = '800 9.5px "Noto Sans JP", sans-serif';
            ctx.fillText(s.name, cx + 41, cy + 10, cardW - 45);

            const tags = [];
            tags.push(`${s.dmg}dmg`);
            if (s.subHits > 1) tags.push(`×${s.subHits}`);
            if (s.isJustLink) tags.push('✨JL');
            if (s.isCmd) tags.push('⚡CMD');
            ctx.fillStyle = s.isJustLink ? '#fef08a' : '#cbd5e1';
            ctx.font = '800 8.8px monospace';
            ctx.fillText(tags.join(' '), cx + 41, cy + 21.5, cardW - 45);
        }
    }

    // ③ フッター行：現在のキャラのベストルート比較バー
    if (hasBest && ct.bestSteps && ct.bestSteps.length > 0) {
        const fy = py + ph - 11;
        const routeStr = ct.bestSteps.map(b => b.cmd).join(' ➔ ');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(125, 211, 252, 0.92)';
        ctx.font = '800 9.5px "Noto Sans JP", monospace';
        ctx.fillText(`🏆 BESTルート(${ct.bestHits}HIT): ${routeStr}`, px + 10, fy, pw - 20);
    }

    ctx.restore();
}

function drawHUD(ctx) {
    const barW = 330;
    const barH = 22;
    const topY = 54;
    const onlineActive = (typeof isOnlineActive === 'function' && isOnlineActive());
    const ctrlFighter = (onlineActive && onlineRole === 'guest') ? player2 : player1;
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;

    const topShade = ctx.createLinearGradient(0, 0, 0, 114);
    topShade.addColorStop(0, 'rgba(5, 7, 14, 0.92)');
    topShade.addColorStop(1, 'rgba(5, 7, 14, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, V_WIDTH, 114);

    // センター・メタリックタイマー枠
    const lowTime = gameMode !== 'training' && Math.ceil(roundTimer) <= 15;
    const tx = V_WIDTH / 2 - 38;
    const ty = topY - 7;
    const tw = 76;
    const th = 46;
    ctx.save();
    const tGrad = ctx.createLinearGradient(0, ty, 0, ty + th);
    tGrad.addColorStop(0, lowTime ? '#450a0a' : '#1e293b');
    tGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = tGrad;
    ctx.strokeStyle = lowTime && (fc % 16 < 8) ? '#ef4444' : '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(tx + 9, ty); ctx.lineTo(tx + tw - 9, ty);
    ctx.lineTo(tx + tw, ty + 9); ctx.lineTo(tx + tw, ty + th - 9);
    ctx.lineTo(tx + tw - 9, ty + th); ctx.lineTo(tx + 9, ty + th);
    ctx.lineTo(tx, ty + th - 9); ctx.lineTo(tx, ty + 9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = lowTime ? '#fca5a5' : '#fef08a';
    ctx.font = '900 25px "Black Ops One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(gameMode === 'training' ? '∞' : String(Math.ceil(roundTimer)).padStart(2, '0'), V_WIDTH / 2, topY + 25);
    ctx.restore();

    const p1X = V_WIDTH / 2 - 48 - barW;
    const p2X = V_WIDTH / 2 + 48;
    drawHudFighterPortrait(ctx, player1, p1X - 58, topY - 8, 50, true);
    drawHudFighterPortrait(ctx, player2, p2X + barW + 8, topY - 8, 50, false);
    drawArcadeHpBar(ctx, p1X, topY, barW, barH, player1, true);
    drawArcadeHpBar(ctx, p2X, topY, barW, barH, player2, false);

    const p1LabelPrefix = onlineActive ? '1P' : 'P1';
    const p2LabelPrefix = onlineActive ? '2P' : (gameMode === 'training' ? 'DUMMY' : 'CPU');

    ctx.font = '900 13px "Noto Sans JP", sans-serif';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.textAlign = 'left';
    ctx.strokeText(`${p1LabelPrefix}: ${player1.name} (HP:${Math.ceil(player1.hp)})`, p1X + 4, topY - 7);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(`${p1LabelPrefix}: ${player1.name} (HP:${Math.ceil(player1.hp)})`, p1X + 4, topY - 7);

    ctx.textAlign = 'right';
    ctx.strokeText(`${p2LabelPrefix}: ${player2.name} (HP:${Math.ceil(player2.hp)})`, p2X + barW - 4, topY - 7);
    ctx.fillStyle = '#ffe4e6';
    ctx.fillText(`${p2LabelPrefix}: ${player2.name} (HP:${Math.ceil(player2.hp)})`, p2X + barW - 4, topY - 7);

    drawArcadeSuperBar(ctx, p1X, topY + barH + 6, 198, 9, player1, true);
    drawArcadeSuperBar(ctx, p2X + barW - 198, topY + barH + 6, 198, 9, player2, false);

    // メタリック＆ダイヤ型ラウンド勝利アイコン
    if (gameMode !== 'survival' && gameMode !== 'training') {
        for (let i = 0; i < 2; i++) {
            const drawWinGem = (cx, cy, won) => {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(Math.PI / 4);
                ctx.fillStyle = won ? '#facc15' : '#0f172a';
                ctx.strokeStyle = won ? '#fef08a' : '#64748b';
                ctx.lineWidth = 1.8;
                ctx.fillRect(-5, -5, 10, 10);
                ctx.strokeRect(-5, -5, 10, 10);
                if (won) {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(-2, -2, 4, 4);
                }
                ctx.restore();
            };
            drawWinGem(p1X + barW - 12 - i * 19, topY + barH + 11, i < p1RoundWins);
            drawWinGem(p2X + 12 + i * 19, topY + barH + 11, i < p2RoundWins);
        }
    }

    if (equippedAuraId !== 'none') {
        const p1Aura = AURA_CATALOG.find(a => a.id === equippedAuraId);
        if (p1Aura) {
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillStyle = p1Aura.color2;
            const auraModeSuffix = gameMode === 'vs' ? ' (見た目のみ・デバフ無効)' : '';
            ctx.fillText(`✨装着: ${p1Aura.name}${auraModeSuffix}`, p1X, topY + barH + 26);
        }
    }
    if (gameMode !== 'vs' && player2.debuffTimer > 0 && player2.activeDebuff) {
        const dAura = AURA_CATALOG.find(a => a.id === player2.activeDebuff);
        if (dAura) {
            ctx.font = '900 10px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'right';
            ctx.fillStyle = dAura.color2;
            const secLeft = player2.activeDebuff === 'gold' ? '常時発動' : `${(player2.debuffTimer / 60).toFixed(1)}s`;
            ctx.fillText(`${dAura.debuffLabel} (${secLeft})`, p2X + barW, topY + barH + 26);
        }
    }

    ctx.font = '900 11px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    const vsRuleLabel = (onlineActive && typeof onlineUseUpgrades !== 'undefined' && onlineUseUpgrades) ? '強化あり' : '強化なし';
    const modeHeader = gameMode === 'training'
        ? '🥋 TRAINING（KOなし・時間無制限）'
        : gameMode === 'survival'
        ? `🔥 SURVIVAL ${survivalStreak}連勝中 (強化有効)`
        : (gameMode === 'challenge'
            ? ((typeof intrusionState !== 'undefined' && intrusionState.active)
                ? `🚨 WARNING!! 乱入戦・ROUND ${currentRound} (2本先取)`
                : `STAGE ${challengeStageIndex + 1}/${CHALLENGE_LADDER.length}・ROUND ${currentRound} (2本先取)`)
            : `ROUND ${currentRound} (2本先取・${vsRuleLabel})`);
    ctx.strokeText(modeHeader, V_WIDTH / 2, topY - 13);
    ctx.fillText(modeHeader, V_WIDTH / 2, topY - 13);

    drawArcadeComboCounter(ctx, player1, true);
    drawArcadeComboCounter(ctx, player2, false);
    if (gameMode === 'training') drawTrainingReadout(ctx);

    const cdFill = document.getElementById('special-cd-fill');
    const cdLabel = document.getElementById('special-cd-label');
    const btnSpec = document.getElementById('btn-special');
    if (cdFill && cdLabel && btnSpec) {
        if (ctrlFighter.breakCooldown > 0) {
            const pct = (ctrlFighter.breakCooldown / BREAK_COOLDOWN_MAX) * 100;
            cdFill.style.height = `${pct}%`;
            cdLabel.textContent = `${(ctrlFighter.breakCooldown / 60).toFixed(1)}s`;
            btnSpec.classList.add('cooldown-disabled');
        } else {
            cdFill.style.height = '0%';
            const moveLabels = SAVED_CHAR_MOVE_LABELS[ctrlFighter.id] || CHAR_MOVE_BUTTON_LABELS[ctrlFighter.id] || CHAR_MOVE_BUTTON_LABELS.ryuji;
            cdLabel.textContent = moveLabels.special;
            btnSpec.classList.remove('cooldown-disabled');
        }
    }

    const btnSuper = document.getElementById('btn-super');
    const superTxt = document.getElementById('super-status-text');
    if (btnSuper && superTxt) {
        superTxt.textContent = `${Math.floor(ctrlFighter.meter)}%`;
        if (ctrlFighter.meter >= 100 && !(ctrlFighter.infectionTimer > 0 && ctrlFighter.infectedSealedMove === 'super')) {
            btnSuper.classList.add('super-ready');
            btnSuper.classList.remove('opacity-75');
        } else {
            btnSuper.classList.remove('super-ready');
            btnSuper.classList.add('opacity-75');
        }
    }

    const baseLabels = SAVED_CHAR_MOVE_LABELS[ctrlFighter.id] || CHAR_MOVE_BUTTON_LABELS[ctrlFighter.id] || CHAR_MOVE_BUTTON_LABELS.ryuji;
    const btnLight = document.getElementById('btn-light');
    const btnHeavy = document.getElementById('btn-heavy');
    const lblLight = document.getElementById('label-light');
    const lblHeavy = document.getElementById('label-heavy');
    if (ctrlFighter.infectionTimer > 0) {
        if (lblLight) lblLight.textContent = ctrlFighter.infectedSealedMove === 'light' ? '🦠感染封印中!' : baseLabels.light;
        if (lblHeavy) lblHeavy.textContent = ctrlFighter.infectedSealedMove === 'heavy' ? '🦠感染封印中!' : baseLabels.heavy;
        if (cdLabel && ctrlFighter.infectedSealedMove === 'special') cdLabel.textContent = '🦠感染封印中!';
        if (superTxt && ctrlFighter.infectedSealedMove === 'super') superTxt.textContent = '🦠感染封印中!';
        if (btnLight) btnLight.classList.toggle('cooldown-disabled', ctrlFighter.infectedSealedMove === 'light');
        if (btnHeavy) btnHeavy.classList.toggle('cooldown-disabled', ctrlFighter.infectedSealedMove === 'heavy');
        if (btnSpec && ctrlFighter.infectedSealedMove === 'special') btnSpec.classList.add('cooldown-disabled');
    } else {
        if (lblLight) lblLight.textContent = baseLabels.light;
        if (lblHeavy) lblHeavy.textContent = baseLabels.heavy;
        if (btnLight) btnLight.classList.remove('cooldown-disabled');
        if (btnHeavy) btnHeavy.classList.remove('cooldown-disabled');
    }

    drawMoveToast(ctx, player1, true);
    drawMoveToast(ctx, player2, false);
    drawCommandBannerHUD(ctx);
    drawTrainingInputHistory(ctx);
    drawTrainingChainHintHUD(ctx);
    drawTrainingDemoBadgeHUD(ctx);
}

function drawTrainingDemoBadgeHUD(ctx) {
    if (typeof gameMode === 'undefined' || gameMode !== 'training') return;
    if (typeof trainingState === 'undefined' || !trainingState || !trainingState.demo || !trainingState.demo.active) return;
    const fc = typeof frameCounter !== 'undefined' ? frameCounter : 0;
    const blink = (fc % 36) < 24;
    ctx.save();
    const w = 276, h = 24;
    const x = V_WIDTH * 0.5 - w * 0.5;
    const y = V_HEIGHT - 74;
    ctx.fillStyle = blink ? 'rgba(159, 18, 57, 0.90)' : 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 11px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎬 AUTO DEMO お手本再生中（操作で即解除）', V_WIDTH * 0.5, y + h * 0.5);
    ctx.restore();
}


function drawTrainingChainHintHUD(ctx) {
    if (typeof gameMode === 'undefined' || gameMode !== 'training') return;
    if (!player1 || typeof MOVE_CHAIN_ROUTES === 'undefined') return;
    const activeVar = (player1.state === 'attack' && player1.hasHit)
        ? (player1.attackVariant || player1.attackType)
        : (player1.chainWindowTimer > 0 ? player1.lastChainVariant : null);
    if (!activeVar || !MOVE_CHAIN_ROUTES[activeVar]) return;

    const route = MOVE_CHAIN_ROUTES[activeVar];
    const used = player1.chainUsedRelays || {};
    const nextStep = (player1.chainStepCount || 0) + 1;
    const parts = [];
    if (route.light) {
        const tgt = (nextStep >= 6 || (route.light === 'chainLight' && (used.chainLight || 0) >= 2)) ? 'light3' : route.light;
        parts.push(`弱:${tgt === 'light3' ? '裏拳〆' : '繋ぎ'}`);
    }
    if (route.downHeavy && nextStep < 6 && (used.chainLow || 0) < 1) {
        parts.push('↓+強:浮かせ');
    }
    if (route.fwdHeavy && nextStep < 6 && (used.chainFwd || 0) < 1) {
        parts.push('→+強:追撃');
    }
    if (route.heavy) {
        const lbl = (route.heavy === 'comboHeavy' && (used.comboHeavy || 0) < 1 && nextStep < 6) ? '中継' : 'フィニッシュ〆';
        parts.push(`強:${lbl}`);
    }
    if (route.super && player1.meter >= 100) parts.push('超必殺');
    if (parts.length === 0) return;

    const text = `⚡ 次の連携(${nextStep + 1}段目)： ${parts.join('  /  ')}`;
    ctx.save();
    const w = Math.min(V_WIDTH - 40, Math.max(300, text.length * 10.5 + 24));
    const x = (V_WIDTH - w) * 0.5;
    const y = V_HEIGHT - 44;
    ctx.fillStyle = 'rgba(9, 13, 24, 0.88)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 28, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 11.5px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, V_WIDTH * 0.5, y + 14);
    ctx.restore();
}

function drawCommandBannerHUD(ctx) {
    const cb = (typeof window !== 'undefined' && window.BABCommandBanner) ? window.BABCommandBanner : null;
    if (!cb || (cb.timer || 0) <= 0) return;
    const prog = Math.min(1, cb.timer / Math.max(1, cb.maxTimer || 78));
    const fade = cb.timer < 14 ? (cb.timer / 14) : 1;
    const popScale = cb.timer > (cb.maxTimer - 8) ? (1.14 - ((cb.maxTimer - cb.timer) / 8) * 0.14) : 1.0;

    const cmdBannerY = (typeof gameMode !== 'undefined' && gameMode === 'training' && typeof trainingState !== 'undefined' && trainingState && trainingState.showComboTracker !== false) ? 216 : 114;
    ctx.save();
    ctx.translate(V_WIDTH * 0.5, cmdBannerY);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = Math.max(0, Math.min(1, fade));

    const bw = 276;
    const bh = 38;
    const grad = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
    grad.addColorStop(0, 'rgba(9, 13, 24, 0.94)');
    grad.addColorStop(0.5, 'rgba(24, 24, 38, 0.96)');
    grad.addColorStop(1, 'rgba(9, 13, 24, 0.94)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = cb.color || '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cb.color || '#fde047';
    ctx.font = '900 13.5px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cb.label || '⚡ COMMAND!!', 0, -6);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 9.5px "Noto Sans JP", monospace';
    ctx.fillText(cb.sub || 'COMMAND BONUS', 0, 10);
    ctx.restore();
}

function drawTrainingInputHistory(ctx) {
    if (typeof gameMode === 'undefined' || gameMode !== 'training') return;
    if (typeof trainingState !== 'undefined' && trainingState && trainingState.showInputHistory === false) return;
    const log = (typeof window !== 'undefined' && Array.isArray(window.BABInputHistory)) ? window.BABInputHistory : null;
    if (!log) return;

    const dirIcons = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '•', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
    const btnMeta = {
        light:   { txt: '弱', bg: '#0284c7', border: '#7dd3fc' },
        heavy:   { txt: '強', bg: '#d97706', border: '#fde047' },
        special: { txt: '崩', bg: '#a21caf', border: '#f0abfc' },
        super:   { txt: '超', bg: '#dc2626', border: '#fef08a' },
        guard:   { txt: '盾', bg: '#059669', border: '#6ee7b7' }
    };
    const cmdTextMap = {
        QCF: '⚡波動+15%',
        DP:  '⚡昇龍+15%',
        QCB: '⚡竜巻+15%',
        SA:  '⚡SA+12%'
    };

    const maxRows = 11;
    const rows = log.slice(-maxRows).reverse();
    const px = 12;
    const py = 122;
    const pw = 126;
    const rowH = 21;
    const ph = 26 + Math.max(1, rows.length) * rowH + 6;

    ctx.save();
    ctx.fillStyle = 'rgba(9, 12, 22, 0.80)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '900 9.5px "Noto Sans JP", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎮 INPUT HISTORY', px + 8, py + 12);

    if (rows.length === 0) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 9px "Noto Sans JP", sans-serif';
        ctx.fillText('操作すると履歴表示', px + 8, py + 32);
        ctx.restore();
        return;
    }

    for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const ry = py + 24 + i * rowH;
        const isCmd = !!(r.kind === 'btn' && r.cmdCode);

        if (isCmd) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
            ctx.strokeStyle = r.cmdColor || '#fde047';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(px + 4, ry, pw - 8, rowH - 2, 5);
            ctx.fill();
            ctx.stroke();
        } else if (i === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.beginPath();
            ctx.roundRect(px + 4, ry, pw - 8, rowH - 2, 5);
            ctx.fill();
        }

        const cy = ry + (rowH - 2) * 0.5;
        if (r.kind === 'dir') {
            const isDiag = (r.dir === 1 || r.dir === 3 || r.dir === 7 || r.dir === 9);
            ctx.fillStyle = isDiag ? '#fde047' : '#e2e8f0';
            ctx.font = '900 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(dirIcons[r.dir] || '•', px + 18, cy + 0.5);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 9px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(`${r.frames || 1}F`, px + 34, cy + 0.5);
        } else {
            const bm = btnMeta[r.btn] || btnMeta.light;
            if (r.dir && r.dir !== 5) {
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '900 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(dirIcons[r.dir] || '', px + 16, cy + 0.5);
            }
            ctx.fillStyle = bm.bg;
            ctx.strokeStyle = bm.border;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(px + 34, cy, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 8.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(bm.txt, px + 34, cy + 0.5);

            if (isCmd) {
                ctx.fillStyle = r.cmdColor || '#fde047';
                ctx.font = '900 9.5px "Noto Sans JP", monospace';
                ctx.textAlign = 'left';
                ctx.fillText(cmdTextMap[r.cmdCode] || ('⚡' + r.cmdCode), px + 46, cy + 0.5);
            }
        }
    }
    ctx.restore();
}


function drawVariantAttackFX(fighter, mv, ctx, bossScale) {
    const vr = mv.variant || fighter.attackType;
    const fxId = mv.fxId || '';
    const arch = mv.archetype || getCharacterArchetype(fighter.id);
    const theme = mv.motionTheme || CHAR_MOTION_THEME[fighter.id] || { color: '#38bdf8', subColor: '#ffffff', fxKind: 'default' };
    const activeDur = Math.max(1, (mv.activeEnd - mv.startup + 1));
    const prog = Math.min(1, Math.max(0, (fighter.attackFrame - mv.startup + 1) / activeDur));
    const s = bossScale || 1;

    ctx.save();
    // --- 1. 代表5キャラ専用モーションFX ---
    if (fxId === 'ryuji_straight' || fxId === 'ryuji_backfist') {
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = fxId === 'ryuji_backfist' ? 6.5 : 4.5;
        ctx.beginPath();
        if (fxId === 'ryuji_backfist') {
            ctx.arc(38, -118, 72, -Math.PI * 0.45, Math.PI * 0.35);
        } else {
            ctx.moveTo(28, -138);
            ctx.lineTo(118 + prog * 28, -138);
        }
        ctx.stroke();
        ctx.strokeStyle = theme.subColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(98 + prog * 18, -135, 16 + prog * 14, -Math.PI * 0.6, Math.PI * 0.6);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'ryuji_bodyhook') {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.arc(62, -104, 38 + prog * 18, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(84 + prog * 20, -104, 14 + prog * 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'ryuji_elbow') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(22, -138); ctx.lineTo(106 + prog * 24, -124);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(54 + prog * 18, -148); ctx.lineTo(96 + prog * 20, -124); ctx.lineTo(54 + prog * 18, -102);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'ryuji_scoop') {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.arc(46, -64, 68, Math.PI * 0.35, -Math.PI * 0.35, true);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(54, -70, 76, Math.PI * 0.28, -Math.PI * 0.32, true);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'ryuji_lariat') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(14, -142); ctx.lineTo(142 + prog * 30, -142);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(22, -154); ctx.lineTo(132 + prog * 28, -142); ctx.lineTo(22, -130);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'ryuji_sobatt') {
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(36, -98, 92, -Math.PI * 0.55, Math.PI * 0.25);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(42, -98, 102, -Math.PI * 0.48, Math.PI * 0.18);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'ryuji_slide') {
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(5, -14);
        ctx.lineTo(148 + prog * 24, -10);
        ctx.stroke();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
        for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.arc(42 + k * 34 + prog * 18, -12 - (k % 2) * 8, 5.5 - k * 0.6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'ryuji_knee') {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(44, -95, 62, -Math.PI * 0.8, -Math.PI * 0.05);
        ctx.stroke();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3.5;
        for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.moveTo(15 + k * 14, -40);
            ctx.lineTo(42 + k * 14, -125 - k * 12);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (!fxId && (vr === 'chainLight' || vr === 'chainLow' || vr === 'chainFwd' || vr === 'heavy2' || vr === 'comboFinish')) {
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = (vr === 'heavy2' || vr === 'comboFinish') ? 8 : 5.5;
        ctx.beginPath();
        if (vr === 'chainLow') {
            ctx.arc(44, -56, 66, Math.PI * 0.32, -Math.PI * 0.34, true);
        } else if (vr === 'chainFwd') {
            ctx.moveTo(18, -124); ctx.lineTo(130 + prog * 28, -104);
        } else if (vr === 'heavy2' || vr === 'comboFinish') {
            ctx.arc(40, -108, 96, -Math.PI * 0.55, Math.PI * 0.32);
        } else {
            ctx.moveTo(26, -132); ctx.lineTo(112 + prog * 24, -126);
        }
        ctx.stroke();
        ctx.strokeStyle = theme.subColor || '#fef08a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(92 + prog * 20, vr === 'chainLow' ? -64 : -114, 15 + prog * 14, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_flicker2' || fxId === 'takeshi_flicker3' || fxId === 'takeshi_step_straight') {
        const reach = fxId === 'takeshi_step_straight' ? 168 : (fxId === 'takeshi_flicker3' ? 148 : 126);
        const lines = fxId === 'takeshi_flicker3' ? 4 : 3;
        for (let k = 0; k < lines; k++) {
            const yy = -152 + k * 15;
            ctx.strokeStyle = k % 2 === 0 ? '#ef4444' : '#ffffff';
            ctx.lineWidth = fxId === 'takeshi_step_straight' ? 5.5 : 3.5;
            ctx.beginPath();
            ctx.moveTo(32, yy);
            ctx.lineTo(reach + (k % 2) * 14, yy);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(reach * 0.72, -135, 16, 32, 0, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_liver') {
        // レバーブロー：脇腹に突き刺さる深紅＆オレンジの衝撃リング
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.arc(76, -96, 32 + prog * 18, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(88 + prog * 16, -96, 15 + prog * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_duck_hook') {
        // 高速ダッキングフック：白紅の鋭い横弧スラッシュ
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(54, -124, 62, -Math.PI * 0.35, Math.PI * 0.28);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(62, -124, 70, -Math.PI * 0.28, Math.PI * 0.22);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_gazelle') {
        // ガゼルパンチ：低空から斜め上へ突き上げる金紅の衝撃アーク！
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(24, -46);
        ctx.quadraticCurveTo(88, -96, 108 + prog * 18, -184);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(86 + prog * 14, -144, 24 + prog * 18, -Math.PI * 0.75, Math.PI * 0.2);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_dempsey') {
        // デンプシー・ステップ連打：8の字ウィービング残像＆高速連撃リング！
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
        ctx.lineWidth = 4.5;
        for (let k = 0; k < 3; k++) {
            const ox = 52 + k * 28 + prog * 14;
            const oy = -126 + Math.sin(prog * Math.PI * 3 + k * 2.1) * 20;
            ctx.beginPath();
            ctx.arc(ox, oy, 22 + k * 4, -Math.PI * 0.55, Math.PI * 0.55);
            ctx.stroke();
        }
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(28, -126);
        ctx.bezierCurveTo(64, -158, 96, -94, 144 + prog * 20, -126);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_cross') {
        // スマッシュ・クロスカウンター：貫通衝撃コーン＆クロス閃光！
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(24, -134); ctx.lineTo(156 + prog * 30, -134);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(116 + prog * 22, -134, 18 + prog * 8, 42 + prog * 10, 0, -Math.PI * 0.65, Math.PI * 0.65);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(128 + prog * 18, -162); ctx.lineTo(148 + prog * 24, -106);
        ctx.moveTo(148 + prog * 24, -162); ctx.lineTo(128 + prog * 18, -106);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_upper') {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(46, -24);
        ctx.quadraticCurveTo(96, -110, 68, -205);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(62, -145, 42 + prog * 18, -Math.PI * 0.85, Math.PI * 0.05);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'takeshi_body') {
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(82, -68, 28 + prog * 16, -Math.PI * 0.7, Math.PI * 0.7);
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.65)';
        ctx.beginPath();
        ctx.arc(88, -68, 13 + prog * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
    }
    if (fxId === 'mother_kinoko_claw' || fxId === 'mother_kinoko_slam' || fxId === 'mother_kinoko_root' || fxId === 'mother_kinoko_spore' || fxId === 'mother_kinoko_pandemic') {
        if (fxId === 'mother_kinoko_pandemic' || fxId === 'mother_kinoko_slam') {
            const cx = 144 + prog * 24, cy = -112;
            ctx.fillStyle = 'rgba(132, 204, 22, 0.44)'; ctx.beginPath(); ctx.arc(cx, cy, 68 + prog * 40, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.arc(cx, cy, 80 + prog * 28, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 6;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(cx - 70, cy + k * 24 - 30); ctx.lineTo(cx + 76, cy + k * 24 + 34); ctx.stroke();
            }
        } else if (fxId === 'mother_kinoko_root') {
            ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 8.5;
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.moveTo(72 + k * 22, 0); ctx.lineTo(86 + k * 24, -108 - prog * 36); ctx.stroke();
            }
            ctx.fillStyle = 'rgba(232, 121, 249, 0.55)';
            ctx.beginPath(); ctx.arc(110, -78, 34 + prog * 18, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.strokeStyle = fxId === 'mother_kinoko_spore' ? '#e879f9' : '#a3e635';
            ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(76 + prog * 20, -108, 86, -1.15, 0.95); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(82 + prog * 20, -108, 68, -0.95, 0.78); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'vargos_dark_slash' || fxId === 'vargos_rune_upper' || fxId === 'vargos_ice_wave' || fxId === 'vargos_dragon_dive' || fxId === 'vargos_orb_break' || fxId === 'vargos_abyss_finish') {
        if (fxId === 'vargos_abyss_finish' || fxId === 'vargos_orb_break') {
            const cx = 140 + prog * 24, cy = -118;
            ctx.fillStyle = 'rgba(126, 34, 206, 0.48)'; ctx.beginPath(); ctx.arc(cx, cy, 66 + prog * 38, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 6.5; ctx.beginPath(); ctx.arc(cx, cy, 78 + prog * 28, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.0; ctx.beginPath(); ctx.moveTo(cx - 78, cy - 68); ctx.lineTo(cx + 84, cy + 64); ctx.stroke();
        } else if (fxId === 'vargos_ice_wave') {
            ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 8.5; ctx.beginPath(); ctx.arc(82, -62, 92, Math.PI * 0.35, -Math.PI * 0.45, true); ctx.stroke();
            ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
            for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(74 + k * 24, -22 - k * 22 - prog * 26, 14, 0, Math.PI * 2); ctx.fill(); }
        } else {
            ctx.strokeStyle = fxId === 'vargos_dragon_dive' ? '#ef4444' : '#a855f7'; ctx.lineWidth = 9.0; ctx.beginPath(); ctx.arc(72 + prog * 18, -104, 88, -1.1, 0.9); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(78 + prog * 18, -104, 72, -0.9, 0.8); ctx.stroke();
        }
        ctx.restore(); return;
    }
        if (fxId === 'darkunko_claw_flurry' || fxId === 'darkunko_chain_whip' || fxId === 'darkunko_steam_lift' || fxId === 'darkunko_alarm_rush' || fxId === 'darkunko_gate_slam' || fxId === 'darkunko_monster_finish') {
        if (fxId === 'darkunko_monster_finish') {
            const cx = 136 + prog * 22, cy = -114;
            ctx.fillStyle = 'rgba(220, 38, 38, 0.45)';
            ctx.beginPath(); ctx.arc(cx, cy, 62 + prog * 36, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 9.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(cx - 72, cy - 58 + k * 28);
                ctx.lineTo(cx + 82, cy + 54 + k * 28);
                ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(cx, cy, 74 + prog * 28, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'darkunko_gate_slam') {
            const cx = 132 + prog * 20;
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 7.0;
            ctx.strokeRect(cx - 24, -158 + prog * 36, 48, 124);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, -24, 34 + prog * 48, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'darkunko_steam_lift') {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(76 + k * 20, -24 - k * 26 - prog * 28, 18 + k * 2, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(70, -64, 90, Math.PI * 0.35, -Math.PI * 0.45, true); ctx.stroke();
        } else if (fxId === 'darkunko_alarm_rush') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -66 - k * 34); ctx.lineTo(212 + prog * 30, -66 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a'; ctx.font = '900 14px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🚨 ALERT!!', 155 + prog * 22, -148);
        } else if (fxId === 'darkunko_chain_whip') {
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(70, -110, 96, -Math.PI * 0.44, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(86, -110, 108, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 6.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(40, -124 + k * 22); ctx.lineTo(192 + prog * 26, -114 + k * 22); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'kinokobaa_complaint_flurry' || fxId === 'kinokobaa_angry_wave' || fxId === 'kinokobaa_spore_lift' || fxId === 'kinokobaa_nag_rush' || fxId === 'kinokobaa_bubble_slam' || fxId === 'kinokobaa_swarm_finish') {
        if (fxId === 'kinokobaa_swarm_finish') {
            // 「そんなんわからんわ！💢」大クレーム＆胞子噴火〆
            const cx = 132 + prog * 20, cy = -112;
            ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
            ctx.beginPath(); ctx.arc(cx, cy, 56 + prog * 34, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(cx, cy, 68 + prog * 32, 0, Math.PI * 2); ctx.stroke();
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + prog * 2.2;
                ctx.fillStyle = (k % 2 === 0) ? '#bef264' : '#f472b6';
                ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (46 + prog * 36), cy + Math.sin(a) * (46 + prog * 36), 8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#fef2f2'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.roundRect(cx - 104, cy - 22, 208, 42, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#991b1b';
            ctx.font = '900 16px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('そんなんわからんわ！💢', cx, cy + 5);
        } else if (fxId === 'kinokobaa_bubble_slam') {
            // 「そんなん知らんし！」特大文句ぶつけ〆
            const cx = 134 + prog * 18, cy = -98;
            ctx.fillStyle = '#fffbeb'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.roundRect(cx - 86, cy - 22, 172, 42, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#991b1b';
            ctx.font = '900 16px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('そんなん知らんし！', cx, cy + 5);
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, -24, 30 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'kinokobaa_spore_lift') {
            // エノキ胞子・足元ニョキ上げリフト
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(66, -64, 86, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            for (let k = 0; k < 5; k++) {
                ctx.fillStyle = (k % 2 === 0) ? '#bef264' : '#f472b6';
                ctx.beginPath(); ctx.arc(72 + k * 20, -28 - k * 24 - prog * 24, 9, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'kinokobaa_nag_rush') {
            // 「はぁ、なんでなん？💢」激おこよちよち突貫
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 8.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 34); ctx.lineTo(204 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef2f2'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(74 + prog * 22, -162, 162, 32, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#991b1b'; ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('はぁ、なんでなん？💢', 155 + prog * 22, -142);
        } else if (fxId === 'kinokobaa_angry_wave') {
            // 「それ私がしなあかんの？💢」文句具現化打ち
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(68, -110, 88, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(82, -110, 100, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('私がしなあかんの？💢', 74 + prog * 18, -148);
        } else {
            // 「聞いてへんわ！💢」超速クレーム連打
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 6.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -120 + k * 20); ctx.lineTo(186 + prog * 24, -120 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#ef4444'; ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('💢', 156 + prog * 22, -126);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'abyss_pulse_flurry' || fxId === 'abyss_horizon_wave' || fxId === 'abyss_well_lift' || fxId === 'abyss_void_rush' || fxId === 'abyss_collapse_slam' || fxId === 'abyss_singularity_finish') {
        if (fxId === 'abyss_singularity_finish') {
            // 特異点・ゼログラビティ大崩壊〆（漆黒ブラックホール核＋降着円盤＋ZERO GRAVITY!!）
            const cx = 134 + prog * 20, cy = -116;
            ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
            ctx.beginPath(); ctx.arc(cx, cy, 42 + prog * 28, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(cx, cy, 56 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.ellipse(cx, cy, 88 + prog * 28, 24, -0.22, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px monospace'; ctx.textAlign = 'center';
            ctx.fillText('🕳️ZERO GRAVITY!!', cx, cy - 68);
        } else if (fxId === 'abyss_collapse_slam') {
            // ブラックホール・空間崩壊プレス〆
            ctx.strokeStyle = '#c026d3'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(136, -22, 36 + prog * 48, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(136, -22, 22 + prog * 32, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'abyss_well_lift') {
            // 重力井戸・反重力すくい上げリフト（紫蒼の反重力リング上昇！）
            ctx.strokeStyle = '#c026d3'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(68, -64, 92, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.ellipse(98 + k * 14, -26 - k * 42 - prog * 26, 36 - k * 5, 11, 0, 0, Math.PI * 2); ctx.stroke();
            }
        } else if (fxId === 'abyss_void_rush') {
            // ダークホライズン・光速吸引突貫
            ctx.strokeStyle = '#c026d3'; ctx.lineWidth = 8.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 36); ctx.lineTo(214 + prog * 28, -68 - k * 36); ctx.stroke();
            }
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(158 + prog * 24, -104, 34, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'abyss_horizon_wave') {
            // 空間歪曲・ブラックホール圧殺中継
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#e879f9' : '#38bdf8';
                ctx.lineWidth = 8.5 - k * 1.5;
                ctx.beginPath(); ctx.arc(78 + k * 34 + prog * 22, -114, 30 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 降着円盤・超速ダークマター連打
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 6.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 20); ctx.lineTo(194 + prog * 26, -124 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#09090b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(166 + prog * 24, -124, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'helios_corona_flurry' || fxId === 'helios_plasma_wave' || fxId === 'helios_prominence_lift' || fxId === 'helios_storm_rush' || fxId === 'helios_flare_slam' || fxId === 'helios_supernova_finish') {
        if (fxId === 'helios_supernova_finish') {
            // 超新星爆発!!・スーパーノヴァ・ヘリオス〆（白熱コア＋8方向極大コロナ＋SUPERNOVA!!）
            const cx = 136 + prog * 20, cy = -116;
            ctx.fillStyle = 'rgba(254, 240, 138, 0.80)';
            ctx.beginPath(); ctx.arc(cx, cy, 48 + prog * 36, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(cx, cy, 66 + prog * 38, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.5;
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + prog * 1.4;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
                ctx.lineTo(cx + Math.cos(a) * (84 + prog * 38), cy + Math.sin(a) * (84 + prog * 38));
                ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('☀ SUPERNOVA!! ☀', cx, cy - 72);
        } else if (fxId === 'helios_flare_slam') {
            // 巨大プロミネンス・灼熱紅炎落とし〆
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 11.5;
            ctx.beginPath(); ctx.arc(70, -116, 114, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(138, -22, 36 + prog * 48, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'helios_prominence_lift') {
            // 太陽黒点・プロミネンス噴き上げ
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(68, -64, 94, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(82, -72, 108, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'helios_storm_rush') {
            // ソーラーストーム・恒星コロナ突貫
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 36); ctx.lineTo(216 + prog * 28, -68 - k * 36); ctx.stroke();
            }
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.ellipse(160 + prog * 24, -106, 26, 58, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'helios_plasma_wave') {
            // 太陽風プラズマ・灼熱衝撃波中継
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#facc15' : '#ef4444';
                ctx.lineWidth = 9.0 - k * 1.5;
                ctx.beginPath(); ctx.arc(78 + k * 34 + prog * 22, -114, 30 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 恒星コロナ・超速フレア連射
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 7.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 20); ctx.lineTo(196 + prog * 26, -124 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(170 + prog * 24, -124, 15, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'matron_redpen_flurry' || fxId === 'matron_chart_wave' || fxId === 'matron_report_lift' || fxId === 'matron_rounds_rush' || fxId === 'matron_guidance_slam' || fxId === 'matron_incident_finish') {
        if (fxId === 'matron_incident_finish') {
            // 絶対指導喝破!!・臨時総回診インシデント嵐〆（桃蒼の絶対反射オーラ＋舞い散るインシデント報告書＋絶対指導!!）
            const cx = 128 + prog * 20, cy = -114;
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(cx, cy, 56 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(cx, cy, 38 + prog * 26, 0, Math.PI * 2); ctx.stroke();
            for (let k = 0; k < 5; k++) {
                const a = (k / 5) * Math.PI * 2 + prog * 2.2;
                const px = cx + Math.cos(a) * (46 + prog * 36), py = cy + Math.sin(a) * (46 + prog * 36);
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
                ctx.fillRect(px - 10, py - 12, 20, 24); ctx.strokeRect(px - 10, py - 12, 20, 24);
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👓絶対指導喝破!!', cx, cy - 66);
        } else if (fxId === 'matron_guidance_slam') {
            // 師長の絶対指導・始末書スタンプ叩き〆（真っ赤な「要指導」印鑑＆衝撃波！）
            const cx = 124 + prog * 18, cy = -94;
            ctx.fillStyle = 'rgba(254, 226, 226, 0.88)'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 6.0;
            ctx.beginPath(); ctx.arc(cx, cy, 44 + prog * 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.font = '900 22px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('要指導', cx, cy + 8);
        } else if (fxId === 'matron_report_lift') {
            // インシデント報告書・足元突き上げ（舞い上がる報告書＆赤チェック！）
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(66, -64, 84, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
            for (let k = 0; k < 4; k++) {
                ctx.fillRect(72 + k * 20, -34 - k * 24 - prog * 24, 18, 22);
                ctx.strokeRect(72 + k * 20, -34 - k * 24 - prog * 24, 18, 22);
            }
        } else if (fxId === 'matron_rounds_rush') {
            // 緊急総回診・病棟巡回突貫ダッシュ
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 34); ctx.lineTo(204 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('📋臨時総回診!!', 56 + prog * 22, -148);
        } else if (fxId === 'matron_chart_wave') {
            // 総回診カルテ・厳格バインダー打ち
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(68, -112, 88, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(82, -112, 100, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 赤ペン添削・超速ダメ出し連打（真っ赤な×印チェック連打！）
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            for (let k = 0; k < 3; k++) {
                const rx = 74 + k * 34 + prog * 22, ry = -126 + (k % 2 === 0 ? -12 : 14);
                ctx.beginPath();
                ctx.moveTo(rx - 10, ry - 10); ctx.lineTo(rx + 10, ry + 10);
                ctx.moveTo(rx + 10, ry - 10); ctx.lineTo(rx - 10, ry + 10);
                ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'ringmaster_whip_flurry' || fxId === 'ringmaster_flame_whip' || fxId === 'ringmaster_hoop_lift' || fxId === 'ringmaster_lion_rush' || fxId === 'ringmaster_trapeze_slam' || fxId === 'ringmaster_circus_finish') {
        if (fxId === 'ringmaster_circus_finish') {
            // 閉園拒否!!・地獄の猛獣大行進フィナーレ〆（極大の燃える火の輪＋紅蓮ムチ交差＋NO CLOSING!!）
            const cx = 128 + prog * 20, cy = -114;
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 11.5;
            ctx.beginPath(); ctx.arc(cx, cy, 58 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(cx, cy, 42 + prog * 28, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(cx - 64, cy - 54); ctx.lineTo(cx + 64, cy + 54);
            ctx.moveTo(cx + 64, cy - 54); ctx.lineTo(cx - 64, cy + 54);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🎩閉園拒否!!', cx, cy - 66);
        } else if (fxId === 'ringmaster_trapeze_slam') {
            // 空中ブランコ・地獄の団長急降下〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(68, -114, 108, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(136, -22, 34 + prog * 46, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'ringmaster_hoop_lift') {
            // 燃える火の輪・足元リング跳ね上げ（炎の輪っかが下から上昇！）
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.ellipse(106 + prog * 18, -32 - prog * 96, 46, 18, -0.18, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
        } else if (fxId === 'ringmaster_lion_rush') {
            // 炎のライオン・火の輪くぐり突貫（火の輪をくぐる紅蓮ライオン牙！）
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.ellipse(108 + prog * 20, -104, 24, 62, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 34); ctx.lineTo(212 + prog * 28, -68 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🦁火の輪ブースト!!', 52 + prog * 22, -154);
        } else if (fxId === 'ringmaster_flame_whip') {
            // 猛獣調教・烈火ムチ打ち中継
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(70, -114, 94, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(84, -114, 106, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 黒革ムチ・超速しなり連撃
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.0;
            ctx.beginPath();
            ctx.moveTo(36, -138); ctx.quadraticCurveTo(114, -162, 194 + prog * 24, -118);
            ctx.moveTo(36, -102); ctx.quadraticCurveTo(114, -82, 188 + prog * 22, -116);
            ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(166 + prog * 22, -118, 20, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'eldorado_anchor_flurry' || fxId === 'eldorado_treasure_wave' || fxId === 'eldorado_coin_lift' || fxId === 'eldorado_mimic_rush' || fxId === 'eldorado_cannon_slam' || fxId === 'eldorado_gold_finish') {
        if (fxId === 'eldorado_gold_finish') {
            // 黄金郷完全顕現!!・エルドラド大財宝崩壊〆（純金オーラ爆発＋黄金コイン雨＋EL DORADO!!）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(250, 204, 21, 0.52)';
            ctx.beginPath(); ctx.arc(cx, cy, 54 + prog * 34, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(cx, cy, 66 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + prog * 2.4;
                const rx = cx + Math.cos(a) * (46 + prog * 42);
                const ry = cy + Math.sin(a) * (46 + prog * 42);
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(rx, ry, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👑EL DORADO!!', cx, cy - 66);
        } else if (fxId === 'eldorado_cannon_slam') {
            // 黄金キャノン・3連純金砲撃〆
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.moveTo(32, -124); ctx.lineTo(206 + prog * 26, -124); ctx.stroke();
            ctx.fillStyle = 'rgba(250, 204, 21, 0.80)';
            ctx.beginPath(); ctx.arc(158 + prog * 24, -124, 34 + prog * 32, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(158 + prog * 24, -124, 48 + prog * 34, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'eldorado_coin_lift') {
            // 金貨の津波・ザクザクすくい上げ（舞い上がる黄金コイン波！）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            for (let k = 0; k < 5; k++) {
                ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(72 + k * 18, -32 - k * 24 - prog * 24, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else if (fxId === 'eldorado_mimic_rush') {
            // 宝箱ミミック・丸呑み海賊突貫（黄金のギザギザ宝箱牙！）
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 8.5;
            ctx.beginPath();
            ctx.moveTo(46, -162); ctx.lineTo(188 + prog * 26, -112); ctx.lineTo(46, -62);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(146 + prog * 24, -112, 32 + prog * 18, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'eldorado_treasure_wave') {
            // エルドラド・財宝一閃中継
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(70, -114, 94, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(84, -114, 106, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 純金カットラス・高速財宝連斬
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -144 + k * 18); ctx.lineTo(192 + prog * 24, -104 + k * 18); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(154 + prog * 22, -118, 12, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'venus_orbit_flurry' || fxId === 'venus_acid_wave' || fxId === 'venus_sulfuric_lift' || fxId === 'venus_gravity_rush' || fxId === 'venus_planet_drop' || fxId === 'venus_nova_finish') {
        if (fxId === 'venus_nova_finish') {
            // 金星大気崩壊!!・濃硫酸プラネットノヴァ〆（灼熱金色の惑星ノヴァ＋濃硫酸リング＋460℃!!）
            const cx = 134 + prog * 22, cy = -116;
            ctx.fillStyle = 'rgba(250, 204, 21, 0.56)';
            ctx.beginPath(); ctx.arc(cx, cy, 58 + prog * 38, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(cx, cy, 70 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.ellipse(cx, cy, 88 + prog * 28, 28, -0.25, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🪐金星大気崩壊!!', cx, cy - 68);
        } else if (fxId === 'venus_planet_drop') {
            // 小惑星落下・超高圧プラネットプレス〆
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(136, -22, 36 + prog * 50, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(136, -22, 22 + prog * 34, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'venus_sulfuric_lift') {
            // 90気圧・濃硫酸間欠泉リフト（黄緑＆黄金の濃硫酸噴煙アーク！）
            ctx.strokeStyle = '#eab308'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(68, -64, 92, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(190, 242, 100, 0.80)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(76 + k * 20, -30 - k * 26 - prog * 24, 10, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'venus_gravity_rush') {
            // 温室効果暴走・超重力コロナ突貫
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 8.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 36); ctx.lineTo(214 + prog * 28, -68 - k * 36); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.ellipse(158 + prog * 24, -106, 24, 58, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'venus_acid_wave') {
            // 濃硫酸の蒸気・高圧大気スイング
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#fde047' : '#bef264';
                ctx.lineWidth = 8.5 - k * 1.5;
                ctx.beginPath(); ctx.arc(78 + k * 34 + prog * 22, -114, 30 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 金星衛星・超速メテオ連打
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 6.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 20); ctx.lineTo(192 + prog * 26, -124 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.arc(166 + prog * 24, -124, 14, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'vulcan_magma_flurry' || fxId === 'vulcan_obsidian_wave' || fxId === 'vulcan_lava_lift' || fxId === 'vulcan_volcano_rush' || fxId === 'vulcan_dumbbell_slam' || fxId === 'vulcan_eruption_finish') {
        if (fxId === 'vulcan_eruption_finish') {
            // 極熱ロウリュ大噴火!!・マグマ源泉スーパーノヴァ〆（マグマ噴火柱＋極熱ロウリュ蒸気＋1000t!!）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(234, 88, 12, 0.72)';
            ctx.beginPath(); ctx.arc(cx, cy, 52 + prog * 36, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(cx, cy, 66 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.5;
            for (let k = 0; k < 6; k++) {
                const a = -Math.PI * 0.9 + k * 0.34;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(a) * (74 + prog * 38), cy + Math.sin(a) * (74 + prog * 38));
                ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🌋極熱大噴火!!', cx, cy - 66);
        } else if (fxId === 'vulcan_dumbbell_slam') {
            // 1000トン溶岩ダンベル・火口粉砕落とし〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 11.5;
            ctx.beginPath(); ctx.arc(68, -114, 110, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(136, -22, 34 + prog * 46, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px monospace'; ctx.textAlign = 'center';
            ctx.fillText('1000t!!', 134, -46 - prog * 18);
        } else if (fxId === 'vulcan_lava_lift') {
            // マグマ源泉・溶岩デッドリフト上げ
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(66, -64, 90, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#fde047';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 18, -32 - k * 26 - prog * 24, 8, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'vulcan_volcano_rush') {
            // 1万年のパンプアップ・火山神ブル突貫
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 36); ctx.lineTo(208 + prog * 28, -66 - k * 36); ctx.stroke();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.ellipse(154 + prog * 24, -104, 22, 54, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'vulcan_obsidian_wave') {
            // 1000トン溶岩ダンベル・横薙ぎ中継
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 12.0;
            ctx.beginPath(); ctx.arc(70, -114, 94, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(74, -114, 96, -Math.PI * 0.42, Math.PI * 0.32); ctx.stroke();
        } else {
            // 黒曜石マッスル・超速溶岩連打
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 7.0;
            ctx.beginPath();
            ctx.moveTo(36, -134); ctx.lineTo(182 + prog * 26, -134);
            ctx.moveTo(30, -106); ctx.lineTo(172 + prog * 24, -106);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(146 + prog * 24, -120, 22, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'hakuryu_silver_flurry' || fxId === 'hakuryu_palm_wave' || fxId === 'hakuryu_dragon_lift' || fxId === 'hakuryu_flash_rush' || fxId === 'hakuryu_legend_straight' || fxId === 'hakuryu_white_finish') {
        if (fxId === 'hakuryu_white_finish') {
            // 真・白龍覇王覚醒!!・純白神龍昇天フィニッシュ〆（純白＆白銀の螺旋昇龍＋極大後光！）
            const cx = 124 + prog * 20;
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 15.0;
            ctx.beginPath();
            ctx.moveTo(cx - 24, -14); ctx.bezierCurveTo(cx + 68, -86, cx - 54, -158, cx + 28, -246);
            ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(cx - 24, -14); ctx.bezierCurveTo(cx + 68, -86, cx - 54, -158, cx + 28, -246);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(cx + 6, -118, 52 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🐉純白神龍昇天!!', cx + 8, -184);
        } else if (fxId === 'hakuryu_legend_straight') {
            // 始まりの伝説・白銀覇王ストレート〆
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 13.0;
            ctx.beginPath(); ctx.moveTo(20, -124); ctx.lineTo(214 + prog * 28, -124); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(20, -124); ctx.lineTo(218 + prog * 28, -124); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(162 + prog * 24, -124, 20, 56, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'hakuryu_dragon_lift') {
            // 白龍昇脚・純白アッパー蹴り上げ
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(64, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(76, -72, 100, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'hakuryu_flash_rush') {
            // 白銀の見切り・初代閃光ステップ突貫
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -62 - k * 34); ctx.lineTo(212 + prog * 28, -62 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.moveTo(28, -96); ctx.lineTo(216 + prog * 28, -96); ctx.stroke();
        } else if (fxId === 'hakuryu_palm_wave') {
            // 白銀掌底・路地裏伝説ボディ打ち
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#ffffff' : '#38bdf8';
                ctx.lineWidth = 8.0 - k * 1.5;
                ctx.beginPath(); ctx.arc(76 + k * 32 + prog * 22, -114, 28 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 折れぬ拳・超速白銀連打
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7.5;
            ctx.beginPath();
            ctx.moveTo(36, -132); ctx.lineTo(182 + prog * 24, -132);
            ctx.moveTo(30, -108); ctx.lineTo(172 + prog * 22, -108);
            ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(36, -132); ctx.lineTo(186 + prog * 24, -132);
            ctx.moveTo(30, -108); ctx.lineTo(176 + prog * 22, -108);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'brokerleak_scan_flurry' || fxId === 'brokerleak_data_wave' || fxId === 'brokerleak_fiber_lift' || fxId === 'brokerleak_spam_rush' || fxId === 'brokerleak_contract_slam' || fxId === 'brokerleak_darkweb_finish') {
        if (fxId === 'brokerleak_darkweb_finish') {
            // ダークウェブ完全公開!!・個人情報大流出〆（マゼンタ＆紫の流出ターミナル＋LEAKED!!）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(24, 24, 27, 0.92)'; ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 5.5;
            ctx.fillRect(cx - 74, cy - 56, 148, 112); ctx.strokeRect(cx - 74, cy - 56, 148, 112);
            ctx.fillStyle = '#ec4899';
            ctx.fillRect(cx - 64, cy - 46, 128, 22);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 12px monospace'; ctx.textAlign = 'center';
            ctx.fillText('⚠ DARK WEB LIVE', cx, cy - 31);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 20px "Noto Sans JP", sans-serif';
            ctx.fillText('個人情報公開!!', cx, cy + 10);
            ctx.fillStyle = '#c084fc';
            ctx.font = '900 12px monospace';
            ctx.fillText('100% LEAKED', cx, cy + 36);
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(cx, cy, 70 + prog * 30, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'brokerleak_contract_slam') {
            // 強制サブスク・闇店舗データ圧殺〆
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(68, -112, 106, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(134, -22, 34 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('💳強制契約!!', 134, -48 - prog * 16);
        } else if (fxId === 'brokerleak_fiber_lift') {
            // 光ファイバー拘束・個人情報すくい上げ（マゼンタ＆シアンの光ファイバー網上昇！）
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.2;
            for (let k = 0; k < 4; k++) {
                const fx = 68 + k * 24;
                ctx.beginPath(); ctx.moveTo(fx, -16); ctx.lineTo(fx + 14, -184 - prog * 24); ctx.stroke();
            }
        } else if (fxId === 'brokerleak_spam_rush') {
            // 迷惑着信＆スパム通知・拡散突貫（飛び交う赤い通知バッジ！）
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 34); ctx.lineTo(206 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            for (let k = 0; k < 3; k++) {
                const bx = 76 + k * 36 + prog * 24, by = -142 + (k % 2) * 32;
                ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 11px monospace'; ctx.textAlign = 'center';
                ctx.fillText('99+', bx, by + 4);
            }
        } else if (fxId === 'brokerleak_data_wave') {
            // 情報抜取・高圧スキャンクラッシュ中継
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#ec4899' : '#c084fc';
                ctx.lineWidth = 8.0 - k * 1.5;
                ctx.beginPath(); ctx.arc(76 + k * 32 + prog * 22, -114, 28 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 12px monospace'; ctx.textAlign = 'center';
            ctx.fillText('SCAN 100%', 134 + prog * 20, -156);
        } else {
            // 闇キャッチ・超速カードスキミング連打
            for (let k = 0; k < 3; k++) {
                const cx = 68 + k * 32 + prog * 24, cy = -132 + (k % 2) * 22;
                ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 2.2;
                ctx.fillRect(cx, cy, 26, 16); ctx.strokeRect(cx, cy, 26, 16);
                ctx.fillStyle = '#facc15'; ctx.fillRect(cx + 4, cy + 5, 6, 5);
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'drpest_bonesaw_flurry' || fxId === 'drpest_crow_wave' || fxId === 'drpest_plague_lift' || fxId === 'drpest_quarantine_rush' || fxId === 'drpest_surgery_slam' || fxId === 'drpest_triage_finish') {
        if (fxId === 'drpest_triage_finish') {
            // トリアージ・オペ!!・6腕吸収＆緊急全摘出〆（エメラルド＆真紅の6腕吸収リング＋無影灯十字＋疫病カラス！）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(16, 185, 129, 0.42)';
            ctx.beginPath(); ctx.arc(cx, cy, 52 + prog * 34, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(cx, cy, 62 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 5.0;
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + prog * 1.8;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
                ctx.lineTo(cx + Math.cos(a) * (76 + prog * 30), cy + Math.sin(a) * (76 + prog * 30));
                ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🐦‍⬛緊急全摘出!!', cx, cy - 66);
            ctx.fillStyle = '#6ee7b7';
            ctx.font = '900 13px monospace';
            ctx.fillText('TRIAGE OP MAX', cx, cy + 10);
        } else if (fxId === 'drpest_surgery_slam') {
            // 禁忌の骨鋸・緊急開腹ギロチン〆
            ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 10.5;
            ctx.setLineDash([10, 6]);
            ctx.beginPath(); ctx.arc(68, -112, 108, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(134, -22, 34 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'drpest_plague_lift') {
            // コード・ブラック・疫病毒霧すくい上げ（エメラルド毒霧アーク＆胞子雲！）
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(110, 231, 183, 0.72)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 18, -32 - k * 24 - prog * 24, 11, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(78, -72, 100, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'drpest_quarantine_rush') {
            // 疫病カラス群・全病棟封鎖突貫（黒カラス羽根＆CODE BLACK警告！）
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 34); ctx.lineTo(208 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            for (let k = 0; k < 4; k++) {
                const bx = 68 + k * 32 + prog * 26, by = -132 + (k % 2) * 36;
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4.0;
                ctx.beginPath(); ctx.moveTo(bx - 12, by - 6); ctx.lineTo(bx, by + 4); ctx.lineTo(bx + 12, by - 6); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 13px monospace'; ctx.textAlign = 'left';
            ctx.fillText('☣ CODE BLACK', 58 + prog * 22, -152);
        } else if (fxId === 'drpest_crow_wave') {
            // 6本手術アーム・同時切開スイング
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#6ee7b7' : '#ef4444';
                ctx.lineWidth = 8.0 - k * 1.5;
                ctx.beginPath(); ctx.arc(76 + k * 32 + prog * 22, -114, 30 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 6本アーム・高速骨鋸＆メス連撃
            ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 5.5;
            ctx.setLineDash([8, 4]);
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -148 + k * 20); ctx.lineTo(194 + prog * 26, -102 + k * 20); ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(52, -144); ctx.lineTo(198 + prog * 26, -98); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'megamart_scan_flurry' || fxId === 'megamart_barcode_wave' || fxId === 'megamart_cart_lift' || fxId === 'megamart_closing_rush' || fxId === 'megamart_door_press' || fxId === 'megamart_shutdown_finish') {
        if (fxId === 'megamart_shutdown_finish') {
            // 棚卸し・閉店大暴走!!・全品定価3倍精算〆（巨大レジ表示＋定価3倍バーコード閃光＋完全閉店!!）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.90)'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.0;
            ctx.fillRect(cx - 72, cy - 54, 144, 108); ctx.strokeRect(cx - 72, cy - 54, 144, 108);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(cx - 62, cy - 44, 124, 24);
            ctx.fillStyle = '#09090b';
            ctx.font = '900 13px monospace'; ctx.textAlign = 'center';
            ctx.fillText('PRICE x300%!!', cx, cy - 27);
            ctx.fillStyle = '#fde047';
            ctx.font = '900 22px "Noto Sans JP", sans-serif';
            ctx.fillText('閉店大暴走!!', cx, cy + 12);
            ctx.fillStyle = '#ef4444';
            ctx.font = '900 13px monospace';
            ctx.fillText('NO DISCOUNT', cx, cy + 38);
            ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(cx, cy, 68 + prog * 30, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'megamart_door_press') {
            // 自動ドアプレス・強制精算挟み潰し〆（左右から迫る自動ガラス扉！）
            const cx = 128 + prog * 18, cy = -108;
            const gap = Math.max(4, 62 - prog * 58);
            ctx.fillStyle = 'rgba(125, 211, 252, 0.65)'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4.0;
            ctx.fillRect(cx - gap - 30, cy - 64, 30, 128); ctx.strokeRect(cx - gap - 30, cy - 64, 30, 128);
            ctx.fillRect(cx + gap, cy - 64, 30, 128); ctx.strokeRect(cx + gap, cy - 64, 30, 128);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, cy, 34 + prog * 36, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'megamart_cart_lift') {
            // 棚卸し作業・鉄カートすくい上げ
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(78, -72, 100, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 13px monospace'; ctx.textAlign = 'left';
            ctx.fillText('ピッ! SCAN ↑', 74 + prog * 18, -144);
        } else if (fxId === 'megamart_closing_rush') {
            // 鉄カート装甲・定価死守ブル突貫
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 34); ctx.lineTo(208 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fde047';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🛒定価死守突貫!!', 52 + prog * 22, -150);
        } else if (fxId === 'megamart_barcode_wave') {
            // 定価3倍・バーコード砲スキャン波（白黒バーコード列＋真紅スキャンビーム！）
            for (let k = 0; k < 7; k++) {
                ctx.fillStyle = (k % 2 === 0) ? '#ffffff' : '#09090b';
                ctx.fillRect(64 + k * 20 + prog * 20, -152, (k % 3 === 0 ? 11 : 6), 74);
            }
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(46, -114); ctx.lineTo(216 + prog * 24, -114); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 12px monospace'; ctx.textAlign = 'center';
            ctx.fillText('定価x3!!', 132 + prog * 20, -160);
        } else {
            // 高速強制精算・レシート連続射出
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 18); ctx.lineTo(192 + prog * 26, -124 + k * 18); ctx.stroke();
            }
            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
            for (let k = 0; k < 3; k++) {
                ctx.fillRect(92 + k * 28 + prog * 22, -148 + k * 12, 18, 26);
                ctx.strokeRect(92 + k * 28 + prog * 22, -148 + k * 12, 18, 26);
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'bsodzero_cursor_flurry' || fxId === 'bsodzero_dump_wave' || fxId === 'bsodzero_trash_lift' || fxId === 'bsodzero_panic_rush' || fxId === 'bsodzero_format_slam' || fxId === 'bsodzero_fatal_finish') {
        if (fxId === 'bsodzero_fatal_finish') {
            // FATAL EXCEPTION 0x00!!・世界完全フォーマット〆（極大ブルースクリーン神域画面＋:(＋砂時計！）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(29, 78, 216, 0.94)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.0;
            ctx.fillRect(cx - 76, cy - 58, 152, 116); ctx.strokeRect(cx - 76, cy - 58, 152, 116);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 30px monospace'; ctx.textAlign = 'center';
            ctx.fillText(':(', cx - 38, cy - 12);
            ctx.font = '900 13px monospace';
            ctx.fillText('0x000000', cx + 22, cy - 22);
            ctx.fillText('FORMAT C:', cx + 22, cy - 2);
            ctx.fillStyle = '#fde047';
            ctx.font = '900 15px monospace';
            ctx.fillText('FATAL EXCEPTION!!', cx, cy + 36);
            ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, cy, 72 + prog * 30, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'bsodzero_format_slam') {
            // 互換性エラー・ごみ箱完全削除プレス〆
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(68, -112, 108, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(134, -22, 34 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px monospace'; ctx.textAlign = 'center';
            ctx.fillText('DEL *.* !!', 134, -46 - prog * 18);
        } else if (fxId === 'bsodzero_trash_lift') {
            // ごみ箱強制移動・下段デフラグ上げ（青いデータブロック上昇アーク！）
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            for (let k = 0; k < 5; k++) {
                ctx.fillStyle = (k % 2 === 0) ? '#93c5fd' : '#ffffff';
                ctx.fillRect(70 + k * 18, -32 - k * 24 - prog * 24, 14, 14);
            }
            ctx.fillStyle = '#fde047';
            ctx.font = '900 12px monospace'; ctx.textAlign = 'left';
            ctx.fillText('TRASH ↑', 74 + prog * 18, -148);
        } else if (fxId === 'bsodzero_panic_rush') {
            // カーネル保護・システム強制終了突貫
            ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 8.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 34); ctx.lineTo(208 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 13px monospace'; ctx.textAlign = 'left';
            ctx.fillText(':( KERNEL PANIC', 52 + prog * 22, -150);
        } else if (fxId === 'bsodzero_dump_wave') {
            // 永遠の砂時計・メモリダンプ衝撃波（砂時計シルエット＋蒼白波！）
            ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(76, -114, 92, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            const hx = 132 + prog * 20, hy = -114;
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(hx - 14, hy - 22); ctx.lineTo(hx + 14, hy - 22);
            ctx.lineTo(hx - 14, hy + 22); ctx.lineTo(hx + 14, hy + 22);
            ctx.closePath(); ctx.stroke();
        } else {
            // カーソル翼・超速ドラッグ＆ドロップ連斬（マウスカーソル矢印連撃！）
            for (let k = 0; k < 3; k++) {
                const cx = 74 + k * 34 + prog * 24, cy = -132 + (k % 2 === 0 ? -12 : 16);
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(cx, cy - 12); ctx.lineTo(cx + 22, cy + 4); ctx.lineTo(cx + 8, cy + 6); ctx.lineTo(cx + 2, cy + 18);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'senju_thousand_palms' || fxId === 'senju_palm_wave' || fxId === 'senju_lotus_lift' || fxId === 'senju_halo_rush' || fxId === 'senju_asura_slam' || fxId === 'senju_clap_finish') {
        if (fxId === 'senju_clap_finish') {
            // 慈悲と法力の極致・黄金大合掌クラッシュ〆（左右から迫る黄金の巨大合掌掌＋極大仏光後光！）
            const cx = 128 + prog * 18, cy = -114;
            const gap = Math.max(6, 62 - prog * 56);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.85)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.roundRect(cx - gap - 22, cy - 52, 22, 104, 8); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.roundRect(cx + gap, cy - 52, 22, 104, 8); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(cx, cy, 48 + prog * 40, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🙏黄金大合掌!!', cx, cy - 66);
        } else if (fxId === 'senju_asura_slam') {
            // 阿修羅開眼・紅蓮千手叩き潰し〆
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(68, -114, 110, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(136, -22, 34 + prog * 46, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'senju_lotus_lift') {
            // 蓮華座・極楽浄土すくい上げ（桃金の蓮弁アーク！）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(78, -72, 100, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'senju_halo_rush') {
            // 不動の慈悲・黄金光背突貫
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 34); ctx.lineTo(208 + prog * 28, -68 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(152 + prog * 24, -104, 34, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'senju_palm_wave') {
            // 黄金千手・多重掌底波
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#facc15' : '#fef08a';
                ctx.lineWidth = 8.0 - k * 1.5;
                ctx.beginPath(); ctx.arc(76 + k * 34 + prog * 22, -114, 30 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 千本の手・超速百烈掌打（無数の黄金掌印！）
            for (let k = 0; k < 6; k++) {
                const px = 64 + k * 24 + prog * 24, py = -148 + (k % 3) * 32;
                ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'hyakki_yokai_flurry' || fxId === 'hyakki_jaw_crush' || fxId === 'hyakki_ouma_lift' || fxId === 'hyakki_parade_rush' || fxId === 'hyakki_moon_slam' || fxId === 'hyakki_eclipse_finish') {
        if (fxId === 'hyakki_eclipse_finish') {
            // 逢魔が時・大百鬼夜行総呑み込み〆（真っ赤な逢魔が時の満月＋漆黒の百鬼大顎＋鬼火！）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(185, 28, 28, 0.78)';
            ctx.beginPath(); ctx.arc(cx, cy - 28, 46 + prog * 24, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 11.0;
            ctx.beginPath();
            ctx.moveTo(46, cy - 68); ctx.lineTo(cx + 68, cy); ctx.lineTo(46, cy + 68);
            ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, cy, 56 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👹大百鬼夜行!!', cx, cy - 66);
        } else if (fxId === 'hyakki_moon_slam') {
            // 大妖魔・紅月怨念ギロチン〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(68, -112, 108, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(136, -22, 34 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'hyakki_ouma_lift') {
            // 逢魔が時・闇底すくい上げ（紫紅の怨念アーク＆鬼火！）
            ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(66, -64, 88, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(76 + k * 20, -34 - k * 26 - prog * 24, 7.5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'hyakki_parade_rush') {
            // 百鬼夜行・万魔大行進突貫
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 8.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 36); ctx.lineTo(208 + prog * 28, -66 - k * 36); ctx.stroke();
            }
            ctx.fillStyle = '#ef4444';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(98 + k * 26 + prog * 22, -124 + (k % 2) * 32, 6.5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'hyakki_jaw_crush') {
            // 百鬼の顎・怨念噛み砕き
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 8.5;
            ctx.beginPath();
            ctx.moveTo(54, -164); ctx.lineTo(176 + prog * 22, -112); ctx.lineTo(54, -60);
            ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(132 + prog * 20, -112, 30 + prog * 18, 0, Math.PI * 2); ctx.stroke();
        } else {
            // 百の怪異・高速妖魔乱舞
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(46, -152 + k * 20); ctx.lineTo(196 + prog * 26, -104 + k * 22); ctx.stroke();
            }
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(56, -148); ctx.lineTo(198 + prog * 26, -100); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'amaterasu_penlight_flurry' || fxId === 'amaterasu_sun_wave' || fxId === 'amaterasu_sunrise_lift' || fxId === 'amaterasu_stage_rush' || fxId === 'amaterasu_iwato_slam' || fxId === 'amaterasu_encore_finish') {
        if (fxId === 'amaterasu_encore_finish') {
            // 高天原スーパーライブ!!・神域日輪アンコール〆（極大太陽日輪＋放射サンビーム＋ENCORE!!）
            const cx = 128 + prog * 20, cy = -114;
            ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
            ctx.beginPath(); ctx.arc(cx, cy, 42 + prog * 30, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(cx, cy, 56 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + prog * 1.5;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
                ctx.lineTo(cx + Math.cos(a) * (76 + prog * 36), cy + Math.sin(a) * (76 + prog * 36));
                ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('☀ ENCORE!! ☀', cx, cy - 66);
        } else if (fxId === 'amaterasu_iwato_slam') {
            // 天岩戸オープン・爆光アンコール直撃〆
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(68, -112, 106, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(134, -22, 32 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'amaterasu_sunrise_lift') {
            // 朝焼けスポット・天照リフトアップ
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(66, -64, 86, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(78, -72, 98, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'amaterasu_stage_rush') {
            // 太陽神フェス・ステージダイブ突貫
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -66 - k * 34); ctx.lineTo(204 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('☀️声出せーッ!!', 62 + prog * 22, -148);
        } else if (fxId === 'amaterasu_sun_wave') {
            // 高天原アリーナ・日輪スピーカー衝撃波
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#f97316' : '#fef08a';
                ctx.lineWidth = 8.0 - k * 1.5;
                ctx.beginPath(); ctx.arc(76 + k * 32 + prog * 22, -114, 28 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 神域コール・極太ペンライト連打
            const sc = ['#fde047', '#f97316', '#ec4899'];
            for (let k = -1; k <= 1; k++) {
                ctx.strokeStyle = sc[k + 1]; ctx.lineWidth = 6.5;
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 18); ctx.lineTo(186 + prog * 26, -124 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('☀', 148 + prog * 22, -150);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'maou_claw_lightning' || fxId === 'maou_kanabo_sweep' || fxId === 'maou_hellfire_lift' || fxId === 'maou_thunder_rush' || fxId === 'maou_kanabo_crush' || fxId === 'maou_meteor_finish') {
        if (fxId === 'maou_meteor_finish') {
            // 魔王降臨・獄炎黒雷メテオ〆（漆黒の紅蓮メテオ＋紫黒雷撃＋魔王降臨!!）
            const cx = 132 + prog * 22, cy = -114;
            ctx.fillStyle = 'rgba(127, 29, 29, 0.72)';
            ctx.beginPath(); ctx.arc(cx, cy, 52 + prog * 36, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(cx, cy, 64 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 5.5;
            ctx.beginPath();
            ctx.moveTo(cx - 24, -260); ctx.lineTo(cx + 18, -168); ctx.lineTo(cx - 18, -108); ctx.lineTo(cx + 14, -18);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👹獄炎黒雷メテオ!!', cx, cy - 66);
        } else if (fxId === 'maou_kanabo_crush') {
            // 鬼神・大金棒天地粉砕〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 11.5;
            ctx.beginPath(); ctx.arc(68, -116, 114, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(138, -22, 34 + prog * 46, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'maou_hellfire_lift') {
            // 奈落の業火・大金棒すくい上げ
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(68, -64, 92, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(82, -72, 106, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'maou_thunder_rush') {
            // 魔王覇気・黒雷突貫クラッシュ
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 8.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 38); ctx.lineTo(212 + prog * 28, -68 - k * 38); ctx.stroke();
            }
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(32, -112); ctx.lineTo(106, -138); ctx.lineTo(148, -88); ctx.lineTo(214 + prog * 28, -114); ctx.stroke();
        } else if (fxId === 'maou_kanabo_sweep') {
            // 鬼神・大金棒横薙ぎ
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(72, -116, 98, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(86, -116, 110, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 黒雷魔爪・高速引き裂き連打
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(46, -156 + k * 20); ctx.lineTo(196 + prog * 26, -108 + k * 22); ctx.stroke();
            }
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(56, -152); ctx.lineTo(198 + prog * 26, -104); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'azazel_feather_flurry' || fxId === 'azazel_spear_sweep' || fxId === 'azazel_abyss_lift' || fxId === 'azazel_wing_rush' || fxId === 'azazel_judgment_slam' || fxId === 'azazel_apocalypse_finish') {
        if (fxId === 'azazel_apocalypse_finish') {
            // 終末の審判!!・堕天の黙示録大崩壊〆（漆黒の翼光背＋真紅の黙示録十字＋JUDGMENT!!）
            const cx = 128 + prog * 22, cy = -114;
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(cx, cy, 58 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.0;
            ctx.beginPath();
            ctx.moveTo(cx, -250); ctx.lineTo(cx, -18);
            ctx.moveTo(cx - 66, cy - 22); ctx.lineTo(cx + 66, cy - 22);
            ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(cx, cy, 36 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('APOCALYPSE!!', cx, cy - 64);
        } else if (fxId === 'azazel_judgment_slam') {
            // 黙示録の裁き・断罪の槍落とし〆
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.moveTo(46, -210); ctx.lineTo(156 + prog * 24, -18); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(152 + prog * 20, -22, 32 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'azazel_abyss_lift') {
            // 堕天の魔陣・終末すくい上げ
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(66, -64, 86, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(78, -72, 98, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'azazel_wing_rush') {
            // 堕天使強襲・漆黒ウイング突貫
            ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 8.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 34); ctx.lineTo(204 + prog * 28, -68 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.ellipse(154 + prog * 24, -104, 22, 52, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'azazel_spear_sweep') {
            // 黙示録の槍・横薙ぎ一閃
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(70, -114, 92, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(84, -114, 104, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 漆黒の羽根・高速フェザー連斬
            for (let k = 0; k < 5; k++) {
                const fx = 62 + k * 28 + prog * 24, fy = -144 + (k % 3) * 24;
                ctx.fillStyle = (k % 2 === 0) ? '#18181b' : '#7e22ce';
                ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.ellipse(fx, fy, 14, 5, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'kokuryu_fist_flurry' || fxId === 'kokuryu_body_blow' || fxId === 'kokuryu_dragon_lift' || fxId === 'kokuryu_flash_rush' || fxId === 'kokuryu_king_lariat' || fxId === 'kokuryu_dragon_finish') {
        if (fxId === 'kokuryu_dragon_finish') {
            // 龍神覚醒!!・黒金龍昇天フィニッシュ〆（漆黒＆黄金の螺旋昇龍＋龍神覚醒!!）
            const cx = 122 + prog * 20;
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 14.0;
            ctx.beginPath();
            ctx.moveTo(cx - 24, -14); ctx.bezierCurveTo(cx + 68, -86, cx - 54, -158, cx + 28, -242);
            ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(cx - 24, -14); ctx.bezierCurveTo(cx + 68, -86, cx - 54, -158, cx + 28, -242);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(cx + 6, -118, 48 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🐉黒金龍昇天!!', cx + 8, -182);
        } else if (fxId === 'kokuryu_king_lariat') {
            // 路地裏の頂点・黒金覇王ラリアット〆
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 13.0;
            ctx.beginPath(); ctx.moveTo(20, -124); ctx.lineTo(208 + prog * 28, -124); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(20, -124); ctx.lineTo(212 + prog * 28, -124); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(158 + prog * 24, -124, 20, 52, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'kokuryu_dragon_lift') {
            // 昇龍脚・黒金アッパー蹴り上げ
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(64, -64, 86, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(64, -64, 86, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
        } else if (fxId === 'kokuryu_flash_rush') {
            // 黒龍閃・残像ステップ突貫
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -62 - k * 34); ctx.lineTo(206 + prog * 28, -62 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(28, -96); ctx.lineTo(212 + prog * 28, -96); ctx.stroke();
        } else if (fxId === 'kokuryu_body_blow') {
            // 黒龍・剛掌ボディブロー
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(88 + prog * 20, -108, 38 + prog * 22, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(98 + prog * 22, -108, 48 + prog * 24, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
        } else {
            // 伝説の拳・超速黒金連打
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 8.0;
            ctx.beginPath();
            ctx.moveTo(36, -132); ctx.lineTo(176 + prog * 24, -132);
            ctx.moveTo(30, -108); ctx.lineTo(166 + prog * 22, -108);
            ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(36, -132); ctx.lineTo(180 + prog * 24, -132);
            ctx.moveTo(30, -108); ctx.lineTo(170 + prog * 22, -108);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'yamakage_mud_slash' || fxId === 'yamakage_shovel_relay' || fxId === 'yamakage_tape_lift' || fxId === 'yamakage_news_rush' || fxId === 'yamakage_landslide_slam' || fxId === 'yamakage_fog_finish') {
        if (fxId === 'yamakage_fog_finish') {
            // モザイク崩壊!!・山霧ストロボ封鎖〆（赤青パトランプ閃光＋黄黒KEEP OUT規制線X封鎖！）
            const cx = 124 + prog * 20, cy = -108;
            ctx.fillStyle = (prog < 0.5) ? 'rgba(239, 68, 68, 0.34)' : 'rgba(59, 130, 246, 0.34)';
            ctx.beginPath(); ctx.arc(cx, cy, 58 + prog * 34, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#eab308'; ctx.lineWidth = 11.0;
            ctx.beginPath();
            ctx.moveTo(42, -172); ctx.lineTo(202 + prog * 22, -36);
            ctx.moveTo(202 + prog * 22, -172); ctx.lineTo(42, -36);
            ctx.stroke();
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 5.0;
            ctx.setLineDash([10, 10]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 16px monospace'; ctx.textAlign = 'center';
            ctx.fillText('⚠ KEEP OUT ⚠', cx, cy - 58);
        } else if (fxId === 'yamakage_landslide_slam') {
            // 土砂崩れ・鉄スコップ大かち割り〆
            ctx.strokeStyle = '#a16207'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(64, -108, 98, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.fillStyle = '#78350f';
            for (let k = 0; k < 6; k++) {
                ctx.fillRect(72 + k * 20, -34 - (k % 3) * 18 - prog * 18, 12, 12);
            }
            ctx.strokeStyle = '#eab308'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 28 + prog * 40, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'yamakage_tape_lift') {
            // KEEP OUT規制線・足元テープすくい上げ（黄黒ストライプの規制線アーク！）
            ctx.strokeStyle = '#eab308'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4.5;
            ctx.setLineDash([8, 8]);
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.setLineDash([]);
        } else if (fxId === 'yamakage_news_rush') {
            // ニュース速報!!・モザイク山霧突貫（速報テロップ＋モザイクブロック！）
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(36 + prog * 26, -162, 146, 26);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5;
            ctx.strokeRect(36 + prog * 26, -162, 146, 26);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('📰 ニュース速報!!', 109 + prog * 26, -144);
            for (let k = 0; k < 5; k++) {
                ctx.fillStyle = (k % 2 === 0) ? 'rgba(15, 23, 42, 0.8)' : 'rgba(234, 179, 8, 0.72)';
                ctx.fillRect(42 + k * 28 + prog * 24, -118 + (k % 2) * 20, 22, 18);
            }
        } else if (fxId === 'yamakage_shovel_relay') {
            // 山影スコップ・横薙ぎ中継
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(68, -112, 86, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#eab308'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(82, -112, 98, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 泥スコップ・高速掘り返し連打
            ctx.strokeStyle = '#a16207'; ctx.lineWidth = 6.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 18); ctx.lineTo(176 + prog * 24, -124 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#78350f';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(112 + k * 18 + prog * 20, -138 + (k % 2) * 28, 5.5, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'unko_towel_flurry' || fxId === 'unko_slap_relay' || fxId === 'unko_bucket_lift' || fxId === 'unko_shuraba_rush' || fxId === 'unko_bucket_slam' || fxId === 'unko_steam_finish') {
        if (fxId === 'unko_steam_finish') {
            // 巨大鼻MAX!!・激怒鼻息ロウリュ大噴射〆（2条の特大灼熱鼻息蒸気ジェット＋怒りマーク！）
            const gNose = ctx.createLinearGradient(32, -118, 226 + prog * 28, -118);
            gNose.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            gNose.addColorStop(0.45, 'rgba(244, 63, 94, 0.85)');
            gNose.addColorStop(1, 'rgba(251, 146, 60, 0.15)');
            ctx.fillStyle = gNose;
            [-22, 16].forEach(oy => {
                ctx.beginPath();
                ctx.moveTo(32, -122 + oy);
                ctx.lineTo(226 + prog * 28, -158 + oy);
                ctx.lineTo(226 + prog * 28, -86 + oy);
                ctx.lineTo(32, -108 + oy);
                ctx.closePath(); ctx.fill();
            });
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(138 + prog * 22, -118, 46 + prog * 34, -Math.PI * 0.65, Math.PI * 0.65); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('💢鼻息ロウリュMAX!!', 128 + prog * 20, -172);
        } else if (fxId === 'unko_bucket_slam') {
            // デカ目プレッシャー・全力木桶スマッシュ〆
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(64, -108, 98, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 28 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#bae6fd';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(82 + k * 22, -32 - (k % 2) * 28 - prog * 24, 7, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'unko_bucket_lift') {
            // 横流し木桶＆シャンプー・足元すくい上げ（泡＆水しぶきアーク！）
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 18, -32 - k * 24 - prog * 24, 9, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'unko_shuraba_rush') {
            // 密告電話ブチギレ!!・修羅場ダッシュ突進
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -62 - k * 34); ctx.lineTo(198 + prog * 28, -62 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('💢既読無視許さない!!', 54 + prog * 22, -148);
        } else if (fxId === 'unko_slap_relay') {
            // 修羅場ビンタ・連続往復中継
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(70, -114, 84, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(84, -114, 96, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 業務用タオル・超高速シバき連打
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(38, -134); ctx.quadraticCurveTo(112, -158, 184 + prog * 24, -118);
            ctx.moveTo(38, -104); ctx.quadraticCurveTo(112, -82, 178 + prog * 22, -116);
            ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(146 + prog * 22, -118, 22, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'drkirameki_pusher_flurry' || fxId === 'drkirameki_diamond_relay' || fxId === 'drkirameki_wire_lift' || fxId === 'drkirameki_sparkle_rush' || fxId === 'drkirameki_laser_slam' || fxId === 'drkirameki_golden_finish') {
        if (fxId === 'drkirameki_golden_finish') {
            // 黄金比オーバードーズ!!・特大美容レーザー照射〆（黄金比レーザー＆キラキラ星爆発！）
            const gGold = ctx.createLinearGradient(34, -116, 232 + prog * 26, -116);
            gGold.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
            gGold.addColorStop(0.4, 'rgba(250, 204, 21, 0.90)');
            gGold.addColorStop(1, 'rgba(56, 189, 248, 0.20)');
            ctx.fillStyle = gGold;
            ctx.fillRect(34, -148 - prog * 12, 198 + prog * 26, 64 + prog * 24);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(138 + prog * 22, -116, 46 + prog * 32, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('✨黄金比MAX!!✨', 132 + prog * 20, -172);
        } else if (fxId === 'drkirameki_laser_slam') {
            // 術後ダウンタイム・美容レーザー直撃〆
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.moveTo(42, -178); ctx.lineTo(192 + prog * 26, -24); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(148 + prog * 18, -36, 30 + prog * 36, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'drkirameki_wire_lift') {
            // 糸リフトワイヤー・下段引き上げリフト（黄金の糸リフト線＆リフトアップアーク！）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.0;
            for (let k = 0; k < 4; k++) {
                const wx = 70 + k * 22;
                ctx.beginPath(); ctx.moveTo(wx, -18); ctx.lineTo(wx + 12, -178 - prog * 24); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 13px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('✨リフトUP!!', 70 + prog * 18, -148);
        } else if (fxId === 'drkirameki_sparkle_rush') {
            // カリスマ執刀・キラメキステップ突貫
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -64 - k * 34); ctx.lineTo(198 + prog * 28, -64 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('✦ ✧ ✦', 124 + prog * 24, -144);
        } else if (fxId === 'drkirameki_diamond_relay') {
            // ダイヤモンド・リフト中継斬（ひし形ダイヤ閃光＋黄金弧！）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(68, -112, 86, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.0;
            ctx.beginPath();
            ctx.moveTo(126 + prog * 22, -146); ctx.lineTo(154 + prog * 22, -112);
            ctx.lineTo(126 + prog * 22, -78); ctx.lineTo(98 + prog * 22, -112);
            ctx.closePath(); ctx.stroke();
        } else {
            // 二重プッシャー・超速黄金比連突き
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -126 + k * 16); ctx.lineTo(186 + prog * 26, -126 + k * 18); ctx.stroke();
            }
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('✨', 156 + prog * 22, -146);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'kanibbean_flintlock_rush' || fxId === 'kanibbean_claw_crush' || fxId === 'kanibbean_anchor_lift' || fxId === 'kanibbean_cannon_rush' || fxId === 'kanibbean_claw_guillotine' || fxId === 'kanibbean_boiled_finish') {
        if (fxId === 'kanibbean_boiled_finish') {
            // 沸騰キャプテン覚醒!!・大砲全門一斉砲撃〆（真紅の沸騰蒸気＋黒鉄砲弾＋FIRE!!）
            const cx = 126 + prog * 22, cy = -106;
            ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
            ctx.beginPath(); ctx.arc(cx, cy, 40 + prog * 36, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(cx, cy, 56 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            for (let k = -1; k <= 1; k++) {
                ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(64 + prog * 96, cy + k * 34, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🦀沸騰全門砲撃!!', cx, cy - 58);
        } else if (fxId === 'kanibbean_claw_guillotine') {
            // 大ハサミ・純金も断つ真っ二つ斬り〆（巨大な真紅Xハサミ！）
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10.5;
            ctx.beginPath();
            ctx.moveTo(42, -176); ctx.lineTo(196 + prog * 26, -32);
            ctx.moveTo(42, -32); ctx.lineTo(196 + prog * 26, -176);
            ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(124 + prog * 18, -104, 38 + prog * 26, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'kanibbean_anchor_lift') {
            // 海賊錨フック・甲板すくい上げ
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(76, -72, 94, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'kanibbean_cannon_rush') {
            // 紅海賊団・大砲推進突貫ダッシュ
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -62 - k * 34); ctx.lineTo(198 + prog * 28, -62 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Black Ops One", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🏴‍☠️FULL BLAST!!', 56 + prog * 22, -148);
        } else if (fxId === 'kanibbean_claw_crush') {
            // 4本腕・カトラス＆ハサミ連撃中継
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(68, -112, 84, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(82, -112, 98, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 二丁フリントロック・高速連射
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(46, -124 + k * 18); ctx.lineTo(186 + prog * 26, -124 + k * 18); ctx.stroke();
            }
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.arc(64, -124, 14, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'zeta00_plasma_flurry' || fxId === 'zeta00_searchlight_pulse' || fxId === 'zeta00_tractor_lift' || fxId === 'zeta00_ufo_rush' || fxId === 'zeta00_abduct_drop' || fxId === 'zeta00_mothership_finish') {
        if (fxId === 'zeta00_mothership_finish') {
            // 臨界観測!!・マザーシップ軌道砲撃〆（空から降る特大シアン＆エメラルド軌道レーザー！）
            const cx = 128 + prog * 18;
            const gBeam = ctx.createLinearGradient(cx - 48, -260, cx + 48, 0);
            gBeam.addColorStop(0, 'rgba(34, 211, 238, 0.92)');
            gBeam.addColorStop(0.5, 'rgba(74, 222, 128, 0.85)');
            gBeam.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
            ctx.fillStyle = gBeam;
            ctx.fillRect(cx - 38 - prog * 16, -260, 76 + prog * 32, 248);
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(cx, -24, 34 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 15px monospace'; ctx.textAlign = 'center';
            ctx.fillText('🛸MOTHERSHIP BEAM!!', cx, -192);
        } else if (fxId === 'zeta00_abduct_drop') {
            // 検体回収・アブダクション落下落とし〆
            const cx = 122 + prog * 18;
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.moveTo(cx, -220); ctx.lineTo(cx, -20); ctx.stroke();
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(cx, -22, 30 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'zeta00_tractor_lift') {
            // トラクタービーム・無重力吸引リフト（上へ吸い上げる緑シアン円錐＆リング！）
            const cx = 104 + prog * 16;
            ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
            ctx.beginPath();
            ctx.moveTo(cx - 18, -220); ctx.lineTo(cx + 18, -220); ctx.lineTo(cx + 58, -14); ctx.lineTo(cx - 58, -14);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4.5;
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.ellipse(cx, -28 - k * 38 - prog * 28, 34 - k * 4, 10, 0, 0, Math.PI * 2); ctx.stroke();
            }
        } else if (fxId === 'zeta00_ufo_rush') {
            // 未確認飛行物体・亜光速UFO突貫
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -68 - k * 32); ctx.lineTo(204 + prog * 28, -68 - k * 32); ctx.stroke();
            }
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.ellipse(144 + prog * 24, -104, 38, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (fxId === 'zeta00_searchlight_pulse') {
            // UFOサーチライト・照準ロック衝撃波
            const cx = 114 + prog * 22, cy = -108;
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(cx, cy, 40 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(cx - 54, cy); ctx.lineTo(cx + 54, cy);
            ctx.moveTo(cx, cy - 54); ctx.lineTo(cx, cy + 54);
            ctx.stroke();
        } else {
            // 宇宙通信・高速プラズマ連射
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 18); ctx.lineTo(188 + prog * 26, -124 + k * 18); ctx.stroke();
            }
            ctx.fillStyle = '#4ade80';
            ctx.beginPath(); ctx.arc(164 + prog * 24, -124, 12, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'sanpachi_tsukkomi_flurry' || fxId === 'sanpachi_harisen_relay' || fxId === 'sanpachi_zukkoke_lift' || fxId === 'sanpachi_stage_rush' || fxId === 'sanpachi_harisen_slam' || fxId === 'sanpachi_redlamp_finish') {
        if (fxId === 'sanpachi_redlamp_finish') {
            // 客席総立ち爆笑!!・黄金ハリセン＆赤ランプ大オチ〆（特大黄金ハリセン弧＋真っ赤な回転灯＋爆笑!!）
            const cx = 122 + prog * 22, cy = -108;
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 11.5;
            ctx.beginPath(); ctx.arc(64, -112, 112, -Math.PI * 0.55, Math.PI * 0.38); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.0;
            ctx.beginPath(); ctx.arc(cx, cy, 46 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 20px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('😂大爆笑!!', cx, cy - 54);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 14px "Noto Sans JP", sans-serif';
            ctx.fillText('もうええわ!!', cx, cy + 12);
        } else if (fxId === 'sanpachi_harisen_slam') {
            // 極太ハリセン・渾身どつきかち割り〆
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(64, -108, 102, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(128, -22, 28 + prog * 40, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'sanpachi_zukkoke_lift') {
            // ズッコケ転倒・足元ハリセン跳ね上げ
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(76, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('どないやねん!!', 68 + prog * 18, -148);
        } else if (fxId === 'sanpachi_stage_rush') {
            // 出囃子全開!!・舞台袖からダッシュツッコミ
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -62 - k * 34); ctx.lineTo(198 + prog * 28, -62 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🎤はいどーも!!', 64 + prog * 22, -148);
        } else if (fxId === 'sanpachi_harisen_relay') {
            // 黄金ツッコミ・スマッシュ中継（特大ハリセン扇形！）
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(68, -112, 86, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(82, -112, 98, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // なんでやねん高速ツッコミ連打
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 18); ctx.lineTo(176 + prog * 24, -124 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('バシッ!!', 136 + prog * 22, -150);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'puppetmaestro_wood_flurry' || fxId === 'puppetmaestro_string_sweep' || fxId === 'puppetmaestro_string_lift' || fxId === 'puppetmaestro_doll_rush' || fxId === 'puppetmaestro_crossbar_slam' || fxId === 'puppetmaestro_cursed_finish') {
        if (fxId === 'puppetmaestro_cursed_finish') {
            // 主客逆転!!・呪いの木偶大傀儡劇〆（上から降る紫紅の操り糸＋巨大クロスバー＋傀儡劇!!）
            const cx = 122 + prog * 22, cy = -108;
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 3.0;
            for (let k = -2; k <= 2; k++) {
                ctx.beginPath(); ctx.moveTo(cx + k * 24, -245); ctx.lineTo(cx + k * 14, cy + 48); ctx.stroke();
            }
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(cx, cy, 54 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(cx - 56, cy - 34); ctx.lineTo(cx + 56, cy + 34);
            ctx.moveTo(cx + 56, cy - 34); ctx.lineTo(cx - 56, cy + 34);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🎭主客逆転!!', cx, cy - 58);
        } else if (fxId === 'puppetmaestro_crossbar_slam') {
            // クロスバー・呪いの断頭台落とし〆
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(64, -108, 98, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#f87171'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 28 + prog * 40, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'puppetmaestro_string_lift') {
            // 操り糸・足元吊り上げリフト（天へ引っ張る光の糸＋紫アーク！）
            ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
            for (let k = 0; k < 4; k++) {
                const sx = 72 + k * 22;
                ctx.beginPath(); ctx.moveTo(sx, -16); ctx.lineTo(sx, -184 - prog * 24); ctx.stroke();
            }
        } else if (fxId === 'puppetmaestro_doll_rush') {
            // 腹話術・ギニョール突貫ダッシュ
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -64 - k * 34); ctx.lineTo(196 + prog * 28, -64 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#f87171'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(146 + prog * 24, -102, 24, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'puppetmaestro_string_sweep') {
            // 人形劇・操り糸スイング中継
            ctx.strokeStyle = '#d8b4fe'; ctx.lineWidth = 6.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.arc(68, -112 + k * 14, 82 + k * 8, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            }
        } else {
            // ギニョール・高速カタカタ連噛み
            ctx.strokeStyle = '#d8b4fe'; ctx.lineWidth = 5.5;
            ctx.beginPath();
            ctx.moveTo(46, -148); ctx.lineTo(176 + prog * 24, -112); ctx.lineTo(46, -78);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('カタカタッ!!', 124 + prog * 20, -148);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'manhole_wrench_rush' || fxId === 'manhole_lid_swing' || fxId === 'manhole_steam_lift' || fxId === 'manhole_surf_rush' || fxId === 'manhole_lid_slam' || fxId === 'manhole_gator_finish') {
        if (fxId === 'manhole_gator_finish') {
            // 蒸気暴発＆下水道ワニ!!・噛み砕き大噴火〆（巨大な緑ワニ顎＋高圧白蒸気爆発！）
            const cx = 122 + prog * 22, cy = -102;
            ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 10.5;
            ctx.beginPath();
            ctx.moveTo(48, cy - 64); ctx.lineTo(cx + 68, cy - 8); ctx.lineTo(48, cy + 56);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            for (let k = 0; k < 4; k++) {
                const tx = 76 + k * 24;
                ctx.beginPath(); ctx.moveTo(tx, cy - 42 + k * 8); ctx.lineTo(tx + 9, cy - 22 + k * 6); ctx.lineTo(tx + 18, cy - 38 + k * 8); ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(74 + k * 24, cy - 30 - (k % 2) * 32 - prog * 28, 16, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🐊蒸気ワニ爆砕!!', cx, cy - 64);
        } else if (fxId === 'manhole_lid_slam') {
            // マンホール落とし・鉄蓋ギロチン封印〆（重厚な円盤鉄蓋＋衝撃波！）
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(64, -108, 98, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(124, -22, 30 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'manhole_steam_lift') {
            // 地下蒸気配管・高圧スチーム噴射上げ（足元から噴き上がる白い高圧蒸気柱！）
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(82 + (k % 2 === 0 ? -12 : 12), -24 - k * 30 - prog * 28, 15, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'manhole_surf_rush') {
            // 鉄蓋サーフィン・下水道突貫ダッシュ
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -44 - k * 34); ctx.lineTo(198 + prog * 28, -44 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#475569'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(126 + prog * 26, -32, 38, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (fxId === 'manhole_lid_swing') {
            // 鉄マンホール蓋・横薙ぎディスク
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(70, -108, 86, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(82, -108, 98, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 配管スパナ・高速ボルト締め連打
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 6.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -122 + k * 18); ctx.lineTo(176 + prog * 24, -122 + k * 20); ctx.stroke();
            }
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(146 + prog * 22, -122, 18, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'roulettequeen_chip_flurry' || fxId === 'roulettequeen_edge_sweep' || fxId === 'roulettequeen_chip_lift' || fxId === 'roulettequeen_vip_rush' || fxId === 'roulettequeen_wheel_slam' || fxId === 'roulettequeen_allin_finish') {
        if (fxId === 'roulettequeen_allin_finish') {
            // ALL IN 00!!・VIP女帝ジャックポット〆（赤黒緑の巨大ルーレット盤＋黄金ALL IN 00!!）
            const cx = 122 + prog * 22, cy = -108;
            const rCols = ['#dc2626', '#18181b', '#16a34a', '#dc2626', '#18181b', '#eab308'];
            for (let k = 0; k < 6; k++) {
                const a0 = (k / 6) * Math.PI * 2 + prog * 2.5;
                const a1 = ((k + 1) / 6) * Math.PI * 2 + prog * 2.5;
                ctx.strokeStyle = rCols[k]; ctx.lineWidth = 11.0;
                ctx.beginPath(); ctx.arc(cx, cy, 52 + prog * 30, a0, a1); ctx.stroke();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(cx, cy, 34 + prog * 22, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('ALL IN 00!!', cx, cy - 58);
            ctx.fillStyle = '#4ade80';
            ctx.font = '900 16px monospace';
            ctx.fillText('★ VIP WIN ★', cx, cy + 8);
        } else if (fxId === 'roulettequeen_wheel_slam') {
            // 運命のルーレット盤・大回転エッジ斬〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(64, -108, 102, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(76, -108, 114, -Math.PI * 0.55, Math.PI * 0.25); ctx.stroke();
        } else if (fxId === 'roulettequeen_chip_lift') {
            // カジノチップ・足元タワー跳ね上げ（積み上がる赤黄カジノチップ！）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            for (let k = 0; k < 5; k++) {
                ctx.fillStyle = (k % 2 === 0) ? '#dc2626' : '#18181b';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(94 + k * 8, -22 - k * 24 - prog * 24, 18, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else if (fxId === 'roulettequeen_vip_rush') {
            // 赤か黒か!!・VIPヒールステップ突撃
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.moveTo(16, -126); ctx.lineTo(198 + prog * 28, -126); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.moveTo(16, -96); ctx.lineTo(198 + prog * 28, -96); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Black Ops One", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('♦ RED or BLACK ♠', 52 + prog * 22, -148);
        } else if (fxId === 'roulettequeen_edge_sweep') {
            // ロイヤル・フラッシュ中継斬
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(68, -112, 86, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(80, -112, 98, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // ダイヤ＆スペード・高速トランプ＆チップ連斬
            const suits = ['♦', '♠', '♥', '♣'];
            for (let k = 0; k < 4; k++) {
                const tx = 64 + k * 28 + prog * 24, ty = -126 + (k % 2 === 0 ? -14 : 14);
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
                ctx.fillRect(tx - 10, ty - 14, 20, 26); ctx.strokeRect(tx - 10, ty - 14, 20, 26);
                ctx.fillStyle = (k % 2 === 0) ? '#dc2626' : '#09090b';
                ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(suits[k], tx, ty + 4);
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'drgenom_scalpel_flurry' || fxId === 'drgenom_dna_inject' || fxId === 'drgenom_chimera_claw' || fxId === 'drgenom_table_lift' || fxId === 'drgenom_chimera_rush' || fxId === 'drgenom_serum_slam' || fxId === 'drgenom_chimera_finish') {
        if (fxId === 'drgenom_chimera_finish') {
            // 狂気MAX!!・キメラ0号完全解放オペ〆（二重らせんDNA＋蛍光緑＆真紅の野獣クロス爪痕！）
            const cx = 122 + prog * 22, cy = -108;
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(cx, cy, 54 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(cx - 64, cy - 58 + k * 20);
                ctx.lineTo(cx + 68, cy + 54 + k * 20);
                ctx.stroke();
            }
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 4.0;
            ctx.beginPath();
            ctx.moveTo(32, cy); ctx.bezierCurveTo(88, cy - 56, 134, cy + 56, 198 + prog * 24, cy);
            ctx.stroke();
            ctx.fillStyle = '#bef264';
            ctx.font = '900 16px monospace'; ctx.textAlign = 'center';
            ctx.fillText('🧬CHIMERA MAX!!', cx, cy - 58);
        } else if (fxId === 'drgenom_serum_slam') {
            // 極太試験管・変異劇薬クラッシュ〆（蛍光グリーンの劇薬飛散＆爆発リング！）
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -108, 96, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.fillStyle = 'rgba(132, 204, 22, 0.85)';
            for (let k = 0; k < 6; k++) {
                const a = -Math.PI + (k / 5) * Math.PI;
                ctx.beginPath(); ctx.arc(124 + Math.cos(a) * (34 + prog * 44), -24 + Math.sin(a) * (34 + prog * 44), 8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 26 + prog * 38, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'drgenom_table_lift') {
            // 解剖テーブル・標本すくい上げ
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(76, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'drgenom_chimera_rush') {
            // キメラ0号突貫・暴走捕食ダッシュ
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -58 - k * 34); ctx.lineTo(198 + prog * 28, -58 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.ellipse(150 + prog * 24, -92, 20, 48, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'drgenom_chimera_claw') {
            // キメラ0号・高速野獣引っ掻き
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -148 + k * 18); ctx.lineTo(186 + prog * 26, -102 + k * 20); ctx.stroke();
            }
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(52, -144); ctx.lineTo(190 + prog * 26, -98); ctx.stroke();
        } else if (fxId === 'drgenom_dna_inject') {
            // 変異アンプル・遺伝子注入打ち（二重らせん光線！）
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 6.0;
            ctx.beginPath(); ctx.moveTo(32, -112); ctx.bezierCurveTo(86, -148, 134, -76, 192 + prog * 24, -112); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(32, -112); ctx.bezierCurveTo(86, -76, 134, -148, 192 + prog * 24, -112); ctx.stroke();
        } else {
            // 闇メス・二連＆十字切開
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5.5;
            ctx.beginPath();
            ctx.moveTo(46, -154); ctx.lineTo(176 + prog * 24, -92);
            ctx.moveTo(46, -92); ctx.lineTo(176 + prog * 24, -154);
            ctx.stroke();
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.arc(114 + prog * 18, -122, 26, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'circusjoker_pin_flurry' || fxId === 'circusjoker_hammer_relay' || fxId === 'circusjoker_jackbox_lift' || fxId === 'circusjoker_firehoop_rush' || fxId === 'circusjoker_bomb_slam' || fxId === 'circusjoker_firecircus_finish') {
        if (fxId === 'circusjoker_firecircus_finish') {
            // 笑顔崩壊・ファイヤーサーカス大爆破〆（燃える巨大火の輪＋爆裂紙吹雪＋SHOWTIME!!）
            const cx = 124 + prog * 22, cy = -108;
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(cx, cy, 56 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, cy, 38 + prog * 26, 0, Math.PI * 2); ctx.stroke();
            const cCols = ['#ec4899', '#38bdf8', '#fde047', '#ef4444', '#4ade80', '#a855f7'];
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + prog * 3;
                ctx.fillStyle = cCols[k];
                ctx.fillRect(cx + Math.cos(a) * (48 + prog * 44), cy + Math.sin(a) * (48 + prog * 44), 12, 8);
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('SHOWTIME!!', cx, cy - 58);
        } else if (fxId === 'circusjoker_bomb_slam') {
            // カオスランダム・導火線ボム大炸裂〆（真っ黒ボム＋紅蓮爆風！）
            const cx = 122 + prog * 20, cy = -94;
            ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
            ctx.beginPath(); ctx.arc(cx, cy, 34 + prog * 38, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(cx, cy, 46 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('BOOM!!', cx, cy + 6);
        } else if (fxId === 'circusjoker_jackbox_lift') {
            // びっくり箱・バネ飛び出しアッパー（ジグザグバネ＋特大赤グローブ！）
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.5;
            ctx.beginPath();
            ctx.moveTo(86, -12);
            for (let k = 1; k <= 5; k++) {
                ctx.lineTo(86 + (k % 2 === 0 ? -16 : 16), -12 - k * (24 + prog * 8));
            }
            ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(88, -138 - prog * 38, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (fxId === 'circusjoker_firehoop_rush') {
            // 玉乗りロケット・火の輪くぐり突撃（炎のサーカスリング！）
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.ellipse(126 + prog * 28, -96, 26, 62, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.moveTo(14, -96); ctx.lineTo(204 + prog * 28, -96); ctx.stroke();
        } else if (fxId === 'circusjoker_hammer_relay') {
            // ピエロハンマー中継（赤黄ストライプの特大衝撃アーク！）
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(70, -112, 86, -Math.PI * 0.48, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(82, -112, 98, -Math.PI * 0.40, Math.PI * 0.28); ctx.stroke();
        } else {
            // ジャグリングピン・高速クルクル連打
            const pCols = ['#ef4444', '#38bdf8', '#fde047'];
            for (let k = 0; k < 3; k++) {
                const px = 68 + k * 34 + prog * 24, py = -126 + Math.sin(prog * 12 + k * 2) * 18;
                ctx.strokeStyle = pCols[k]; ctx.lineWidth = 6.5;
                ctx.beginPath(); ctx.moveTo(px - 10, py - 12); ctx.lineTo(px + 10, py + 12); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'mokugyo_beat_flurry' || fxId === 'mokugyo_scratch_wave' || fxId === 'mokugyo_staff_lift' || fxId === 'mokugyo_turntable_rush' || fxId === 'mokugyo_bell_drop' || fxId === 'mokugyo_myoo_finish') {
        if (fxId === 'mokugyo_myoo_finish') {
            // 不動明王顕現!!・紅蓮成仏ファイナルドロップ〆（紅蓮光背リング＋梵字風黄金閃光＋成仏!!）
            const cx = 122 + prog * 22, cy = -112;
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.arc(cx, cy, 58 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.5;
            ctx.setLineDash([12, 6]);
            ctx.beginPath(); ctx.arc(cx, cy, 40 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 22px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🔥成仏!!', cx, cy + 6);
            ctx.font = '900 13px monospace';
            ctx.fillText('108 DROP!!', cx, cy - 48);
        } else if (fxId === 'mokugyo_bell_drop') {
            // 除夜の鐘ドロップ・108連打重低音〆（黄金の梵鐘衝撃波＆108！）
            const cx = 122 + prog * 18, cy = -92;
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(cx, cy, 42 + prog * 40, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, cy, 24 + prog * 26, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 22px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('108!!', cx, cy + 8);
        } else if (fxId === 'mokugyo_staff_lift') {
            // 錫杖DJ・煩悩すくい上げドロップ
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(76, -72, 94, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'mokugyo_turntable_rush') {
            // 爆音読経・ターンテーブル突貫（レコード盤回転＋重低音ライン！）
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -64 - k * 34); ctx.lineTo(196 + prog * 28, -64 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(138 + prog * 24, -104, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(138 + prog * 24, -104, 8, 0, Math.PI * 2); ctx.fill();
        } else if (fxId === 'mokugyo_scratch_wave') {
            // 爆音木魚・重低音スクラッチ打ち（同心円の重低音ビート波！）
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#facc15' : '#f97316';
                ctx.lineWidth = 7.5 - k * 1.5;
                ctx.beginPath(); ctx.arc(74 + k * 30 + prog * 22, -112, 26 + k * 10, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
            }
        } else {
            // 木魚ビート・高速108ビート連打（ポクポク音波＋♪）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.arc(64 + k * 32 + prog * 24, -118, 20 + k * 6, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
            }
            ctx.fillStyle = '#f97316';
            ctx.font = '900 16px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('ポクッ♪', 124 + prog * 22, -150);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'mira_selfie_snap' || fxId === 'mira_ringlight_flash' || fxId === 'mira_like_barrage' || fxId === 'mira_angle_lift' || fxId === 'mira_live_rush' || fxId === 'mira_unfiltered_slam' || fxId === 'mira_viral_finish') {
        if (fxId === 'mira_viral_finish') {
            // 100万再生バズ爆発!!・トレンド1位フィニッシュ〆（縦長スマホ枠＋100万再生＋ハート爆散！）
            const bx = 76 + prog * 22, by = -182;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.roundRect(bx, by, 92, 146, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(bx + 10, by + 10, 42, 14);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 9px monospace'; ctx.textAlign = 'center';
            ctx.fillText('● LIVE', bx + 31, by + 20);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 16px "Noto Sans JP", sans-serif';
            ctx.fillText('100万再生', bx + 46, by + 76);
            ctx.fillStyle = '#f472b6';
            ctx.font = '900 13px sans-serif';
            ctx.fillText('♥ BUZZ #1 ♥', bx + 46, by + 104);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(bx + 46, by + 73, 62 + prog * 26, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'mira_unfiltered_slam') {
            // 無加工リアル撮影!!・強制フィルター解除〆（真っ白なカメラフラッシュ＋シャッター枠！）
            const cx = 122 + prog * 20, cy = -106;
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.5;
            ctx.strokeRect(cx - 56, cy - 42, 112, 84);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath(); ctx.arc(cx, cy, 34 + prog * 28, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('📸無加工晒し!!', cx, cy - 48);
        } else if (fxId === 'mira_angle_lift') {
            // 縦長スマホ・ローアングル煽り撮り
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(76, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('📸✨', 112 + prog * 18, -138 - prog * 20);
        } else if (fxId === 'mira_live_rush') {
            // コラボ生配信・突撃インタビューダッシュ
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -64 - k * 34); ctx.lineTo(196 + prog * 28, -64 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(68 + prog * 22, -162, 68, 20);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 11px monospace'; ctx.textAlign = 'center';
            ctx.fillText('● ON AIR', 102 + prog * 22, -148);
        } else if (fxId === 'mira_like_barrage') {
            // いいね♡連打・高速タップラッシュ
            for (let k = 0; k < 5; k++) {
                const hx = 62 + k * 24 + prog * 24, hy = -132 + (k % 2 === 0 ? -14 : 16);
                ctx.fillStyle = (k % 2 === 0) ? '#ec4899' : '#f43f5e';
                ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('♥', hx, hy);
            }
        } else if (fxId === 'mira_ringlight_flash') {
            // リングライト・超輝度フラッシュ打ち
            const cx = 104 + prog * 22, cy = -114;
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(cx, cy, 38 + prog * 22, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(cx, cy, 48 + prog * 26, 0, Math.PI * 2); ctx.stroke();
        } else {
            // 自撮り棒・二連映えスナップ
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 5.5;
            ctx.beginPath();
            ctx.moveTo(42, -134); ctx.lineTo(176 + prog * 24, -114);
            ctx.moveTo(42, -108); ctx.lineTo(170 + prog * 22, -132);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('✨', 148 + prog * 22, -144);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'masaki_bat_combo' || fxId === 'masaki_fastball_shot' || fxId === 'masaki_slide_lift' || fxId === 'masaki_steal_rush' || fxId === 'masaki_bat_crush' || fxId === 'masaki_homerun_finish') {
        if (fxId === 'masaki_homerun_finish') {
            // 九回裏ツーアウト満塁!!・サヨナラ逆転ホームラン〆（特大バット弧＋白球閃光＋HOME RUN!!）
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(58, -116, 114, -Math.PI * 0.55, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(70, -116, 126, -Math.PI * 0.48, Math.PI * 0.28); ctx.stroke();
            const bx = 132 + prog * 54, by = -126 - prog * 54;
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('HOME RUN!!', 130 + prog * 22, -172);
        } else if (fxId === 'masaki_bat_crush') {
            // 場外弾!!・特大フルスイングかち割り〆
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(64, -108, 102, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(128, -22, 28 + prog * 40, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'masaki_slide_lift') {
            // 甲子園の土・ヘッドスライディング上げ（茶色の甲子園の土煙＆白アーク！）
            ctx.strokeStyle = '#d97706'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(68, -56, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(180, 83, 9, 0.78)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(66 + k * 22, -26 - k * 18 - prog * 22, 9, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'masaki_steal_rush') {
            // 盗塁ダッシュ・全力ベース突貫
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -52 - k * 34); ctx.lineTo(198 + prog * 28, -52 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 14px "Black Ops One", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('SAFE!!', 72 + prog * 24, -142);
        } else if (fxId === 'masaki_fastball_shot') {
            // 165km/h・渾身剛速球ストレート（燃える白球＋165km/hスピード線！）
            const bx = 76 + prog * 116, by = -118;
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.moveTo(28, by); ctx.lineTo(bx, by); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(38, by - 12); ctx.lineTo(bx, by); ctx.lineTo(38, by + 12); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 13px monospace'; ctx.textAlign = 'center';
            ctx.fillText('165km/h!', bx - 16, by - 22);
        } else {
            // 金属バット・千本ノック高速連打
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(68, -118, 76, -Math.PI * 0.44, Math.PI * 0.34); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(80, -118, 88, -Math.PI * 0.36, Math.PI * 0.26); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'matryona_shell_pop' || fxId === 'matryona_shell_bash' || fxId === 'matryona_mini_flurry' || fxId === 'matryona_molt_lift' || fxId === 'matryona_doll_spin' || fxId === 'matryona_shell_drop' || fxId === 'matryona_parade_finish') {
        if (fxId === 'matryona_parade_finish') {
            // 五重入れ子解放!!・マトリョーシカ大行進〆（大小5体の赤金マトリョーシカ弾幕！）
            const cols = ['#dc2626', '#f97316', '#eab308', '#ec4899', '#a855f7'];
            for (let k = 0; k < 5; k++) {
                const dx = 48 + k * 34 + prog * 26;
                const dy = -48 - (4 - k) * 14 - Math.abs(Math.sin(prog * 9 + k)) * 20;
                const r = 20 - k * 2.4;
                ctx.fillStyle = cols[k]; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.ellipse(dx, dy, r * 0.78, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde68a';
                ctx.beginPath(); ctx.arc(dx, dy - r * 0.35, r * 0.36, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124 + prog * 24, -92, 54 + prog * 28, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'matryona_shell_drop') {
            // 大外殻ドロップ・マトリョーシカ封印〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(118, -22, 34 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(118, -22, 20 + prog * 28, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'matryona_molt_lift') {
            // 脱皮ジャンプ・下段入れ子すくい上げ
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(76, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'matryona_doll_spin') {
            // 高速ローリング・入れ子スピン突貫
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(68 + prog * 56, -84, 42, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -56 - k * 28); ctx.lineTo(192 + prog * 28, -56 - k * 28); ctx.stroke();
            }
        } else if (fxId === 'matryona_mini_flurry') {
            // 極小ドール・超高速プチ連打
            for (let k = 0; k < 4; k++) {
                const mx = 62 + k * 28 + prog * 26, my = -104 + (k % 2 === 0 ? -16 : 16);
                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(mx, my, 9, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else if (fxId === 'matryona_shell_bash') {
            // 特大外殻・パカッと頭突きクラッシュ
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(86 + prog * 20, -104, 38 + prog * 22, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(100 + prog * 22, -104, 52 + prog * 22, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
        } else {
            // パカッと開閉・二連外殻アタック
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.arc(106 + prog * 24, -124, 30, Math.PI, Math.PI * 2);
            ctx.arc(106 + prog * 24, -92, 30, 0, Math.PI);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'tanaka_card_slash' || fxId === 'tanaka_bag_smash' || fxId === 'tanaka_key_flurry' || fxId === 'tanaka_paper_lift' || fxId === 'tanaka_train_rush' || fxId === 'tanaka_paidleave_slam' || fxId === 'tanaka_overtime_finish') {
        if (fxId === 'tanaka_overtime_finish') {
            // 24:00有給覚醒・強制退社ブチギレ〆（真っ赤な残業爆発オーラ＋24:00時計＋強制退社!!）
            const cx = 122 + prog * 22, cy = -108;
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(cx, cy, 52 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, cy, 30 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🔥強制退社!!', cx, cy - 38);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 15px monospace';
            ctx.fillText('24:00 MAX', cx, cy + 8);
        } else if (fxId === 'tanaka_paidleave_slam') {
            // サービス残業拒否・有給申請スタンプ〆（真っ赤な特大「有給」印鑑！）
            const sx = 122 + prog * 18, sy = -92;
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 6.5;
            ctx.fillStyle = 'rgba(254, 226, 226, 0.85)';
            ctx.beginPath(); ctx.arc(sx, sy, 42 + prog * 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.font = '900 26px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('有給', sx, sy + 10);
        } else if (fxId === 'tanaka_paper_lift') {
            // 未保存エクセル・紙束すくい上げ（舞い上がる白紙＆緑Excelアイコン！）
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6;
            for (let k = 0; k < 5; k++) {
                ctx.fillRect(68 + k * 18, -32 - k * 24 - prog * 26, 18, 22);
                ctx.strokeRect(68 + k * 18, -32 - k * 24 - prog * 26, 18, 22);
            }
        } else if (fxId === 'tanaka_train_rush') {
            // 23:55終電・駆け込み乗車突撃
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -58 - k * 34); ctx.lineTo(198 + prog * 28, -58 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fde047';
            ctx.font = '900 14px "Noto Sans JP", monospace'; ctx.textAlign = 'left';
            ctx.fillText('🚃23:55 終電!!', 62 + prog * 24, -146);
        } else if (fxId === 'tanaka_key_flurry') {
            // 徹夜キーボード・高速タイプ連打（飛散するキートップ！）
            const keysTxt = ['ESC', 'CTRL', 'ALT', 'DEL'];
            for (let k = 0; k < 4; k++) {
                const kx = 64 + k * 28 + prog * 24, ky = -128 + (k % 2 === 0 ? -14 : 14);
                ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
                ctx.fillRect(kx, ky, 26, 20); ctx.strokeRect(kx, ky, 26, 20);
                ctx.fillStyle = '#0f172a'; ctx.font = '900 8px monospace'; ctx.textAlign = 'center';
                ctx.fillText(keysTxt[k], kx + 13, ky + 13);
            }
        } else if (fxId === 'tanaka_bag_smash') {
            // ビジネスバッグ・重役スマッシュ
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(82 + prog * 18, -108, 40 + prog * 20, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(96 + prog * 22, -108, 54 + prog * 20, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
        } else {
            // 名刺カッター・二連スラッシュ
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
            for (let k = 0; k < 4; k++) {
                const cx = 62 + k * 28 + prog * 24, cy = -132 + (k % 2) * 20;
                ctx.fillRect(cx, cy, 20, 12); ctx.strokeRect(cx, cy, 20, 12);
            }
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(42, -122); ctx.lineTo(182 + prog * 24, -122); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'cinemanoir_film_whip' || fxId === 'cinemanoir_reel_sweep' || fxId === 'cinemanoir_rewind_lift' || fxId === 'cinemanoir_spotlight_rush' || fxId === 'cinemanoir_clapper_slam' || fxId === 'cinemanoir_theend_finish') {
        if (fxId === 'cinemanoir_theend_finish') {
            // 完(THE END)・モノクロ終幕フィルム封印〆（クラシック映画のTHE ENDフレーム！）
            const bx = 54 + prog * 22, by = -168;
            ctx.fillStyle = 'rgba(9, 9, 11, 0.90)';
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4.5;
            ctx.fillRect(bx, by, 152, 112); ctx.strokeRect(bx, by, 152, 112);
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.0;
            ctx.strokeRect(bx + 8, by + 8, 136, 96);
            ctx.fillStyle = '#f8fafc';
            ctx.font = '900 22px serif'; ctx.textAlign = 'center';
            ctx.fillText('THE END', bx + 76, by + 62);
            ctx.font = '700 11px monospace';
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('— FIN —', bx + 76, by + 86);
        } else if (fxId === 'cinemanoir_clapper_slam') {
            // NGテイク!!・巨大カチンコ断罪〆（白黒ストライプのカチンコ挟み撃ち！）
            const cx = 114 + prog * 20, cy = -102;
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.5;
            ctx.fillRect(cx - 42, cy - 28, 84, 58); ctx.strokeRect(cx - 42, cy - 28, 84, 58);
            ctx.fillStyle = '#f8fafc';
            for (let k = 0; k < 4; k++) {
                ctx.fillRect(cx - 38 + k * 20, cy - 26, 10, 12);
            }
            ctx.fillStyle = '#fde047';
            ctx.font = '900 15px monospace'; ctx.textAlign = 'center';
            ctx.fillText('CUT!!', cx, cy + 12);
        } else if (fxId === 'cinemanoir_rewind_lift') {
            // 2秒前逆再生・リワインドすくい上げ（<< REW 記号＋モノクロ巻き戻しアーク！）
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(76, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 15px monospace'; ctx.textAlign = 'left';
            ctx.fillText('◀◀ REW -2s', 66 + prog * 18, -148);
        } else if (fxId === 'cinemanoir_spotlight_rush') {
            // スポットライト・名場面クローズアップ突撃（白い映写機スポット光錐！）
            const gSp = ctx.createLinearGradient(24, -120, 214 + prog * 28, -120);
            gSp.addColorStop(0, 'rgba(255, 255, 255, 0.90)');
            gSp.addColorStop(1, 'rgba(241, 245, 249, 0.08)');
            ctx.fillStyle = gSp;
            ctx.beginPath();
            ctx.moveTo(24, -128); ctx.lineTo(214 + prog * 28, -184); ctx.lineTo(214 + prog * 28, -46); ctx.lineTo(24, -102);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(24, -116); ctx.lineTo(206 + prog * 28, -116); ctx.stroke();
        } else if (fxId === 'cinemanoir_reel_sweep') {
            // モノクロ銀幕・フィルムロール薙ぎ（パーフォレーション穴付きフィルム帯！）
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 14.0;
            ctx.beginPath(); ctx.arc(68, -112, 86, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4.5;
            ctx.setLineDash([7, 7]);
            ctx.beginPath(); ctx.arc(68, -112, 86, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.setLineDash([]);
        } else {
            // フィルムテープ・高速残像ムチ
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 6.0;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(36, -132); ctx.quadraticCurveTo(106, -156, 184 + prog * 24, -118);
            ctx.moveTo(36, -104); ctx.quadraticCurveTo(106, -84, 178 + prog * 22, -116);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'melo_glowstick_flurry' || fxId === 'melo_romance_swing' || fxId === 'melo_snake_lift' || fxId === 'melo_fanservice_rush' || fxId === 'melo_cross_glow' || fxId === 'melo_live_finish') {
        if (fxId === 'melo_live_finish') {
            // 満員御礼☆・爆レスLIVEスーパーフィナーレ〆（虹色サイリウム放射＋爆レス☆！）
            const cx = 122 + prog * 22, cy = -112;
            const cols = ['#ec4899', '#38bdf8', '#fde047', '#a855f7', '#4ade80'];
            for (let k = 0; k < 5; k++) {
                const a = -Math.PI * 0.8 + k * 0.4;
                ctx.strokeStyle = cols[k]; ctx.lineWidth = 7.5;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(a) * (66 + prog * 34), cy + Math.sin(a) * (66 + prog * 34));
                ctx.stroke();
            }
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 6.0;
            ctx.beginPath(); ctx.arc(cx, cy, 46 + prog * 30, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('★爆レスLIVE!!★', cx, cy - 52);
        } else if (fxId === 'melo_cross_glow') {
            // 神コール!!・極太サイリウムX字斬り〆（ピンク＆シアンの極太クロス！）
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.moveTo(42, -176); ctx.lineTo(192 + prog * 24, -32); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.moveTo(192 + prog * 24, -176); ctx.lineTo(42, -32); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(118 + prog * 18, -104, 34 + prog * 24, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'melo_snake_lift') {
            // サンダースネイク・極太ペンライト上げ
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(76, -72, 94, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('★', 112 + prog * 18, -138 - prog * 22);
        } else if (fxId === 'melo_fanservice_rush') {
            // ファンサ全開・爆レスステージ突進
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -64 - k * 34); ctx.lineTo(196 + prog * 28, -64 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('♡推しコール!!☆', 62 + prog * 24, -148);
        } else if (fxId === 'melo_romance_swing') {
            // オタ芸・ロマンス横薙ぎサイリウム
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(68, -112, 82, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(80, -112, 94, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 超高速推しコール・サイリウム連打
            const gc = ['#ec4899', '#38bdf8', '#fde047'];
            for (let k = -1; k <= 1; k++) {
                ctx.strokeStyle = gc[k + 1]; ctx.lineWidth = 6.0;
                ctx.beginPath(); ctx.moveTo(42, -124 + k * 18); ctx.lineTo(176 + prog * 24, -124 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('☆', 142 + prog * 22, -150);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'error98_popup_slash' || fxId === 'error98_dialog_bash' || fxId === 'error98_trash_lift' || fxId === 'error98_cascade_rush' || fxId === 'error98_fatal_slam' || fxId === 'error98_bsod_finish') {
        if (fxId === 'error98_bsod_finish') {
            // ブルースクリーン・強制シャットダウン〆（青画面ダイアログ＆致命的例外コード！）
            const bx = 56 + prog * 22, by = -168;
            ctx.fillStyle = 'rgba(29, 78, 216, 0.90)';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
            ctx.fillRect(bx, by, 146, 118);
            ctx.strokeRect(bx, by, 146, 118);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(bx + 10, by + 10, 62, 14);
            ctx.fillStyle = '#1d4ed8';
            ctx.font = '900 10px monospace'; ctx.textAlign = 'left';
            ctx.fillText('FATAL_98', bx + 14, by + 21);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 12px monospace';
            ctx.fillText('0x00000098', bx + 12, by + 50);
            ctx.fillText('SHUTDOWN!!', bx + 12, by + 72);
            ctx.fillStyle = '#fde047';
            ctx.fillText('[  OK  ]', bx + 42, by + 100);
        } else if (fxId === 'error98_fatal_slam') {
            // 重大な例外・真っ赤な致命的エラー〆
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -108, 96, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.arc(128, -54, 24 + prog * 14, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(116, -66); ctx.lineTo(140, -42);
            ctx.moveTo(140, -66); ctx.lineTo(116, -42);
            ctx.stroke();
        } else if (fxId === 'error98_trash_lift') {
            // 未保存データ削除・ごみ箱すくい上げ
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.6;
            for (let k = 0; k < 4; k++) {
                const fx = 72 + k * 20, fy = -40 - k * 24 - prog * 24;
                ctx.fillRect(fx, fy, 18, 22); ctx.strokeRect(fx, fy, 18, 22);
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 11px monospace'; ctx.textAlign = 'left';
            ctx.fillText('DEL *.XLS', 66 + prog * 18, -148);
        } else if (fxId === 'error98_cascade_rush') {
            // 無限エラー増殖・カスケードウィンドウ突撃
            for (let k = 0; k < 4; k++) {
                const wx = 44 + k * 24 + prog * 28, wy = -152 + k * 16;
                ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                ctx.fillRect(wx, wy, 68, 44); ctx.strokeRect(wx, wy, 68, 44);
                ctx.fillStyle = '#1d4ed8';
                ctx.fillRect(wx + 2, wy + 2, 64, 11);
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(wx + 55, wy + 3, 9, 9);
            }
        } else if (fxId === 'error98_dialog_bash') {
            // エラーウィンドウ・強制クラッシュ押し
            const wx = 78 + prog * 46, wy = -146;
            ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
            ctx.fillRect(wx, wy, 72, 62); ctx.strokeRect(wx, wy, 72, 62);
            ctx.fillStyle = '#1d4ed8'; ctx.fillRect(wx + 2, wy + 2, 68, 13);
            ctx.fillStyle = '#ef4444'; ctx.font = '900 13px monospace'; ctx.textAlign = 'center';
            ctx.fillText('[!] ERR', wx + 36, wy + 42);
        } else {
            // 連続警告音・高速[×]ボタン連打
            for (let k = 0; k < 3; k++) {
                const bx = 64 + k * 34 + prog * 22, by = -134 + (k % 2 === 0 ? -12 : 12);
                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
                ctx.fillRect(bx, by, 22, 22); ctx.strokeRect(bx, by, 22, 22);
                ctx.beginPath();
                ctx.moveTo(bx + 5, by + 5); ctx.lineTo(bx + 17, by + 17);
                ctx.moveTo(bx + 17, by + 5); ctx.lineTo(bx + 5, by + 17);
                ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'sachiko_leek_flurry' || fxId === 'sachiko_basket_bash' || fxId === 'sachiko_sticker_rush' || fxId === 'sachiko_bag_lift' || fxId === 'sachiko_cart_rush' || fxId === 'sachiko_basket_slam' || fxId === 'sachiko_halfprice_finish') {
        if (fxId === 'sachiko_halfprice_finish') {
            // 全品50%OFF!!・極大『半額』シール圧殺〆（赤黄の巨大半額シール炸裂！）
            const cx = 122 + prog * 22, cy = -108;
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(cx, cy, 48 + prog * 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.font = '900 26px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('半額', cx, cy + 4);
            ctx.font = '900 13px monospace';
            ctx.fillText('50% OFF!!', cx, cy + 24);
        } else if (fxId === 'sachiko_basket_slam') {
            // 特大買い物カゴ落とし〆
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -104, 96, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 28 + prog * 40, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'sachiko_bag_lift') {
            // エコバッグ・特売パックすくい上げ
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(76, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'sachiko_cart_rush') {
            // 開店ダッシュ・ショッピングカート突進
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -54 - k * 34); ctx.lineTo(198 + prog * 28, -54 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🛍️特売ダッシュ!!', 62 + prog * 24, -144);
        } else if (fxId === 'sachiko_sticker_rush') {
            // 半額シール・高速ぺたぺた連打
            for (let k = 0; k < 4; k++) {
                const sx = 64 + k * 28 + prog * 22, sy = -126 + (k % 2 === 0 ? -14 : 14);
                ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#dc2626'; ctx.font = '900 10px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('半額', sx, sy + 4);
            }
        } else if (fxId === 'sachiko_basket_bash') {
            // 山盛り買い物カゴ・ボディスマッシュ
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(82 + prog * 20, -108, 38 + prog * 20, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(96 + prog * 22, -108, 52 + prog * 20, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
        } else {
            // 特売長ネギ・二連チョップ
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(42, -142); ctx.lineTo(172 + prog * 24, -106);
            ctx.moveTo(42, -104); ctx.lineTo(172 + prog * 24, -140);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(48, -138); ctx.lineTo(168 + prog * 24, -108); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'father_demon_claw' || fxId === 'father_hell_lift' || fxId === 'father_hellfire_slam' || fxId === 'father_god_demon_finish') {
        if (fxId === 'father_god_demon_finish') {
            // 神魔同時裁き・天罰と魔爪の審判〆（黄金の聖十字光柱＋真紅の魔神X爪痕！）
            const cx = 132 + prog * 22, cy = -114;
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 9.0;
            ctx.beginPath();
            ctx.moveTo(cx, -240); ctx.lineTo(cx, -18);
            ctx.moveTo(cx - 58, cy - 28); ctx.lineTo(cx + 58, cy - 28);
            ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.0;
            ctx.beginPath();
            ctx.moveTo(cx - 68, cy - 64); ctx.lineTo(cx + 68, cy + 68);
            ctx.moveTo(cx + 68, cy - 64); ctx.lineTo(cx - 68, cy + 68);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(cx, cy, 48 + prog * 34, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'father_hellfire_slam') {
            // 魔王獄炎・紅蓮ギロチンなぎ払い〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(72, -112, 118, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(84, -112, 130, -Math.PI * 0.55, Math.PI * 0.28); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(146, -22, 32 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'father_hell_lift') {
            // 贖罪の黒炎・地獄すくい上げ
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(68, -64, 92, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(80, -72, 104, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else {
            // 魔神の黒爪・高速連撃
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(46, -152 + k * 20); ctx.lineTo(196 + prog * 26, -108 + k * 22); ctx.stroke();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(54, -148); ctx.lineTo(198 + prog * 26, -104); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'hellshred_riff_slash' || fxId === 'hellshred_guitar_swing' || fxId === 'hellshred_bass_lift' || fxId === 'hellshred_stage_dive' || fxId === 'hellshred_guitar_smash' || fxId === 'hellshred_encore_finish') {
        if (fxId === 'hellshred_encore_finish') {
            // デスボイス・地獄のアンコール爆音〆（真紅＆黄金の爆音ソニック波＋雷撃＋ENCORE!!）
            for (let k = 0; k < 3; k++) {
                ctx.strokeStyle = (k % 2 === 0) ? '#ef4444' : '#facc15';
                ctx.lineWidth = 8.5 - k * 2;
                ctx.beginPath();
                ctx.arc(108 + prog * 26, -112, 34 + k * 24 + prog * 34, -Math.PI * 0.72, Math.PI * 0.72);
                ctx.stroke();
            }
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(46, -162); ctx.lineTo(106, -124); ctx.lineTo(86, -104); ctx.lineTo(176 + prog * 26, -78);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 18px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('ENCORE!!', 128 + prog * 22, -164);
        } else if (fxId === 'hellshred_guitar_smash') {
            // ギター粉砕・アンプ大爆発叩き割り〆
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(62, -108, 102, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(128, -22, 28 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.0;
            for (let k = 0; k < 4; k++) {
                const ang = -Math.PI * 0.85 + k * 0.52;
                ctx.beginPath();
                ctx.moveTo(128, -24);
                ctx.lineTo(128 + Math.cos(ang) * (46 + prog * 42), -24 + Math.sin(ang) * (46 + prog * 42));
                ctx.stroke();
            }
        } else if (fxId === 'hellshred_bass_lift') {
            // 低音ベース・アースクエイク煽り
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(76, -72, 96, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('♪', 102 + prog * 18, -118 - prog * 28);
        } else if (fxId === 'hellshred_stage_dive') {
            // ヘッドバンギング・爆音ステージダイブ
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -68 - k * 34); ctx.lineTo(196 + prog * 28, -68 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Black Ops One", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('MAX VOL!!', 68 + prog * 22, -148);
        } else if (fxId === 'hellshred_guitar_swing') {
            // エレキギター・横薙ぎクラッシュ
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(68, -112, 84, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(80, -112, 96, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            // 高速リフ連打（稲妻音符＆スピード線）
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(42, -124 + k * 18);
                ctx.lineTo(106, -124 + k * 24 + (k % 2 === 0 ? 10 : -10));
                ctx.lineTo(176 + prog * 24, -124 + k * 14);
                ctx.stroke();
            }
            ctx.fillStyle = '#ef4444';
            ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('♫', 132 + prog * 22, -148);
        }
        ctx.restore();
        return;
    }
    if (fxId === 'kurogane_cqc_slash' || fxId === 'kurogane_rifle_bash' || fxId === 'kurogane_grenade_lift' || fxId === 'kurogane_bayonet_rush' || fxId === 'kurogane_bazooka_blast' || fxId === 'kurogane_artillery_finish') {
        if (fxId === 'kurogane_artillery_finish') {
            // 全火力一点集中・戦車砲大斉射〆（照準レティクル＋特大砲撃爆炎！）
            const cx = 132 + prog * 20, cy = -104;
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(cx, cy, 52 + prog * 28, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 68, cy); ctx.lineTo(cx + 68, cy);
            ctx.moveTo(cx, cy - 68); ctx.lineTo(cx, cy + 68);
            ctx.stroke();
            ctx.fillStyle = 'rgba(249, 115, 22, 0.78)';
            ctx.beginPath(); ctx.arc(cx, cy, 30 + prog * 34, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 6.0;
            ctx.beginPath(); ctx.arc(cx, cy, 22 + prog * 26, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'kurogane_bazooka_blast') {
            // 制圧射撃・バズーカ直撃砲撃〆
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.moveTo(32, -124); ctx.lineTo(192 + prog * 24, -124); ctx.stroke();
            ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
            ctx.beginPath(); ctx.arc(154 + prog * 24, -124, 28 + prog * 30, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(154 + prog * 24, -124, 42 + prog * 34, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'kurogane_grenade_lift') {
            // 閃光手榴弾・足元起爆リフト
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(74, -52, 74, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(254, 240, 138, 0.82)';
            ctx.beginPath(); ctx.arc(98, -32, 22 + prog * 26, Math.PI, Math.PI * 2); ctx.fill();
        } else if (fxId === 'kurogane_bayonet_rush') {
            // 戦場突貫・銃剣バヨネット突撃
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.moveTo(22, -118); ctx.lineTo(206 + prog * 28, -118); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(42, -132); ctx.lineTo(198 + prog * 28, -118); ctx.lineTo(42, -104); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 14px "Black Ops One", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('FIRE!!', 72 + prog * 22, -144);
        } else if (fxId === 'kurogane_rifle_bash') {
            // ライフル銃床・制圧ボディバッシュ
            ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(82 + prog * 18, -112, 38 + prog * 20, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(96 + prog * 22, -112, 52 + prog * 22, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
        } else {
            // CQC近接戦・高速コンバット連撃
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(42, -148 + k * 18);
                ctx.lineTo(166 + prog * 24, -108 + k * 18);
                ctx.stroke();
            }
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(52, -144); ctx.lineTo(172 + prog * 24, -104); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'karin_tray_flurry' || fxId === 'karin_okamoji_swing' || fxId === 'karin_wheelie_lift' || fxId === 'karin_bike_dash' || fxId === 'karin_drift_slam' || fxId === 'karin_delivery_finish') {
        if (fxId === 'karin_delivery_finish') {
            // 特盛出前完了!!・ママチャリ爆走フィニッシュ〆（炎の車輪リング＋へいお待ち!!）
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(116 + prog * 26, -86, 54 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + prog * 4;
                ctx.beginPath();
                ctx.moveTo(116 + prog * 26, -86);
                ctx.lineTo(116 + prog * 26 + Math.cos(a) * 52, -86 + Math.sin(a) * 52);
                ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 17px "Noto Sans JP", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('へいお待ち!!', 124 + prog * 24, -152);
        } else if (fxId === 'karin_drift_slam') {
            // 急ブレーキ・おかもちドリフト叩きつけ〆
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -102, 94, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 28 + prog * 40, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'karin_wheelie_lift') {
            // ママチャリ前輪・ウィリー跳ね上げ
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(76, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'karin_bike_dash') {
            // 配達料タダ!!・ママチャリ全開突進
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -52 - k * 34); ctx.lineTo(198 + prog * 28, -52 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🍜3分厳守!!', 68 + prog * 24, -142);
        } else if (fxId === 'karin_okamoji_swing') {
            // 熱々ラーメン・おかもち横払い
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(68, -108, 80, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(82 + k * 20 + prog * 22, -124 + (k % 3) * 18, 6, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            // 3分厳守の高速連打
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 5.2;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -122 + k * 16); ctx.lineTo(172 + prog * 24, -122 + k * 20); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.arc(136 + prog * 22, -122, 18, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'bitbraver_pixel_slash' || fxId === 'bitbraver_shield_bash' || fxId === 'bitbraver_pixel_lift' || fxId === 'bitbraver_dash_thrust' || fxId === 'bitbraver_8bit_bolt' || fxId === 'bitbraver_hero_finish') {
        if (fxId === 'bitbraver_hero_finish') {
            // 伝説のカセット・8bit勇者ブレード〆（特大ドット剣光＆9999ダメージ風ピクセル爆発！）
            ctx.fillStyle = '#38bdf8';
            for (let k = 0; k < 8; k++) {
                ctx.fillRect(42 + k * 20, -168 + k * 16, 22, 18);
            }
            ctx.fillStyle = '#fde047';
            for (let k = 0; k < 6; k++) {
                ctx.fillRect(68 + k * 22 + prog * 18, -118 - (k % 2) * 24, 16, 16);
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px monospace'; ctx.textAlign = 'center';
            ctx.fillText('CRITICAL!!', 132 + prog * 20, -158);
        } else if (fxId === 'bitbraver_8bit_bolt') {
            // 8bitギガデイン・階段状ピクセル落雷！
            ctx.fillStyle = '#fde047';
            const segs = [[108, -240], [92, -196], [124, -152], [96, -108], [130, -64], [108, -24]];
            for (let k = 0; k < segs.length; k++) {
                ctx.fillRect(segs[k][0], segs[k][1], 20, 44);
            }
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(78 - prog * 18, -28, 86 + prog * 36, 14);
        } else if (fxId === 'bitbraver_pixel_lift') {
            // 下段ピクセル斬り上げ（階段ドットアーク）
            for (let k = 0; k < 7; k++) {
                ctx.fillStyle = (k % 2 === 0) ? '#38bdf8' : '#fef08a';
                ctx.fillRect(58 + k * 14, -22 - k * 22 - prog * 18, 16, 16);
            }
        } else if (fxId === 'bitbraver_dash_thrust') {
            // レベルアップ・ドットダッシュ突撃
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(28, -122, 164 + prog * 28, 14);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(46, -116, 152 + prog * 28, 6);
            ctx.fillStyle = '#4ade80';
            ctx.font = '900 13px monospace'; ctx.textAlign = 'left';
            ctx.fillText('LV UP!!', 68 + prog * 22, -138);
        } else if (fxId === 'bitbraver_shield_bash') {
            // ピクセルシールド・バッシュ
            ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
            ctx.fillRect(68 + prog * 44, -148, 34, 66);
            ctx.strokeRect(68 + prog * 44, -148, 34, 66);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(78 + prog * 44, -124, 14, 14);
        } else {
            // はやぶさドット斬り（8bitブロック連斬）
            for (let k = 0; k < 6; k++) {
                ctx.fillStyle = (k % 2 === 0) ? '#38bdf8' : '#ffffff';
                ctx.fillRect(46 + k * 22 + prog * 18, -144 + (k % 3) * 18, 18, 12);
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'mofumofu_fluff_rush' || fxId === 'mofumofu_hip_bump' || fxId === 'mofumofu_fluff_lift' || fxId === 'mofumofu_rage_rush' || fxId === 'mofumofu_zipper_slash' || fxId === 'mofumofu_zipper_finish') {
        if (fxId === 'mofumofu_zipper_finish') {
            // チャック全開・謎の中身解放クラッシュ〆（ピンク綿＋闇紫オーラ＋金チャック歯！）
            ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(118 + prog * 22, -104, 58 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(118 + prog * 22, -104, 34 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fde047';
            for (let k = 0; k < 6; k++) {
                ctx.fillRect(108 + prog * 22 + (k % 2 === 0 ? -14 : 4), -168 + k * 20, 12, 8);
            }
        } else if (fxId === 'mofumofu_zipper_slash') {
            // 暗黒チャック斬撃〆（紫紅の鋭い斬撃＋チャック歯）
            ctx.strokeStyle = '#581c87'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.moveTo(36, -172); ctx.lineTo(192 + prog * 26, -34); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(42, -166); ctx.lineTo(198 + prog * 26, -28); ctx.stroke();
            ctx.fillStyle = '#fde047';
            for (let k = 0; k < 5; k++) {
                ctx.fillRect(58 + k * 26, -150 + k * 24, 10, 7);
            }
        } else if (fxId === 'mofumofu_fluff_lift') {
            // 綿ぼこり跳ね上げ（もこもこピンク＆白の綿雲アーク！）
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -64, 78, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(255, 241, 242, 0.90)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 18, -32 - k * 24 - prog * 22, 11, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'mofumofu_rage_rush') {
            // 撮影禁止ッ!! 激怒もふもふ突進
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -68 - k * 32); ctx.lineTo(194 + prog * 28, -68 - k * 32); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 14px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('💢撮影禁止!!', 72 + prog * 22, -148);
        } else if (fxId === 'mofumofu_hip_bump') {
            // ご当地ヒップアタック（ハート＆ピンク衝撃リング）
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(88 + prog * 20, -96, 36 + prog * 22, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
            ctx.fillStyle = 'rgba(253, 242, 248, 0.85)';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(102 + prog * 24, -124 + k * 20, 9, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            // 高速肉球ラッシュ
            ctx.fillStyle = 'rgba(244, 114, 182, 0.86)';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 26 + prog * 22, -124 + (k % 2 === 0 ? -14 : 14), 11, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(42, -118); ctx.lineTo(172 + prog * 22, -118); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'kouramaru_knuckle_combo' || fxId === 'kouramaru_shell_bash' || fxId === 'kouramaru_spin_lift' || fxId === 'kouramaru_shell_roll' || fxId === 'kouramaru_shell_press' || fxId === 'kouramaru_tornado_finish') {
        if (fxId === 'kouramaru_tornado_finish') {
            // 鉄壁無双・超回転トルネード甲羅〆（翠金の超回転竜巻リング！）
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 9.5;
            for (let k = 0; k < 4; k++) {
                ctx.beginPath();
                ctx.ellipse(98 + prog * 26, -34 - k * 34, 42 + k * 14 + prog * 18, 16, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(102 + prog * 26, -98, 52 + prog * 30, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'kouramaru_shell_press') {
            // ダイビング甲羅プレス〆（亀甲衝撃波）
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(118, -22, 32 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(118, -22, 18 + prog * 28, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'kouramaru_spin_lift') {
            // 低空甲羅スピン跳ね上げ
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(74, -72, 94, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'kouramaru_shell_roll') {
            // 高速甲羅ローリング・弾丸突貫
            ctx.strokeStyle = '#34d399'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64 + prog * 54, -74, 44, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(12, -46 - k * 28); ctx.lineTo(186 + prog * 28, -46 - k * 28); ctx.stroke();
            }
        } else if (fxId === 'kouramaru_shell_bash') {
            // 亀甲甲羅・ショルダースマッシュ
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(82 + prog * 20, -106, 40 + prog * 20, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(96 + prog * 22, -106, 52 + prog * 20, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
        } else {
            // 亀甲拳・高速パンチ連打
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 6.0;
            ctx.beginPath();
            ctx.moveTo(36, -126); ctx.lineTo(164 + prog * 24, -126);
            ctx.moveTo(30, -104); ctx.lineTo(154 + prog * 22, -104);
            ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(138 + prog * 22, -114, 18, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'vending_can_flurry' || fxId === 'vending_thermal_shot' || fxId === 'vending_ice_lift' || fxId === 'vending_body_rush' || fxId === 'vending_press_slam' || fxId === 'vending_777_eruption') {
        if (fxId === 'vending_777_eruption') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -92, 54 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -92, 34 + prog * 26, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 24px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('777!!', 118 + prog * 24, -84);
        } else if (fxId === 'vending_press_slam') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(108, -22, 30 + prog * 44, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(108, -22, 18 + prog * 28, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'vending_ice_lift') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(74 + k * 18, -32 - k * 24 - prog * 26, 6.5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'vending_body_rush') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -42 - k * 36); ctx.lineTo(192 + prog * 28, -42 - k * 36); ctx.stroke();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(146 + prog * 24, -78, 20, 50, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'vending_thermal_shot') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.moveTo(42, -98); ctx.lineTo(194 + prog * 26, -98); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.moveTo(42, -66); ctx.lineTo(194 + prog * 26, -66); ctx.stroke();
        } else {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(46, -78 + k * 16); ctx.lineTo(174 + prog * 26, -78 + k * 18); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'locker404_door_snap' || fxId === 'locker404_door_swing' || fxId === 'locker404_slit_claw' || fxId === 'locker404_lost_lift' || fxId === 'locker404_glitch_rush' || fxId === 'locker404_door_guillotine' || fxId === 'locker404_void_seal') {
        if (fxId === 'locker404_void_seal') {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.0;
            ctx.fillRect(76 + prog * 24, -168, 92, 134);
            ctx.strokeRect(76 + prog * 24, -168, 92, 134);
            ctx.fillStyle = '#f87171';
            ctx.font = '900 24px monospace'; ctx.textAlign = 'center';
            ctx.fillText('404', 122 + prog * 24, -110);
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 12px monospace';
            ctx.fillText('SEALED!!', 122 + prog * 24, -84);
        } else if (fxId === 'locker404_door_guillotine') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(62, -106, 98, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 26 + prog * 38, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'locker404_lost_lift') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(72, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'locker404_glitch_rush') {
            for (let k = 0; k < 4; k++) {
                ctx.fillStyle = (k % 2 === 0) ? 'rgba(239, 68, 68, 0.72)' : 'rgba(56, 189, 248, 0.72)';
                ctx.fillRect(36 + k * 34 + prog * 28, -148 + k * 28, 62, 12);
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 14px monospace'; ctx.textAlign = 'left';
            ctx.fillText('ERR_404', 78 + prog * 24, -104);
        } else if (fxId === 'locker404_slit_claw') {
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4.8;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(38, -138 + k * 18);
                ctx.quadraticCurveTo(106, -128 + k * 14, 174 + prog * 24, -92 + k * 18);
                ctx.stroke();
            }
        } else if (fxId === 'locker404_door_swing') {
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -108, 84, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(76, -108, 96, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.0;
            ctx.strokeRect(58 + prog * 48, -148, 38, 86);
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(34, -106); ctx.lineTo(164 + prog * 24, -106); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'dragon_claw_combo' || fxId === 'dragon_crunch_relay' || fxId === 'dragon_tail_lift' || fxId === 'dragon_wing_rush' || fxId === 'dragon_meteor_slam' || fxId === 'dragon_mega_breath') {
        if (fxId === 'dragon_mega_breath') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(134 + prog * 24, -108, 56 + prog * 38, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(134 + prog * 24, -108, 34 + prog * 24, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'dragon_meteor_slam') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(124, -22, 34 + prog * 46, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(124, -22, 20 + prog * 30, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'dragon_tail_lift') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(72, -62, 92, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(84, -70, 104, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'dragon_wing_rush') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(22, -74 - k * 34); ctx.lineTo(212 + prog * 28, -74 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.ellipse(158 + prog * 24, -108, 22, 54, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'dragon_crunch_relay') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 7.5;
            ctx.beginPath();
            ctx.moveTo(64, -158); ctx.lineTo(154 + prog * 20, -112); ctx.lineTo(64, -66);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(126 + prog * 18, -112, 26 + prog * 16, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(46, -152 + k * 18); ctx.lineTo(188 + prog * 26, -112 + k * 20); ctx.stroke();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.moveTo(54, -148); ctx.lineTo(192 + prog * 26, -108); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'doppel_card_flurry' || fxId === 'doppel_mime_wall' || fxId === 'doppel_shadow_lift' || fxId === 'doppel_mirror_rush' || fxId === 'doppel_wall_shatter' || fxId === 'doppel_twin_finish') {
        if (fxId === 'doppel_twin_finish') {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 9.0;
            ctx.beginPath();
            ctx.moveTo(34, -178); ctx.lineTo(198 + prog * 24, -26);
            ctx.moveTo(198 + prog * 24, -178); ctx.lineTo(34, -26);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(118 + prog * 18, -104, 48 + prog * 30, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'doppel_wall_shatter') {
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(124 + prog * 22, -106, 42 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(233, 213, 255, 0.88)';
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + prog;
                const rr = 34 + prog * 54;
                ctx.fillRect(118 + Math.cos(a) * rr, -106 + Math.sin(a) * rr, 14, 9);
            }
        } else if (fxId === 'doppel_shadow_lift') {
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(74, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'doppel_mirror_rush') {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.moveTo(16, -138); ctx.lineTo(198 + prog * 28, -94); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.moveTo(16, -84); ctx.lineTo(194 + prog * 28, -134); ctx.stroke();
        } else if (fxId === 'doppel_mime_wall') {
            ctx.fillStyle = 'rgba(192, 132, 252, 0.32)';
            ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 4.0;
            ctx.fillRect(92 + prog * 54, -172, 18, 138);
            ctx.strokeRect(92 + prog * 54, -172, 18, 138);
        } else {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(46, -118 + k * 18); ctx.lineTo(176 + prog * 24, -118 + k * 22); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'gigapump_flex_wave' || fxId === 'gigapump_lariat' || fxId === 'gigapump_dumbbell_lift' || fxId === 'gigapump_shoulder_rush' || fxId === 'gigapump_double_slam' || fxId === 'gigapump_eruption_finish') {
        if (fxId === 'gigapump_eruption_finish') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 10.5;
            ctx.beginPath(); ctx.arc(116 + prog * 20, -108, 62 + prog * 40, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(116 + prog * 20, -108, 36 + prog * 26, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            for (let k = 0; k < 6; k++) {
                const ang = -Math.PI * 0.85 + k * 0.32;
                ctx.beginPath(); ctx.arc(108 + Math.cos(ang) * (66 + prog * 44), -82 + Math.sin(ang) * (66 + prog * 44), 8, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'gigapump_double_slam') {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(64, -108, 102, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(128, -22, 30 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'gigapump_dumbbell_lift') {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(64, -68, 84, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(76, -74, 96, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'gigapump_shoulder_rush') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 8.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -76 - k * 34); ctx.lineTo(196 + prog * 28, -76 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.ellipse(148 + prog * 24, -110, 22, 52, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'gigapump_lariat') {
            ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.moveTo(20, -134); ctx.lineTo(192 + prog * 28, -134); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(32, -150); ctx.lineTo(186 + prog * 26, -134); ctx.lineTo(32, -118); ctx.stroke();
        } else {
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(82 + prog * 20, -132, 34 + prog * 22, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(98 + prog * 24, -132, 48 + prog * 24, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'chronos_needle_rush' || fxId === 'chronos_pendulum_sweep' || fxId === 'chronos_gear_lift' || fxId === 'chronos_time_rush' || fxId === 'chronos_guillotine_drop' || fxId === 'chronos_clock_finish') {
        if (fxId === 'chronos_clock_finish') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(122 + prog * 20, -108, 60 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(122 + prog * 20, -108); ctx.lineTo(122 + prog * 20, -166 - prog * 18);
            ctx.moveTo(122 + prog * 20, -108); ctx.lineTo(176 + prog * 30, -108);
            ctx.stroke();
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath(); ctx.arc(122 + prog * 20, -108, 42 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
        } else if (fxId === 'chronos_guillotine_drop') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(58, -108, 108, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(130, -22, 26 + prog * 38, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'chronos_gear_lift') {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 7.5;
            ctx.setLineDash([7, 5]);
            ctx.beginPath(); ctx.arc(68, -68, 78, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(78, -74, 90, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'chronos_time_rush') {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -74 - k * 30); ctx.lineTo(198 + prog * 28, -74 - k * 30); ctx.stroke();
            }
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(146 + prog * 24, -104, 32, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'chronos_pendulum_sweep') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(54, -98, 102, -Math.PI * 0.45, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(66, -98, 114, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.2;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(32, -114 + k * 14); ctx.lineTo(186 + prog * 26, -114 + k * 18); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'slotjack_medal_burst' || fxId === 'slotjack_coin_spread' || fxId === 'slotjack_coin_geyser' || fxId === 'slotjack_lever_rush' || fxId === 'slotjack_lever_slam' || fxId === 'slotjack_jackpot_finish') {
        if (fxId === 'slotjack_jackpot_finish') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -102, 56 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -102, 34 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 28px "Black Ops One", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('777!!', 118 + prog * 24, -92);
        } else if (fxId === 'slotjack_lever_slam') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -108, 96, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(126, -22, 26 + prog * 38, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'slotjack_coin_geyser') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 18, -32 - k * 24 - prog * 28, 7, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'slotjack_lever_rush') {
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -64 - k * 32); ctx.lineTo(192 + prog * 28, -64 - k * 32); ctx.stroke();
            }
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(148 + prog * 24, -96, 18, 46, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'slotjack_coin_spread') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(74, -112, 74, -Math.PI * 0.45, Math.PI * 0.38); ctx.stroke();
            ctx.fillStyle = '#fde047';
            for (let k = 0; k < 6; k++) {
                const ang = -0.65 + k * 0.26;
                const rr = 58 + prog * 54;
                ctx.beginPath(); ctx.arc(64 + Math.cos(ang) * rr, -112 + Math.sin(ang) * rr, 6.5, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.5;
            for (let k = 0; k < 6; k++) {
                const cx = 64 + k * 22 + prog * 26;
                const cy = -118 + (k % 3 - 1) * 18;
                ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'pulserobo_spark_flurry' || fxId === 'pulserobo_rail_pulse' || fxId === 'pulserobo_mag_lift' || fxId === 'pulserobo_booster_rush' || fxId === 'pulserobo_mag_upper' || fxId === 'pulserobo_defib_finish') {
        if (fxId === 'pulserobo_defib_finish') {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(124 + prog * 24, -92, 56 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 6.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(42, -92 + k * 24);
                ctx.lineTo(106, -92 + k * 34 + Math.sin(prog * 18 + k) * 16);
                ctx.lineTo(208 + prog * 24, -92 + k * 20);
                ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 22px monospace'; ctx.textAlign = 'center';
            ctx.fillText('⚡360J⚡', 124 + prog * 24, -84);
        } else if (fxId === 'pulserobo_mag_upper') {
            ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.moveTo(48, -32); ctx.quadraticCurveTo(108, -104, 86 + prog * 18, -206); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(82 + prog * 14, -148, 38 + prog * 22, -Math.PI * 0.8, Math.PI * 0.15); ctx.stroke();
        } else if (fxId === 'pulserobo_mag_lift') {
            ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -64, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(74, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'pulserobo_booster_rush') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -54 - k * 28); ctx.lineTo(196 + prog * 28, -54 - k * 28); ctx.stroke();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(150 + prog * 24, -82, 18, 44, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'pulserobo_rail_pulse') {
            ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.moveTo(42, -88); ctx.lineTo(208 + prog * 26, -88); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.ellipse(84 + k * 42 + prog * 18, -88, 12, 34 - k * 4, 0, 0, Math.PI * 2); ctx.stroke();
            }
        } else {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(52, -84 + k * 16);
                ctx.lineTo(108, -84 + k * 24 + (k % 2 === 0 ? 10 : -10));
                ctx.lineTo(166 + prog * 22, -84 + k * 14);
                ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'phantom_ghost_flurry' || fxId === 'phantom_illusion_wave' || fxId === 'phantom_rift_lift' || fxId === 'phantom_warp_slash' || fxId === 'phantom_vacuum_blade' || fxId === 'phantom_dim_finish') {
        if (fxId === 'phantom_dim_finish') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -108, 58 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 7.0;
            ctx.beginPath();
            ctx.moveTo(36, -184); ctx.lineTo(204 + prog * 24, -28);
            ctx.moveTo(204 + prog * 24, -184); ctx.lineTo(36, -28);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -108, 30 + prog * 22, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'phantom_vacuum_blade') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(64, -112, 102, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(76, -112, 114, -Math.PI * 0.55, Math.PI * 0.25); ctx.stroke();
        } else if (fxId === 'phantom_rift_lift') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(64, -66, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(74, -74, 94, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'phantom_warp_slash') {
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.moveTo(12, -138); ctx.lineTo(206 + prog * 28, -96); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(12, -86); ctx.lineTo(198 + prog * 28, -136); ctx.stroke();
        } else if (fxId === 'phantom_illusion_wave') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 34 + prog * 20, -108, 28 + k * 10, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(118 + prog * 22, -108, 46, -Math.PI * 0.38, Math.PI * 0.38); ctx.stroke();
        } else {
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.arc(64 + k * 32 + prog * 22, -108, 24 + k * 6, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'bacteria_stinger_rush' || fxId === 'bacteria_drill_wrap' || fxId === 'bacteria_slime_lift' || fxId === 'bacteria_colony_rush' || fxId === 'bacteria_spore_burst' || fxId === 'bacteria_drain_finish') {
        if (fxId === 'bacteria_drain_finish') {
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(116 + prog * 24, -84, 54 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 5.5;
            for (let k = 0; k < 4; k++) {
                ctx.beginPath();
                ctx.moveTo(24, -46 - k * 24);
                ctx.quadraticCurveTo(108, -76 - k * 24, 198 + prog * 24, -82);
                ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(156 - prog * 72 + k * 14, -84 + Math.sin(k * 2) * 26, 6.5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'bacteria_spore_burst') {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(118 + prog * 22, -84, 42 + prog * 38, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(163, 230, 53, 0.85)';
            for (let k = 0; k < 6; k++) {
                const ang = (k / 6) * Math.PI * 2 + prog * 2;
                ctx.beginPath(); ctx.arc(118 + Math.cos(ang) * (46 + prog * 42), -84 + Math.sin(ang) * (46 + prog * 42), 8, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'bacteria_slime_lift') {
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(68, -56, 78, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(78, -64, 88, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'bacteria_colony_rush') {
            ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -48 - k * 30); ctx.lineTo(192 + prog * 28, -48 - k * 30); ctx.stroke();
            }
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.ellipse(146 + prog * 24, -78, 20, 44, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'bacteria_drill_wrap') {
            ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.moveTo(28, -78); ctx.bezierCurveTo(88, -118, 134, -38, 194 + prog * 24, -78); ctx.stroke();
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(28, -78); ctx.bezierCurveTo(88, -38, 134, -118, 194 + prog * 24, -78); ctx.stroke();
        } else {
            ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 5.0;
            for (let k = -2; k <= 2; k++) {
                ctx.beginPath(); ctx.moveTo(32, -78 + k * 14); ctx.lineTo(164 + prog * 24, -78 + k * 18); ctx.stroke();
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'roentgen_plate_bash' || fxId === 'roentgen_scan_pulse' || fxId === 'roentgen_low_scan' || fxId === 'roentgen_flash_rush' || fxId === 'roentgen_focus_cannon' || fxId === 'roentgen_rad_burst') {
        if (fxId === 'roentgen_rad_burst') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(124 + prog * 24, -112, 54 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.arc(124 + prog * 24, -112, 30 + prog * 22, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 32px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('☢', 124 + prog * 24, -100);
        } else if (fxId === 'roentgen_focus_cannon') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 11.0;
            ctx.beginPath(); ctx.moveTo(46, -138); ctx.lineTo(232 + prog * 26, -138); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.moveTo(46, -138); ctx.lineTo(238 + prog * 26, -138); ctx.stroke();
        } else if (fxId === 'roentgen_low_scan') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -66, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(72, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'roentgen_flash_rush') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(22, -74 - k * 34); ctx.lineTo(192 + prog * 28, -74 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(148 + prog * 24, -108, 18, 48, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'roentgen_scan_pulse') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.arc(74 + k * 32 + prog * 20, -136, 26 + k * 10, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
            }
        } else {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 6.5;
            ctx.strokeRect(56 + prog * 48, -158, 34, 62);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(36, -128); ctx.lineTo(154 + prog * 22, -128); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'traffic_spear_flurry' || fxId === 'traffic_shield_bash' || fxId === 'traffic_pole_lift' || fxId === 'traffic_green_rush' || fxId === 'traffic_spear_slam' || fxId === 'traffic_red_bolt') {
        if (fxId === 'traffic_red_bolt') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.0;
            ctx.beginPath();
            ctx.moveTo(126, -260); ctx.lineTo(96, -162); ctx.lineTo(146, -98); ctx.lineTo(116, -12);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(118, -22, 34 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'traffic_spear_slam') {
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -108, 98, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(128, -22, 28 + prog * 36, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'traffic_pole_lift') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -66, 82, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(72, -72, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'traffic_green_rush') {
            ctx.strokeStyle = '#10b981'; ctx.lineWidth = 7.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -62 - k * 34); ctx.lineTo(196 + prog * 28, -62 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(148 + prog * 24, -102, 18, 48, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'traffic_shield_bash') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(74, -118, 76, -Math.PI * 0.45, Math.PI * 0.36); ctx.stroke();
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(86, -118, 88, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        } else {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -138 + k * 14); ctx.lineTo(176 + prog * 26, -138 + k * 18); ctx.stroke();
            }
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.moveTo(136 + prog * 22, -158); ctx.lineTo(182 + prog * 26, -138); ctx.lineTo(136 + prog * 22, -118); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'drskull_skull_shot' || fxId === 'drskull_club_sweep' || fxId === 'drskull_rib_flurry' || fxId === 'drskull_bone_lift' || fxId === 'drskull_head_rush' || fxId === 'drskull_club_slam' || fxId === 'drskull_rib_storm') {
        if (fxId === 'drskull_rib_storm') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(108 + prog * 24, -108, 56 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(38, -172); ctx.lineTo(192 + prog * 24, -36);
            ctx.moveTo(192 + prog * 24, -172); ctx.lineTo(38, -36);
            ctx.stroke();
        } else if (fxId === 'drskull_club_slam') {
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(62, -108, 96, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 26 + prog * 38, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'drskull_bone_lift') {
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(58, -64, 78, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(68, -70, 88, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'drskull_head_rush') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(22, -98 - k * 28); ctx.lineTo(186 + prog * 28, -98 - k * 28); ctx.stroke();
            }
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(146 + prog * 24, -124, 24, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'drskull_rib_flurry') {
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 5.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.arc(82 + k * 24 + prog * 20, -126 + k * 14, 24, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
            }
        } else if (fxId === 'drskull_skull_shot') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(42, -142); ctx.lineTo(176 + prog * 26, -142); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(146 + prog * 24, -142, 18 + prog * 12, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else {
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(68, -118, 84, -Math.PI * 0.45, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(78, -118, 94, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'totonoi_towel_spin' || fxId === 'totonoi_steam_wave' || fxId === 'totonoi_stone_lift' || fxId === 'totonoi_heat_rush' || fxId === 'totonoi_loyly_burst' || fxId === 'totonoi_cold_finish') {
        if (fxId === 'totonoi_cold_finish') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.moveTo(32, -126); ctx.lineTo(212 + prog * 28, -126); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(154 + prog * 24, -126, 42 + prog * 34, -Math.PI * 0.7, Math.PI * 0.7); ctx.stroke();
            ctx.fillStyle = '#bae6fd';
            for (let k = 0; k < 6; k++) {
                ctx.beginPath(); ctx.arc(82 + k * 24 + prog * 24, -158 + (k % 3) * 34, 8, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'totonoi_loyly_burst') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.arc(102 + prog * 22, -114, 46 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 24, -84 - k * 14 - prog * 26, 13, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'totonoi_stone_lift') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(58, -68, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(68 + k * 18, -36 - k * 24 - prog * 24, 7, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'totonoi_heat_rush') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.ellipse(72 + k * 34 + prog * 22, -124, 24 + k * 6, 46, 0, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(24, -124); ctx.lineTo(188 + prog * 26, -124); ctx.stroke();
        } else if (fxId === 'totonoi_steam_wave') {
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(74, -122, 74, -Math.PI * 0.45, Math.PI * 0.38); ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(92 + k * 22 + prog * 18, -142 + k * 14, 11, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.ellipse(104 + prog * 22, -132, 48, 22, 0.2, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(118 + prog * 22, -132, 26, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'stretcher_wheel_spin' || fxId === 'stretcher_rail_sweep' || fxId === 'stretcher_belt_flurry' || fxId === 'stretcher_jack_lift' || fxId === 'stretcher_siren_rush' || fxId === 'stretcher_guillotine_slam' || fxId === 'stretcher_wall_crash') {
        if (fxId === 'stretcher_wall_crash') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.moveTo(16, -72); ctx.lineTo(212 + prog * 28, -72); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.moveTo(16, -104); ctx.lineTo(206 + prog * 28, -104); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(166 + prog * 24, -88, 38 + prog * 30, -Math.PI * 0.65, Math.PI * 0.65); ctx.stroke();
        } else if (fxId === 'stretcher_guillotine_slam') {
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(62, -96, 94, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 26 + prog * 36, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'stretcher_jack_lift') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -56, 78, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(72, -64, 88, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'stretcher_siren_rush') {
            ctx.strokeStyle = (prog < 0.5) ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -44 - k * 28); ctx.lineTo(186 + prog * 28, -44 - k * 28); ctx.stroke();
            }
            ctx.fillStyle = (prog < 0.5) ? 'rgba(239, 68, 68, 0.75)' : 'rgba(56, 189, 248, 0.75)';
            ctx.beginPath(); ctx.arc(146 + prog * 24, -86, 16, 0, Math.PI * 2); ctx.fill();
        } else if (fxId === 'stretcher_belt_flurry') {
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 6.5;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -82 + k * 18); ctx.lineTo(176 + prog * 24, -82 + k * 22); ctx.stroke();
            }
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(154 + prog * 22, -82, 22, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        } else if (fxId === 'stretcher_wheel_spin') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(22, -18); ctx.lineTo(166 + prog * 24, -18); ctx.stroke();
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -22, 18, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(64, -86, 78, -Math.PI * 0.45, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(74, -86, 88, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'gensan_ladle_flurry' || fxId === 'gensan_chili_splash' || fxId === 'gensan_wok_toss' || fxId === 'gensan_ramen_rush' || fxId === 'gensan_wok_slam' || fxId === 'gensan_flambe_finish') {
        if (fxId === 'gensan_flambe_finish') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(64, -106, 106, -Math.PI * 0.58, Math.PI * 0.36); ctx.stroke();
            ctx.fillStyle = 'rgba(249, 115, 22, 0.78)';
            for (let k = 0; k < 6; k++) {
                ctx.beginPath(); ctx.arc(82 + k * 24 + prog * 26, -118 + Math.sin(k * 1.7) * 32, 14 + (k % 2) * 6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(76, -106, 120, -Math.PI * 0.48, Math.PI * 0.28); ctx.stroke();
        } else if (fxId === 'gensan_wok_slam') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(62, -108, 96, -Math.PI * 0.68, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 26 + prog * 36, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'gensan_wok_toss') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(58, -68, 78, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(74 + k * 18, -42 - k * 22 - prog * 24, 5.5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'gensan_ramen_rush') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -56 - k * 34); ctx.lineTo(176 + prog * 28, -56 - k * 34); ctx.stroke();
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(138 + prog * 24, -96, 26, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        } else if (fxId === 'gensan_chili_splash') {
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(74, -108, 66, -Math.PI * 0.48, Math.PI * 0.36); ctx.stroke();
            ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
            for (let k = 0; k < 6; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 20 + prog * 24, -124 + (k % 3) * 20, 6.5, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 5.2;
            ctx.beginPath();
            ctx.moveTo(40, -126); ctx.lineTo(154 + prog * 22, -126);
            ctx.moveTo(34, -108); ctx.lineTo(142 + prog * 20, -108);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(118 + prog * 18, -118, 20, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'baby_rattle_rush' || fxId === 'baby_cleaver_sweep' || fxId === 'baby_cleaver_lift' || fxId === 'baby_saw_charge' || fxId === 'baby_guillotine_drop' || fxId === 'baby_mixer_finish') {
        if (fxId === 'baby_mixer_finish') {
            ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(96 + prog * 24, -76, 48 + prog * 30, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(42, -138); ctx.lineTo(168 + prog * 24, -18);
            ctx.moveTo(168 + prog * 24, -138); ctx.lineTo(42, -18);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(106 + prog * 24, -76, 64 + prog * 22, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
        } else if (fxId === 'baby_guillotine_drop') {
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(54, -92, 92, -Math.PI * 0.68, Math.PI * 0.34); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(118, -18, 24 + prog * 34, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'baby_cleaver_lift') {
            ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(52, -48, 72, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(62, -54, 82, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'baby_saw_charge') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(22, -42 - k * 24); ctx.lineTo(166 + prog * 28, -42 - k * 24); ctx.stroke();
            }
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(134 + prog * 24, -66, 22 + prog * 14, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'baby_cleaver_sweep') {
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(58, -68, 78, -Math.PI * 0.42, Math.PI * 0.32); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(68, -68, 88, -Math.PI * 0.36, Math.PI * 0.26); ctx.stroke();
        } else {
            ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 5.0;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(34, -66 + k * 16); ctx.lineTo(142 + prog * 24, -66 + k * 20); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(128 + prog * 22, -66, 12, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'kraken_tentacle_whip' || fxId === 'kraken_ink_jet' || fxId === 'kraken_tentacle_lift' || fxId === 'kraken_can_roll' || fxId === 'kraken_can_press' || fxId === 'kraken_abyss_storm') {
        if (fxId === 'kraken_abyss_storm') {
            ctx.strokeStyle = '#db2777'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(96 + prog * 22, -82, 62 + prog * 30, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 4; k++) {
                ctx.beginPath();
                ctx.moveTo(22, -40 - k * 24);
                ctx.quadraticCurveTo(104, -68 - k * 24, 198 + prog * 26, -34 - k * 22);
                ctx.stroke();
            }
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            for (let m = 0; m < 5; m++) {
                ctx.beginPath(); ctx.arc(82 + m * 24 + prog * 20, -96 + (m % 2) * 32, 12, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'kraken_can_press') {
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(104, -22, 32 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(104, -22, 20 + prog * 28, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'kraken_tentacle_lift') {
            ctx.strokeStyle = '#db2777'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -52, 80, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(72, -58, 92, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'kraken_can_roll') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(54 + prog * 56, -42, 42, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(10, -24 - k * 22); ctx.lineTo(166 + prog * 28, -24 - k * 22); ctx.stroke();
            }
        } else if (fxId === 'kraken_ink_jet') {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            for (let k = 0; k < 6; k++) {
                ctx.beginPath(); ctx.arc(64 + k * 22 + prog * 24, -76 + (k % 3 - 1) * 20, 11 + (k % 2) * 4, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(32, -76); ctx.lineTo(182 + prog * 24, -76); ctx.stroke();
        } else {
            ctx.strokeStyle = '#db2777'; ctx.lineWidth = 6.0;
            ctx.beginPath();
            ctx.moveTo(32, -78); ctx.quadraticCurveTo(104, -104, 178 + prog * 24, -72);
            ctx.moveTo(32, -56); ctx.quadraticCurveTo(104, -36, 172 + prog * 22, -62);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'tyrant_whip2' || fxId === 'tyrant_whip_sweep' || fxId === 'tyrant_leg_scoop' || fxId === 'tyrant_fish_dash' || fxId === 'tyrant_guillotine_kick' || fxId === 'tyrant_all_limb_crash') {
        if (fxId === 'tyrant_all_limb_crash') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.moveTo(24, -196); ctx.lineTo(206 + prog * 24, -196); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.moveTo(24, -142); ctx.lineTo(194 + prog * 24, -142); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.moveTo(28, -96); ctx.lineTo(204 + prog * 24, -96); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(154 + prog * 22, -142, 42 + prog * 28, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'tyrant_guillotine_kick') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(72, -138, 128, -Math.PI * 0.65, Math.PI * 0.22); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(146, -30, 26 + prog * 34, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'tyrant_leg_scoop') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(68, -68, 92, Math.PI * 0.35, -Math.PI * 0.42, true); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(78, -76, 104, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'tyrant_fish_dash') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath();
                ctx.moveTo(14, -84 - k * 34);
                ctx.quadraticCurveTo(96, -108 - k * 34 + Math.sin(prog * 14 + k) * 20, 188 + prog * 26, -84 - k * 34);
                ctx.stroke();
            }
        } else if (fxId === 'tyrant_whip_sweep') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -142, 108, -Math.PI * 0.42, Math.PI * 0.34); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(74, -142, 120, -Math.PI * 0.36, Math.PI * 0.28); ctx.stroke();
        } else {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5.5;
            ctx.beginPath();
            ctx.moveTo(36, -172); ctx.lineTo(186 + prog * 24, -172);
            ctx.moveTo(32, -150); ctx.lineTo(172 + prog * 22, -150);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'gallo_peck_rush' || fxId === 'gallo_barbell_push' || fxId === 'gallo_deadlift_lift' || fxId === 'gallo_barbell_rush' || fxId === 'gallo_barbell_slam' || fxId === 'gallo_barbell_homerun') {
        if (fxId === 'gallo_barbell_homerun') {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 10.0;
            ctx.beginPath(); ctx.arc(58, -118, 110, -Math.PI * 0.55, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(70, -118, 124, -Math.PI * 0.48, Math.PI * 0.28); ctx.stroke();
            ctx.fillStyle = '#ef4444';
            for (let k = 0; k < 5; k++) {
                const a = -0.7 + k * 0.32;
                ctx.beginPath(); ctx.arc(64 + Math.cos(a) * (104 + prog * 34), -118 + Math.sin(a) * (104 + prog * 34), 6.5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'gallo_barbell_slam') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.arc(64, -112, 98, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.arc(124, -22, 28 + prog * 38, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'gallo_deadlift_lift') {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(58, -68, 78, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(68, -74, 88, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'gallo_barbell_rush') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(16, -54 - k * 38); ctx.lineTo(176 + prog * 28, -54 - k * 38); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(134 + prog * 22, -96, 18, 46, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'gallo_peck_rush') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.8;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath(); ctx.moveTo(42, -138 + k * 14); ctx.lineTo(148 + prog * 24, -138 + k * 18); ctx.stroke();
            }
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.moveTo(118 + prog * 20, -158); ctx.lineTo(156 + prog * 24, -138); ctx.lineTo(118 + prog * 20, -118); ctx.stroke();
        } else {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(92 + prog * 18, -112, 32 + prog * 20, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(108 + prog * 20, -112, 16 + prog * 14, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'incho_coin_spray' || fxId === 'incho_wad_slap' || fxId === 'incho_gold_lift' || fxId === 'incho_vip_tackle' || fxId === 'incho_cash_slam' || fxId === 'incho_gold_car_finish') {
        if (fxId === 'incho_gold_car_finish') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.moveTo(12, -88); ctx.lineTo(208 + prog * 28, -88); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.ellipse(158 + prog * 26, -88, 22 + prog * 12, 54, 0, -Math.PI * 0.65, Math.PI * 0.65); ctx.stroke();
            ctx.fillStyle = '#22c55e';
            for (let k = 0; k < 6; k++) {
                ctx.fillRect(68 + k * 24 + prog * 26, -156 + (k % 3) * 34, 18, 9);
            }
        } else if (fxId === 'incho_cash_slam') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(64, -112, 92, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.fillStyle = '#22c55e';
            for (let k = 0; k < 5; k++) {
                ctx.fillRect(72 + k * 20, -48 - (k % 2) * 24 - prog * 16, 16, 8);
            }
        } else if (fxId === 'incho_gold_lift') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(58, -68, 76, Math.PI * 0.35, -Math.PI * 0.44, true); ctx.stroke();
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(68, -74, 86, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'incho_vip_tackle') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.0;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(18, -66 - k * 34); ctx.lineTo(174 + prog * 28, -66 - k * 34); ctx.stroke();
            }
            ctx.fillStyle = '#fef08a';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(98 + k * 22 + prog * 20, -124 + (k % 2) * 28, 6.5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'incho_coin_spray') {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#854d0e'; ctx.lineWidth = 1.5;
            for (let k = 0; k < 6; k++) {
                const cx = 66 + k * 20 + prog * 24;
                const cy = -132 + (k % 3 - 1) * 20;
                ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(68, -122, 74, -Math.PI * 0.45, Math.PI * 0.35); ctx.stroke();
            ctx.fillStyle = '#22c55e';
            for (let k = 0; k < 4; k++) {
                ctx.fillRect(84 + k * 18 + prog * 18, -148 + k * 16, 15, 8);
            }
        }
        ctx.restore();
        return;
    }
    if (fxId === 'hanako_knife_flurry' || fxId === 'hanako_claw_scratch' || fxId === 'hanako_well_lift' || fxId === 'hanako_tv_rush' || fxId === 'hanako_knife_rain' || fxId === 'hanako_tv_crush') {
        if (fxId === 'hanako_tv_crush') {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(118 + prog * 24, -108, 44 + prog * 34, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.5;
            for (let k = 0; k < 4; k++) {
                ctx.beginPath();
                ctx.moveTo(68 + prog * 20, -148 + k * 24);
                ctx.lineTo(176 + prog * 24, -142 + k * 24 + Math.sin(prog * 12 + k) * 10);
                ctx.stroke();
            }
        } else if (fxId === 'hanako_knife_rain') {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5.5;
            for (let k = 0; k < 4; k++) {
                const xx = 56 + k * 34;
                ctx.beginPath(); ctx.moveTo(xx, -210); ctx.lineTo(xx + 12, -45 + prog * 35); ctx.stroke();
            }
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(108, -42, 34 + prog * 32, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'hanako_well_lift') {
            ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(62, -66, 72, Math.PI * 0.35, -Math.PI * 0.45, true); ctx.stroke();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(72, -72, 82, Math.PI * 0.25, -Math.PI * 0.38, true); ctx.stroke();
        } else if (fxId === 'hanako_tv_rush') {
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 6.5;
            ctx.strokeRect(56 + prog * 68, -158, 72, 58);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(18, -130); ctx.lineTo(164 + prog * 32, -130); ctx.stroke();
        } else if (fxId === 'hanako_claw_scratch') {
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4.2;
            for (let k = -1; k <= 1; k++) {
                ctx.beginPath();
                ctx.moveTo(46, -148 + k * 16);
                ctx.quadraticCurveTo(106, -138 + k * 14, 152 + prog * 22, -104 + k * 16);
                ctx.stroke();
            }
        } else {
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.arc(68, -118, 68, -Math.PI * 0.5, Math.PI * 0.38); ctx.stroke();
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(76, -118, 78, -Math.PI * 0.42, Math.PI * 0.32); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'keita_body_hook' || fxId === 'keita_onetwo' || fxId === 'keita_hoof_scoop' || fxId === 'keita_gallop_rush' || fxId === 'keita_allin_straight' || fxId === 'keita_winning_stamp') {
        if (fxId === 'keita_winning_stamp') {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(104, -26, 36 + prog * 42, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(48, -172); ctx.lineTo(148 + prog * 26, -24); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            for (let k = 0; k < 4; k++) {
                ctx.beginPath(); ctx.arc(72 + k * 28, -42 - (k % 2) * 26 - prog * 24, 6, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'keita_allin_straight') {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 9.0;
            ctx.beginPath(); ctx.moveTo(28, -134); ctx.lineTo(176 + prog * 30, -134); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(128 + prog * 24, -134, 18 + prog * 8, 44, 0, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
        } else if (fxId === 'keita_hoof_scoop') {
            ctx.strokeStyle = '#d97706'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.arc(58, -58, 72, Math.PI * 0.35, -Math.PI * 0.40, true); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(68, -64, 82, Math.PI * 0.25, -Math.PI * 0.34, true); ctx.stroke();
        } else if (fxId === 'keita_gallop_rush') {
            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 5.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(14, -42 - k * 42); ctx.lineTo(164 + prog * 30, -42 - k * 42); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(136 + prog * 24, -108, 26, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
        } else if (fxId === 'keita_onetwo') {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5.0;
            ctx.beginPath(); ctx.moveTo(36, -144); ctx.lineTo(136 + prog * 22, -144); ctx.moveTo(30, -126); ctx.lineTo(124 + prog * 20, -126); ctx.stroke();
        } else {
            ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(82, -102, 34 + prog * 18, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(96 + prog * 16, -102, 16 + prog * 14, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'ume_cane_sweep' || fxId === 'ume_tea_splash' || fxId === 'ume_cane_hook' || fxId === 'ume_walker_rush' || fxId === 'ume_cane_slam' || fxId === 'ume_poison_homerun') {
        if (fxId === 'ume_poison_homerun') {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(54, -108, 94, -Math.PI * 0.55, Math.PI * 0.32); ctx.stroke();
            ctx.fillStyle = 'rgba(132, 204, 22, 0.72)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(76 + k * 24 + prog * 22, -112 + Math.sin(k * 1.6) * 28, 12 + (k % 2) * 5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (fxId === 'ume_walker_rush') {
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 6.5;
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.moveTo(22, -32 - k * 30); ctx.lineTo(166 + prog * 28, -32 - k * 30); ctx.stroke();
            }
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(138 + prog * 22, -72, 24, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
        } else if (fxId === 'ume_cane_hook') {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(52, -62, 70, Math.PI * 0.35, -Math.PI * 0.42, true); ctx.stroke();
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(62, -68, 80, Math.PI * 0.25, -Math.PI * 0.34, true); ctx.stroke();
        } else if (fxId === 'ume_cane_slam') {
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 8.0;
            ctx.beginPath(); ctx.arc(58, -104, 88, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(112, -24, 22 + prog * 28, Math.PI, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'ume_tea_splash') {
            ctx.fillStyle = 'rgba(132, 204, 22, 0.80)';
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(64 + k * 20 + prog * 22, -118 + Math.sin(k * 1.8) * 18, 5.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#d9f99d'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(42, -116); ctx.lineTo(148 + prog * 22, -116); ctx.stroke();
        } else {
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 6.0;
            ctx.beginPath(); ctx.arc(58, -106, 74, -Math.PI * 0.45, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#bef264'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(66, -106, 84, -Math.PI * 0.38, Math.PI * 0.28); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'aiki_pot_smash' || fxId === 'aiki_pot_finish') {
        const isFin = (fxId === 'aiki_pot_finish');
        ctx.strokeStyle = isFin ? '#ef4444' : '#f97316';
        ctx.lineWidth = isFin ? 8.5 : 6.0;
        ctx.beginPath();
        ctx.arc(64, -108, (isFin ? 52 : 38) + prog * 24, -Math.PI * 0.55, Math.PI * 0.45);
        ctx.stroke();
        ctx.fillStyle = isFin ? 'rgba(254, 240, 138, 0.85)' : 'rgba(251, 146, 60, 0.72)';
        for (let k = 0; k < (isFin ? 6 : 4); k++) {
            const ang = -0.8 + k * 0.36;
            const rr = 46 + prog * (isFin ? 68 : 42);
            ctx.beginPath();
            ctx.arc(48 + Math.cos(ang) * rr, -108 + Math.sin(ang) * rr, isFin ? 7 : 5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'aiki_gym_combo') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5.0;
        ctx.beginPath();
        ctx.moveTo(28, -148); ctx.lineTo(126 + prog * 24, -148);
        ctx.moveTo(24, -132); ctx.lineTo(116 + prog * 22, -132);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(104 + prog * 18, -140, 18 + prog * 12, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'aiki_scoop_lift') {
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.arc(48, -68, 68, Math.PI * 0.35, -Math.PI * 0.40, true);
        ctx.stroke();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.78)';
        for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.arc(62 + k * 18, -36 - k * 24 - prog * 22, 5.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'aiki_sauna_wave') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 6.5;
        for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.arc(54 + k * 26 + prog * 16, -118, 28 + k * 8, -Math.PI * 0.45, Math.PI * 0.45);
            ctx.stroke();
        }
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(22, -134); ctx.quadraticCurveTo(92, -158, 152 + prog * 22, -108);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'aiki_eye_kick') {
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.arc(44, -108, 96, -Math.PI * 0.55, Math.PI * 0.22);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(52, -108, 108, -Math.PI * 0.48, Math.PI * 0.16);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'musashi_kesa' || fxId === 'musashi_hilt_slash' || fxId === 'musashi_rising_slash' || fxId === 'musashi_phantom_rush' || fxId === 'musashi_crimson_iai' || fxId === 'musashi_x_finish') {
        if (fxId === 'musashi_x_finish') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.moveTo(34, -184); ctx.lineTo(196 + prog * 20, -24); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.moveTo(34, -24); ctx.lineTo(196 + prog * 20, -184); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(118, -104, 42 + prog * 36, 0, Math.PI * 2); ctx.stroke();
        } else if (fxId === 'musashi_crimson_iai') {
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.moveTo(-25, -112); ctx.lineTo(235 + prog * 24, -112); ctx.stroke();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(5, -118); ctx.lineTo(245 + prog * 24, -118); ctx.stroke();
        } else if (fxId === 'musashi_rising_slash') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(58, -74, 82, Math.PI * 0.35, -Math.PI * 0.45, true); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(66, -78, 92, Math.PI * 0.28, -Math.PI * 0.38, true); ctx.stroke();
        } else if (fxId === 'musashi_phantom_rush') {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(14, -144); ctx.lineTo(188 + prog * 28, -94); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(14, -84); ctx.lineTo(194 + prog * 28, -138); ctx.stroke();
        } else {
            ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.moveTo(32, -162); ctx.lineTo(156 + prog * 24, -56); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(46, -168); ctx.lineTo(170 + prog * 24, -62); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'sayuri_whip_snap' || fxId === 'sayuri_pole_sweep' || fxId === 'sayuri_pole_lift' || fxId === 'sayuri_dash_thrust' || fxId === 'sayuri_pole_slam' || fxId === 'sayuri_syringe_finish') {
        if (fxId === 'sayuri_syringe_finish') {
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.moveTo(34, -134); ctx.lineTo(188 + prog * 28, -134); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(144 + prog * 24, -134, 24 + prog * 26, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(166 + prog * 24, -134, 9, 0, Math.PI * 2); ctx.fill();
        } else if (fxId === 'sayuri_pole_lift') {
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6.5;
            ctx.beginPath(); ctx.arc(54, -76, 76, Math.PI * 0.34, -Math.PI * 0.42, true); ctx.stroke();
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(64, -82, 86, Math.PI * 0.25, -Math.PI * 0.36, true); ctx.stroke();
        } else if (fxId === 'sayuri_dash_thrust') {
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 7.0;
            ctx.beginPath(); ctx.moveTo(22, -126); ctx.lineTo(178 + prog * 28, -126); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.moveTo(46, -138); ctx.lineTo(174 + prog * 28, -126); ctx.lineTo(46, -114); ctx.stroke();
        } else if (fxId === 'sayuri_pole_slam') {
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 8.5;
            ctx.beginPath(); ctx.arc(52, -112, 92, -Math.PI * 0.65, Math.PI * 0.35); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(108, -28, 22 + prog * 28, Math.PI, Math.PI * 2); ctx.stroke();
        } else {
            ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(54, -126, 72, -Math.PI * 0.42, Math.PI * 0.32); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(62, -126, 82, -Math.PI * 0.35, Math.PI * 0.25); ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'musashi_dual2' || fxId === 'musashi_cross' || fxId === 'musashi_iai' || fxId === 'musashi_low_sweep') {
        if (fxId === 'musashi_iai') {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(-45, -108);
            ctx.lineTo(220, -108);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(-10, -112);
            ctx.lineTo(235, -112);
            ctx.stroke();
        } else if (fxId === 'musashi_low_sweep') {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(12, -20);
            ctx.quadraticCurveTo(118, -32, 185, -12);
            ctx.stroke();
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(18, -14);
            ctx.quadraticCurveTo(125, -24, 195, -6);
            ctx.stroke();
        } else if (fxId === 'musashi_cross') {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(42, -170); ctx.lineTo(182, -32);
            ctx.stroke();
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(42, -32); ctx.lineTo(182, -170);
            ctx.stroke();
        } else {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(46, -104, 102, -Math.PI * 0.48, Math.PI * 0.32);
            ctx.stroke();
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(54, -96, 94, -Math.PI * 0.32, Math.PI * 0.45);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }
    if (fxId === 'father_demon_smash') {
        const sx = 128 + prog * 34;
        ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
        ctx.beginPath();
        ctx.ellipse(sx, -18, 66 + prog * 28, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(sx, -22, 54 + prog * 24, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'father_holy_wave') {
        const wx = 86 + prog * 135;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(wx, -96, 68, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx - 22, -96); ctx.lineTo(wx + 22, -96);
        ctx.moveTo(wx, -124); ctx.lineTo(wx, -68);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'dragon_dive_claw') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.moveTo(32, -130 + k * 20);
            ctx.lineTo(145, -18 + k * 20);
            ctx.stroke();
        }
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(38, -128); ctx.lineTo(152, -14);
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (fxId === 'dragon_air_breath') {
        // ブレス本体・火炎飛沫は drawDragon_body 内で実際の口先端座標 (mouthX, mouthY) から一元描画するため、二重描画しない
        ctx.restore();
        return;
    }
    if (fxId === 'dragon_tail_sweep') {
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(15, -24);
        ctx.quadraticCurveTo(125, -48, 225, -12);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(25, -26);
        ctx.quadraticCurveTo(130, -44, 228, -14);
        ctx.stroke();
        ctx.restore();
        return;
    }

    // --- 2. トリッキー型(14体)の固有道具・変則軌道FX ---
    if (fxId === 'tricky_prop' || (arch === 'tricky' && ['lowLight', 'lowHeavy', 'fwdHeavy', 'comboHeavy', 'light3'].includes(vr))) {
        const fk = theme.fxKind;
        const flyX = 52 + prog * 110;
        const lowY = (vr === 'lowLight' || vr === 'lowHeavy') ? -24 : -86;
        if (fighter.id === 'aiki' || fk === 'stew_pot') {
            if (vr === 'special' || vr === 'fwdHeavy') {
                // 熱波店長へのコール波動エフェクト
                ctx.strokeStyle = '#fb923c';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(38, -188, 18 + prog * 34, -0.7, 0.7);
                ctx.stroke();
            } else if (vr === 'lowHeavy') {
                // 穴掘り土煙アーク
                ctx.fillStyle = '#92400e';
                for (let k = 0; k < 4; k++) {
                    ctx.beginPath();
                    ctx.arc(46 + k * 22 + prog * 18, -10 - (k % 2) * 14 - prog * 16, 6.5 - prog * 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else {
                // スタイリッシュ打撃＆煮込みデミグラス飛沫
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 4.5;
                ctx.beginPath();
                ctx.moveTo(28, lowY + 12);
                ctx.quadraticCurveTo(86, lowY - 22, flyX + 18, lowY - 6);
                ctx.stroke();
                ctx.fillStyle = '#78350f';
                for (let k = -1; k <= 1; k++) {
                    ctx.beginPath();
                    ctx.arc(flyX + k * 14, lowY + k * 12, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (fk === 'knife_toss' || fk === 'phantom_wave' || fk === 'cash_fan') {
            for (let k = -1; k <= 1; k++) {
                ctx.save();
                ctx.translate(flyX + k * 24, lowY + k * 22);
                ctx.rotate(prog * 6 + k * 0.4);
                ctx.fillStyle = fk === 'knife_toss' ? '#e2e8f0' : (fk === 'cash_fan' ? '#fde047' : '#a5b4fc');
                ctx.strokeStyle = theme.color;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.roundRect(-12, -5, 24, 10, 2);
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        } else if (fk === 'chili_oil' || fk === 'spore_cloud') {
            for (let k = 0; k < 5; k++) {
                const bx = 46 + k * 24 + prog * 28;
                const by = lowY + Math.sin(k * 1.9 + prog * 4) * 20;
                ctx.fillStyle = k % 2 === 0 ? theme.color : theme.subColor;
                ctx.globalAlpha = 0.82;
                ctx.beginPath();
                ctx.arc(bx, by, 7 + (k % 3) * 3, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (fk === 'coin_scatter' || fk === 'can_launch' || fk === 'bone_boomer') {
            for (let k = -1; k <= 1; k++) {
                ctx.save();
                ctx.translate(flyX + Math.abs(k) * 16, lowY + k * 24);
                ctx.rotate(prog * 8 + k);
                ctx.fillStyle = k === 0 ? theme.color : theme.subColor;
                if (fk === 'bone_boomer') {
                    ctx.fillRect(-13, -3.5, 26, 7);
                    ctx.beginPath(); ctx.arc(-13, 0, 5, 0, Math.PI * 2); ctx.arc(13, 0, 5, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.beginPath();
                    ctx.arc(0, 0, fk === 'can_launch' ? 9 : 8, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        } else if (fk === 'xray_beam' || fk === 'magnet_arc') {
            ctx.strokeStyle = theme.color;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(35, lowY);
            ctx.lineTo(100, lowY - 12);
            ctx.lineTo(155 + prog * 35, lowY + 8);
            ctx.stroke();
            ctx.strokeStyle = theme.subColor;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(42, lowY - 16, 118 + prog * 25, 32);
        } else if (fk === 'shadow_clone') {
            ctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
            ctx.strokeStyle = theme.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(flyX * 0.85, lowY, 22, 42, 0.25, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
        } else {
            // tentacle_ink / wheel_rush
            ctx.strokeStyle = theme.subColor;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(20, lowY);
            ctx.quadraticCurveTo(95, lowY - 28, flyX + 35, lowY + 8);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }

    // --- 3. 4アーキタイプ共通の派生・牽制エフェクト ---
    if (arch === 'weapon') {
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = (vr === 'comboHeavy' || vr === 'fwdHeavy' || vr === 'light3') ? 8 : 6;
        if (vr === 'lowLight' || vr === 'lowHeavy') {
            ctx.beginPath();
            ctx.moveTo(12, -18);
            ctx.quadraticCurveTo(105 * s, -34, 168 * s, -10);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(38 * s, -98 * s, 106 * s, -Math.PI * 0.58, Math.PI * 0.34);
            ctx.stroke();
            ctx.strokeStyle = theme.subColor;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(42 * s, -98 * s, 112 * s, -Math.PI * 0.45, Math.PI * 0.28);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }

    if (arch === 'boss') {
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = 7;
        if (vr === 'lowLight' || vr === 'lowHeavy') {
            ctx.beginPath();
            ctx.moveTo(16, -20);
            ctx.quadraticCurveTo(110 * s, -36, 178 * s, -12);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(54 * s, -104 * s, (78 + prog * 24) * s, -Math.PI * 0.48, Math.PI * 0.42);
            ctx.stroke();
            if (vr === 'fwdHeavy' || vr === 'comboHeavy' || vr === 'light3') {
                ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
                ctx.beginPath();
                ctx.arc(112 * s, -92 * s, 44 + prog * 22, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
        return;
    }

    // striker / wakeup / 汎用フォールバック
    if (vr === 'lowLight' || vr === 'lowHeavy') {
        ctx.strokeStyle = vr === 'lowHeavy' ? theme.color : '#f43f5e';
        ctx.lineWidth = vr === 'lowHeavy' ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(10, -16);
        ctx.quadraticCurveTo(85 * s, -26, 134 * s, -8);
        ctx.stroke();
    } else if (vr === 'airLight' || vr === 'airHeavy' || vr === 'comboHeavy') {
        ctx.strokeStyle = vr === 'comboHeavy' ? theme.color : '#fde047';
        ctx.lineWidth = vr === 'comboHeavy' ? 6.5 : 4.5;
        ctx.beginPath();
        ctx.arc(28 * s, -98 * s, 78 * s, -Math.PI * 0.65, Math.PI * 0.28);
        ctx.stroke();
    } else if (vr === 'fwdHeavy') {
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = 4;
        for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.moveTo(-25, -55 - k * 34);
            ctx.lineTo(-82 - k * 14, -55 - k * 34);
            ctx.stroke();
        }
    } else if (vr === 'light2' || vr === 'light3') {
        ctx.strokeStyle = theme.subColor;
        ctx.lineWidth = vr === 'light3' ? 6 : 3.5;
        ctx.beginPath();
        ctx.arc(32 * s, -96 * s, 74 * s, -Math.PI * 0.35, Math.PI * 0.3);
        ctx.stroke();
    } else if (vr === 'wakeupAtk') {
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(16, -72, 68, -Math.PI * 0.75, Math.PI * 0.25);
        ctx.stroke();
    }
    ctx.restore();
}

function drawMoveToast(ctx, fighter, isLeft) {
    if (!fighter || !fighter.moveToast || fighter.moveToast.timer <= 0) return;
    const toast = fighter.moveToast;
    const alpha = Math.min(1, toast.timer / 12);
    const enterStep = Math.max(0, 6 - (toast.maxTimer - toast.timer));
    const slideOffset = enterStep * 4;

    const tags = [];
    if (toast.isSuper) {
        tags.push({ text: 'SUPER', bg: '#eab308', fg: '#1e1b4b' });
    } else if (toast.isGuardBreak) {
        tags.push({ text: 'BREAK', bg: '#f59e0b', fg: '#111827' });
    } else if (toast.hitLevel === 'low') {
        tags.push({ text: 'LOW', bg: '#f97316', fg: '#ffffff' });
    } else if (toast.hitLevel === 'mid') {
        tags.push({ text: 'MID', bg: '#a855f7', fg: '#ffffff' });
    } else {
        tags.push({ text: 'HIGH', bg: '#0284c7', fg: '#ffffff' });
    }
    if (toast.causesKnockdown && !toast.isSuper && !toast.isGuardBreak) {
        tags.push({ text: 'DOWN', bg: '#dc2626', fg: '#ffffff' });
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 13px "Noto Sans JP", sans-serif';
    const nameWidth = ctx.measureText(toast.name).width;
    ctx.font = '900 10px "Noto Sans JP", sans-serif';
    let tagsW = 0;
    for (let i = 0; i < tags.length; i++) {
        tagsW += Math.max(36, ctx.measureText(tags[i].text).width + 12) + 5;
    }
    const boxW = Math.min(340, Math.max(150, nameWidth + tagsW + 26));
    const boxH = 28;
    const isLandscapeView = (typeof window !== 'undefined' && window.innerWidth > window.innerHeight);
    let boxY = V_HEIGHT - boxH - 10;
    let boxX = isLeft ? (14 - slideOffset) : (V_WIDTH - 14 - boxW + slideOffset);
    if (isLandscapeView) {
        const hasAuraLine = isLeft
            ? (typeof equippedAuraId !== 'undefined' && equippedAuraId !== 'none')
            : (gameMode !== 'vs' && typeof player2 !== 'undefined' && player2 && player2.debuffTimer > 0 && !!player2.activeDebuff);
        boxY = hasAuraLine ? 105 : 94;
        boxX = isLeft ? (72 - slideOffset) : (V_WIDTH - 72 - boxW + slideOffset);
    }

    ctx.fillStyle = 'rgba(9, 13, 24, 0.86)';
    ctx.strokeStyle = isLeft ? '#38bdf8' : '#f87171';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 7);
    ctx.fill();
    ctx.stroke();

    let curX = boxX + 9;
    ctx.font = '900 10px "Noto Sans JP", sans-serif';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < tags.length; i++) {
        const tg = tags[i];
        const w = Math.max(34, ctx.measureText(tg.text).width + 10);
        ctx.fillStyle = tg.bg;
        ctx.beginPath();
        ctx.roundRect(curX, boxY + 5, w, 18, 4);
        ctx.fill();
        ctx.fillStyle = tg.fg;
        ctx.textAlign = 'center';
        ctx.fillText(tg.text, curX + w / 2, boxY + 14.5);
        curX += w + 5;
    }

    ctx.font = '900 12.5px "Noto Sans JP", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    const maxNameW = Math.max(40, boxX + boxW - curX - 8);
    ctx.fillText(toast.name, curX + 2, boxY + 14.5, maxNameW);
    ctx.restore();
}

function drawSuperFreezeOverlay(ctx) {
    if (superFreezeFrames > 0 && superAttacker) {
        const sfMax = (typeof superFreezeMax !== 'undefined' && superFreezeMax > 0) ? superFreezeMax : 24;
        const prog = Math.max(0, Math.min(1, 1 - superFreezeFrames / sfMax));
        const slideT = Math.min(1, prog / 0.32);
        const easeOut = 1 - Math.pow(1 - slideT, 3);
        const faceX = -135 + easeOut * 320 + prog * 18;
        const textShift = (1 - easeOut) * 90;

        ctx.save();
        // 高速背景カットイン帯
        const bandGrad = ctx.createLinearGradient(0, 124, V_WIDTH, 250);
        bandGrad.addColorStop(0, 'rgba(7, 11, 26, 0.96)');
        bandGrad.addColorStop(0.55, 'rgba(30, 27, 75, 0.95)');
        bandGrad.addColorStop(1, 'rgba(88, 28, 135, 0.92)');
        ctx.fillStyle = bandGrad;
        ctx.fillRect(0, 126, V_WIDTH, 124);

        // バナー内スピード線
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const ly = 136 + i * 14;
            const lx = ((prog * 700 + i * 115) % (V_WIDTH + 220)) - 180;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + 150 + (i % 3) * 40, ly);
            ctx.stroke();
        }

        // 上下ネオン枠線
        ctx.fillStyle = '#facc15';
        ctx.fillRect(0, 124, V_WIDTH, 3);
        ctx.fillRect(0, 248, V_WIDTH, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, 128, V_WIDTH, 1.5);
        ctx.fillRect(0, 245, V_WIDTH, 1.5);

        // キャラ背後の閃光バースト
        const burstR = 88 + Math.sin(prog * Math.PI) * 32;
        const burstGrad = ctx.createRadialGradient(faceX, 188, 8, faceX, 188, burstR);
        burstGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
        burstGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.28)');
        burstGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = burstGrad;
        ctx.beginPath();
        ctx.arc(faceX, 188, burstR, 0, Math.PI * 2);
        ctx.fill();

        // 顔アップ（左から高速スライドイン）
        drawRealisticHead(ctx, superAttacker.id, faceX, 226, 1.54, false, {
            glintAlpha: (prog >= 0.14 && prog <= 0.82) ? Math.sin(((prog - 0.14) / 0.68) * Math.PI) : 0,
            hairSway: 0.24,
            eyeSwellLevel: superAttacker.id === 'aiki' ? (superAttacker.eyeSwellLevel || 0) : 0,
            isSuperLaser: (superAttacker.id === 'aiki')
        });

        // 斜め閃光スイープ
        if (prog < 0.72) {
            const sweepX = -120 + (prog / 0.72) * (V_WIDTH + 260);
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 126, V_WIDTH, 124);
            ctx.clip();
            ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * (1 - prog / 0.72)})`;
            ctx.beginPath();
            ctx.moveTo(sweepX, 124);
            ctx.lineTo(sweepX + 58, 124);
            ctx.lineTo(sweepX + 8, 252);
            ctx.lineTo(sweepX - 50, 252);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // 技名テキスト（右からスライドイン）
        ctx.fillStyle = '#fde047';
        ctx.font = '900 17px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('⚡ SUPER ART ACTIVATED!!', 308 + textShift, 168);

        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        ctx.font = '900 30px "Black Ops One", "Noto Sans JP", sans-serif';
        const superMoveName = superAttacker.getMoveData('super').name;
        const cutTitle = `${superAttacker.name} 『${superMoveName}』`;
        ctx.strokeText(cutTitle, 308 + textShift, 214, 572);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(cutTitle, 308 + textShift, 214, 572);
        ctx.restore();
    }
}

function drawParticlesAndCallouts(ctx) {
    // 衝撃波リング・カウンター十字閃光・着地砂埃
    for (let i = 0; i < impactEffects.length; i++) {
        const fx = impactEffects[i];
        const prog = 1 - fx.life / fx.maxLife;
        const alpha = Math.max(0, fx.life / fx.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (fx.kind === 'dust') {
            const rad = fx.r + prog * 18;
            ctx.fillStyle = fx.color;
            ctx.beginPath();
            ctx.ellipse(fx.x, fx.y, rad * 1.35, rad * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (fx.kind === 'ring') {
            const r = 14 + prog * fx.maxR;
            ctx.strokeStyle = fx.color;
            ctx.lineWidth = Math.max(1.5, fx.lineWidth * (1 - prog * 0.65));
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = fx.subColor;
            ctx.lineWidth = Math.max(1, ctx.lineWidth * 0.45);
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, r * 0.72, 0, Math.PI * 2);
            ctx.stroke();
        } else if (fx.kind === 'cross') {
            const arm = fx.size * (0.45 + prog * 0.75);
            const thick = Math.max(2, 10 * (1 - prog * 0.6));
            ctx.translate(fx.x, fx.y);
            ctx.fillStyle = fx.color;
            ctx.beginPath();
            ctx.moveTo(0, -arm); ctx.lineTo(thick, -thick); ctx.lineTo(arm, 0);
            ctx.lineTo(thick, thick); ctx.lineTo(0, arm); ctx.lineTo(-thick, thick);
            ctx.lineTo(-arm, 0); ctx.lineTo(-thick, -thick);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, thick * 1.1, 0, Math.PI * 2);
            ctx.fill();
        } else if (fx.kind === 'wallCrack') {
            const dirIn = -(fx.side || 1);
            const spread = 56 + prog * 18;
            ctx.translate(fx.x, fx.y);
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 5.5;
            const rays = [-1.15, -0.68, -0.25, 0.22, 0.72, 1.18];
            for (let rIdx = 0; rIdx < rays.length; rIdx++) {
                const a = rays[rIdx];
                const len1 = spread * (0.48 + (rIdx % 2) * 0.14);
                const len2 = spread * (0.85 + (rIdx % 3) * 0.12);
                const mx = dirIn * Math.cos(a) * len1;
                const my = Math.sin(a) * len1;
                const ex = dirIn * Math.cos(a + (rIdx % 2 === 0 ? 0.18 : -0.18)) * len2;
                const ey = Math.sin(a + (rIdx % 2 === 0 ? 0.18 : -0.18)) * len2;
                ctx.beginPath();
                ctx.moveTo(0, 0); ctx.lineTo(mx, my); ctx.lineTo(ex, ey);
                ctx.stroke();
            }
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.4;
            for (let rIdx = 0; rIdx < rays.length; rIdx++) {
                const a = rays[rIdx];
                const len1 = spread * (0.45 + (rIdx % 2) * 0.12);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(dirIn * Math.cos(a) * len1, Math.sin(a) * len1);
                ctx.stroke();
            }
        } else if (fx.kind === 'wallWave') {
            const dirIn = -(fx.side || 1);
            ctx.translate(fx.x + dirIn * (6 + prog * 22), fx.y);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = Math.max(2, 8 * (1 - prog * 0.7));
            ctx.beginPath();
            ctx.ellipse(0, 0, 14 + prog * 18, 42 + prog * 76, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.2, 3.5 * (1 - prog * 0.7));
            ctx.beginPath();
            ctx.ellipse(0, 0, 8 + prog * 10, 26 + prog * 54, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const maxL = p.maxLife || 24;
        ctx.globalAlpha = Math.max(0.15, Math.min(1, p.life / maxL));
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        ctx.save();
        ctx.font = '900 20px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000000'; ctx.lineWidth = 4;
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
    }
}

function drawCalloutsOnly(ctx) {
    for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        ctx.save();
        ctx.font = '900 20px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000000'; ctx.lineWidth = 4;
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
    }
}

function drawDramaticKoOverlay(ctx) {
    if (typeof dramaticKoState === 'undefined' || !dramaticKoState || !dramaticKoState.active || dramaticKoState.timer <= 0) return;
    if (typeof gameState === 'undefined' || gameState !== 'ko') return;

    const st = dramaticKoState;
    const elapsed = st.maxTimer - st.timer;
    const enterT = Math.min(1, elapsed / 12);
    const exitT = Math.min(1, st.timer / 20);
    const easeIn = 1 - Math.pow(1 - enterT, 3);
    const alpha = Math.min(1, enterT * 1.4, exitT);
    const barH = (st.isDramatic ? 38 : 24) * easeIn * exitT;

    ctx.save();

    // 1. ドラマチック集中線＆ビネット（DRAMATIC昇格時の前半インパクト）
    if (st.isDramatic && elapsed < 54) {
        const burstAlpha = Math.max(0, 1 - elapsed / 54) * 0.55;
        ctx.save();
        ctx.globalAlpha = burstAlpha;
        const cx = V_WIDTH * 0.5;
        const cy = V_HEIGHT * 0.48;
        const vig = ctx.createRadialGradient(cx, cy, 120, cx, cy, V_WIDTH * 0.65);
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(9, 10, 18, 0.86)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

        for (let i = 0; i < 28; i++) {
            const ang = (i / 28) * Math.PI * 2 + elapsed * 0.012;
            const rInner = 160 + (i % 3) * 34;
            const rOuter = 620;
            ctx.strokeStyle = (i % 3 === 0) ? st.accentColor : ((i % 2 === 0) ? '#ffffff' : st.subColor);
            ctx.lineWidth = (i % 4 === 0) ? 4.5 : 2.2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
            ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 2. 映画風上下レターボックス黒帯（すっきりスリム設計でキャラを大きく魅せる！）
    const topBarH = (st.isDramatic ? 30 : 20) * easeIn * exitT;
    const botBarH = (st.isDramatic ? 24 : 16) * easeIn * exitT;
    if (topBarH > 0.5) {
        ctx.fillStyle = 'rgba(5, 7, 14, 0.94)';
        ctx.fillRect(0, 0, V_WIDTH, topBarH);
        ctx.fillRect(0, V_HEIGHT - botBarH, V_WIDTH, botBarH);
        ctx.fillStyle = st.accentColor || '#fde047';
        ctx.globalAlpha = 0.78 * alpha;
        ctx.fillRect(0, topBarH - 2, V_WIDTH, 2);
        ctx.fillRect(0, V_HEIGHT - botBarH, V_WIDTH, 2);
        ctx.globalAlpha = 1;
    }

    // 3. 上部シネマ帯：DRAMATIC FINISH バッジ＆トドメ専用技名ドン！（下部ボタンや中央キャラと一切被らない上部配置！）
    if ((st.isDramatic || st.moveName) && st.timer > 16) {
        const bandExitT = Math.min(1, (st.timer - 16) / 14);
        const bandAlpha = Math.min(alpha, bandExitT);
        const bandY = Math.round(topBarH + 8);
        const bandH = st.moveName ? 54 : 36;
        const slideX = (1 - easeIn) * 140;

        ctx.save();
        ctx.globalAlpha = bandAlpha;
        const bGrad = ctx.createLinearGradient(0, bandY, V_WIDTH, bandY);
        bGrad.addColorStop(0, 'rgba(9, 10, 18, 0)');
        bGrad.addColorStop(0.12, 'rgba(9, 10, 18, 0.90)');
        bGrad.addColorStop(0.88, 'rgba(9, 10, 18, 0.90)');
        bGrad.addColorStop(1, 'rgba(9, 10, 18, 0)');
        ctx.fillStyle = bGrad;
        ctx.fillRect(0, bandY, V_WIDTH, bandH);

        ctx.strokeStyle = st.accentColor || '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(90, bandY); ctx.lineTo(V_WIDTH - 90, bandY);
        ctx.moveTo(90, bandY + bandH); ctx.lineTo(V_WIDTH - 90, bandY + bandH);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (st.moveName) {
            ctx.font = '900 15px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.fillStyle = st.accentColor || '#fde047';
            ctx.fillText(st.badge, V_WIDTH * 0.5 - slideX * 0.5, bandY + 16);

            ctx.font = '900 22px "Noto Sans JP", sans-serif';
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#09090b';
            const moveLabel = `【${st.moveName}】`;
            ctx.strokeText(moveLabel, V_WIDTH * 0.5 + slideX * 0.35, bandY + 39);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(moveLabel, V_WIDTH * 0.5 + slideX * 0.35, bandY + 39);
        } else {
            ctx.font = '900 20px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#09090b';
            ctx.strokeText(st.badge, V_WIDTH * 0.5 - slideX * 0.4, bandY + bandH * 0.5);
            ctx.fillStyle = st.accentColor || '#fde047';
            ctx.fillText(st.badge, V_WIDTH * 0.5 - slideX * 0.4, bandY + bandH * 0.5);
        }
        ctx.restore();
    }

    ctx.restore();
}

function drawCenterBanner(ctx) {
    if (bannerTimer > 0) {
        ctx.save();
        const lines = String(bannerMessage).split('\n');
        const banterOn = (typeof BABBanter !== 'undefined' && typeof BABBanter.isActive === 'function' && BABBanter.isActive() && typeof gameState !== 'undefined' && gameState === 'playing');
        const centerX = V_WIDTH / 2;
        // 試合開始掛け合い表示中はFIGHTポップを少し下にずらし、携帯画面でもつぶやきと被らないように配置！
        const centerY = banterOn ? (V_HEIGHT / 2 + 30) : (V_HEIGHT / 2 - 15);
        const boxW = banterOn ? 560 : 620;
        const boxH = banterOn ? (lines.length >= 2 ? 96 : 74) : 116;
        ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(centerX - boxW * 0.5, centerY - boxH * 0.5, boxW, boxH, 16);
        ctx.fill(); ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const f0 = banterOn ? 25 : 30;
        const f1 = banterOn ? 18 : 22;
        const lineGap = banterOn ? 34 : 42;
        lines.forEach((line, idx) => {
            ctx.font = `900 ${idx === 0 ? f0 : f1}px "Black Ops One", "Noto Sans JP", sans-serif`;
            ctx.fillStyle = idx === 0 ? '#fbbf24' : '#ffffff';
            ctx.fillText(line, centerX, centerY - (lines.length === 2 ? (lineGap * 0.48) : 0) + idx * lineGap, boxW - 36);
        });
        ctx.restore();
    }
}

let _lockedSilhouetteCanvas = null;

function drawLockedFighterSilhouette(ctx, fighter, fc) {
    if (!ctx || !fighter) return;
    const fx = fighter.x || 0;
    const fy = fighter.y || 370;
    const facing = fighter.facing || 1;
    const id = fighter.id || '';
    const pulse = 0.65 + 0.35 * Math.sin((fc || 0) * 0.08);

    // Real canvas: offscreen tint buffer for silhouette (never calls renderFighter twice onto main ctx)
    let usedOffscreen = false;
    if (typeof document !== 'undefined' && typeof document.createElement === 'function' && typeof renderFighter === 'function') {
        try {
            if (!_lockedSilhouetteCanvas) {
                _lockedSilhouetteCanvas = document.createElement('canvas');
                _lockedSilhouetteCanvas.width = 440;
                _lockedSilhouetteCanvas.height = 400;
            }
            const bufCtx = _lockedSilhouetteCanvas.getContext && _lockedSilhouetteCanvas.getContext('2d');
            if (bufCtx && bufCtx !== ctx && typeof bufCtx.clearRect === 'function' && typeof ctx.drawImage === 'function') {
                bufCtx.save();
                bufCtx.clearRect(0, 0, 440, 400);
                bufCtx.translate(220 - fx, 285 - fy);
                renderFighter(fighter, bufCtx);
                bufCtx.globalCompositeOperation = 'source-in';
                bufCtx.fillStyle = '#050812';
                bufCtx.fillRect(fx - 220, fy - 285, 440, 400);
                bufCtx.restore();

                ctx.save();
                ctx.globalAlpha = 0.94;
                ctx.drawImage(_lockedSilhouetteCanvas, fx - 220, fy - 285);
                ctx.restore();
                usedOffscreen = true;
            }
        } catch (e) {}
    }

    ctx.save();
    if (!usedOffscreen) {
        // Headless/fallback clean shadow body (single draw, no double renderFighter)
        ctx.fillStyle = 'rgba(6, 10, 20, 0.92)';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 62, 24, 58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(fx, fy - 122, 16, 18, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Character-specific eerie locked silhouette aura / outline
    if (id === 'azazel') {
        // 6枚翼がうっすら白金に光る堕天使シルエット
        ctx.translate(fx, fy - 78);
        ctx.scale(facing, 1);
        for (let row = 0; row < 3; row++) {
            const yOff = -28 + row * 24;
            const span = 104 - row * 12;
            const tilt = -0.35 + row * 0.25 + Math.sin((fc || 0) * 0.05 + row) * 0.04;
            for (let side of [-1, 1]) {
                ctx.save();
                ctx.rotate(side * tilt);
                ctx.strokeStyle = `rgba(250, 204, 21, ${(0.22 + 0.14 * pulse).toFixed(2)})`;
                ctx.fillStyle = `rgba(15, 23, 42, 0.55)`;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(side * 12, yOff);
                ctx.quadraticCurveTo(side * (span * 0.65), yOff - 42, side * span, yOff + 8);
                ctx.quadraticCurveTo(side * (span * 0.55), yOff + 24, side * 12, yOff + 10);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
        }
        // 背後のうっすら光輪
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.24 + 0.14 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -48, 36, 0, Math.PI * 2);
        ctx.stroke();
    } else if (id === 'locker404') {
        // 開かずのコインロッカーの輪郭＆スリットから覗く赤い目玉
        ctx.strokeStyle = `rgba(239, 68, 68, ${(0.28 + 0.18 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(fx - 28, fy - 146, 56, 142);
        ctx.fillStyle = `rgba(239, 68, 68, ${(0.55 + 0.35 * pulse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx + facing * 6 - 5, fy - 102, 2.6, 0, Math.PI * 2);
        ctx.arc(fx + facing * 6 + 5, fy - 102, 2.6, 0, Math.PI * 2);
        ctx.fill();
    } else if (id === 'aiki') {
        ctx.fillStyle = `rgba(52, 211, 153, ${(0.40 + 0.35 * pulse).toFixed(2)})`;
        ctx.fillRect(fx + facing * 14 - 4, fy - 86, 8, 13);
    } else if (id === 'musashi') {
        ctx.strokeStyle = `rgba(34, 211, 238, ${(0.35 + 0.30 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(fx - 18, fy - 90);
        ctx.lineTo(fx + facing * 52, fy - 130);
        ctx.stroke();
    } else if (id === 'father') {
        ctx.strokeStyle = `rgba(244, 63, 94, ${(0.32 + 0.28 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 156);
        ctx.lineTo(fx, fy - 118);
        ctx.moveTo(fx - 14, fy - 142);
        ctx.lineTo(fx + 14, fy - 142);
        ctx.stroke();
    }

    // 「？？？」ネームバッジ
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.strokeStyle = id === 'azazel' ? 'rgba(250, 204, 21, 0.65)' : 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 1.6;
    const badgeW = 92;
    const badgeX = fx - badgeW / 2;
    const badgeY = Math.max(24, fy - 172);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, 24, 6);
    else ctx.rect(badgeX, badgeY, badgeW, 24);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 13px "Noto Sans JP", sans-serif';
    ctx.fillStyle = id === 'azazel' ? '#fde047' : '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔒 ？？？', fx, badgeY + 12);
    ctx.restore();
}

function drawIntrusionWarningOverlay(ctx) {
    if (!ctx || typeof intrusionState === 'undefined' || !intrusionState || !intrusionState.charId) return;
    const cid = intrusionState.charId;
    const maxT = Math.max(1, intrusionState.maxTimer || 140);
    const leftT = Math.max(0, intrusionState.timer || 0);
    const p = Math.min(1, Math.max(0, 1 - leftT / maxT));
    const fc = typeof frameCount !== 'undefined' ? frameCount : Math.floor(p * 120);
    const pulse = 0.5 + 0.5 * Math.sin(fc * 0.45);

    ctx.save();

    if (cid === 'aiki') {
        // 画面暗転＋スマホ着信風エフェクト＆警告表示
        ctx.fillStyle = `rgba(3, 6, 12, ${(0.88 * Math.min(1, p * 3)).toFixed(2)})`;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        // 着信バイブレーション枠
        const vibX = Math.sin(fc * 2.1) * 5;
        const vibY = Math.cos(fc * 1.7) * 3;
        ctx.strokeStyle = `rgba(52, 211, 153, ${(0.45 + 0.45 * pulse).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(V_WIDTH / 2 - 120 + vibX, 74 + vibY, 240, 86, 14);
        else ctx.rect(V_WIDTH / 2 - 120 + vibX, 74 + vibY, 240, 86);
        ctx.stroke();
        ctx.font = '900 15px monospace';
        ctx.fillStyle = '#6ee7b7';
        ctx.textAlign = 'center';
        ctx.fillText('📱 INCOMING CALL...', V_WIDTH / 2 + vibX, 108 + vibY);
        ctx.font = 'bold 13px "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#a7f3d0';
        ctx.fillText('非通知着信 — 応答せよ', V_WIDTH / 2 + vibX, 136 + vibY);
    } else if (cid === 'musashi') {
        // 警告アラート＋デジタルノイズ走査線
        ctx.fillStyle = `rgba(2, 12, 20, 0.85)`;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        for (let y = 0; y < V_HEIGHT; y += 6) {
            ctx.fillStyle = y % 12 === 0 ? 'rgba(6, 182, 212, 0.16)' : 'rgba(15, 23, 42, 0.25)';
            ctx.fillRect(0, y, V_WIDTH, 2);
        }
        for (let i = 0; i < 8; i++) {
            const gx = ((fc * 73 + i * 199) % V_WIDTH);
            const gy = ((fc * 37 + i * 97) % V_HEIGHT);
            ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.35)' : 'rgba(244, 63, 94, 0.35)';
            ctx.fillRect(gx - 80, gy, 160, 4);
        }
    } else if (cid === 'father') {
        // 画面の白閃光＋鐘の音風エフェクト（波紋リング）
        const flashAlpha = Math.max(0.18, 0.92 * Math.pow(1 - p, 1.3));
        ctx.fillStyle = `rgba(255, 252, 240, ${flashAlpha.toFixed(2)})`;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        ctx.fillStyle = 'rgba(15, 10, 20, 0.58)';
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        for (let r = 0; r < 4; r++) {
            const rad = ((p * 420 + r * 95) % 420);
            ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 * (1 - rad / 420)).toFixed(2)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(V_WIDTH / 2, V_HEIGHT / 2, rad, 0, Math.PI * 2);
            ctx.stroke();
        }
    } else if (cid === 'azazel') {
        // 勝利画面にヒビが入って砕け散り、白黒の羽根が舞い落ちる
        ctx.fillStyle = `rgba(8, 4, 14, 0.86)`;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        // ひび割れライン
        ctx.strokeStyle = `rgba(254, 240, 138, ${(0.55 + 0.35 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        const cracks = [
            [[480, 270], [340, 150], [180, 95], [40, 25]],
            [[480, 270], [630, 140], [790, 75], [940, 18]],
            [[480, 270], [310, 340], [140, 440], [20, 525]],
            [[480, 270], [660, 355], [820, 460], [950, 520]],
            [[480, 270], [450, 90], [495, 10]],
            [[480, 270], [515, 430], [470, 535]]
        ];
        cracks.forEach(poly => {
            ctx.beginPath();
            poly.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]));
            ctx.stroke();
        });
        // 舞い落ちる白黒の羽根
        for (let i = 0; i < 24; i++) {
            const fx = ((i * 89 + fc * (i % 2 === 0 ? 2.1 : -1.6)) % V_WIDTH + V_WIDTH) % V_WIDTH;
            const fy = ((i * 53 + fc * 3.4) % V_HEIGHT);
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(fc * 0.04 + i);
            ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#0f172a';
            ctx.strokeStyle = i % 2 === 0 ? '#94a3b8' : '#ef4444';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    } else if (cid === 'zeta00') {
        // 画面ジャック演出：完全暗転＋砂嵐ノイズ＋緑の機密端末文字＋上空UFOトラクタービーム降下！
        ctx.fillStyle = 'rgba(2, 10, 8, 0.94)';
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        for (let y = 0; y < V_HEIGHT; y += 5) {
            ctx.fillStyle = y % 10 === 0 ? 'rgba(74, 222, 128, 0.10)' : 'rgba(15, 23, 42, 0.35)';
            ctx.fillRect(0, y, V_WIDTH, 2);
        }
        for (let i = 0; i < 28; i++) {
            const nx = ((fc * 97 + i * 173) % V_WIDTH);
            const ny = ((fc * 53 + i * 89) % V_HEIGHT);
            ctx.fillStyle = i % 3 === 0 ? 'rgba(74, 222, 128, 0.32)' : 'rgba(226, 232, 240, 0.24)';
            ctx.fillRect(nx - 40, ny, 70 + (i % 4) * 24, 2.5);
        }
        const ufoX = V_WIDTH * 0.5;
        const ufoY = 88 + Math.sin(fc * 0.14) * 4;
        const beamAlpha = Math.min(1, p * 2.2);
        const bg = ctx.createLinearGradient(ufoX, ufoY, ufoX, V_HEIGHT);
        bg.addColorStop(0, `rgba(187, 247, 208, ${(0.72 * beamAlpha).toFixed(2)})`);
        bg.addColorStop(0.5, `rgba(74, 222, 128, ${(0.34 * beamAlpha).toFixed(2)})`);
        bg.addColorStop(1, 'rgba(6, 78, 59, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(ufoX - 24, ufoY + 8);
        ctx.lineTo(ufoX + 24, ufoY + 8);
        ctx.lineTo(ufoX + 165, V_HEIGHT);
        ctx.lineTo(ufoX - 165, V_HEIGHT);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(ufoX, ufoY, 58, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '900 14px monospace';
        ctx.fillStyle = '#86efac';
        ctx.textAlign = 'center';
        if (p > 0.08) ctx.fillText('SIGNAL LOST...', ufoX, 145);
        if (p > 0.26) ctx.fillText('UNKNOWN AERIAL PHENOMENON DETECTED', ufoX, 170);
        if (p > 0.48) {
            ctx.font = '900 17px "Noto Sans JP", monospace';
            ctx.fillStyle = '#bbf7d0';
            ctx.fillText('── 第三種接近遭遇 ──', ufoX, 202);
        }
    } else if (cid === 'senju') {
        // 黄金の曼荼羅光背＋舞い落ちる蓮の花びら＋大鐘衝撃波！
        const sg = ctx.createRadialGradient(V_WIDTH / 2, V_HEIGHT / 2, 18, V_WIDTH / 2, V_HEIGHT / 2, 460);
        sg.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
        sg.addColorStop(0.45, 'rgba(180, 83, 9, 0.72)');
        sg.addColorStop(1, 'rgba(14, 8, 2, 0.94)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        for (let r = 0; r < 5; r++) {
            const rad = ((p * 480 + r * 95) % 480);
            ctx.strokeStyle = `rgba(254, 240, 138, ${(0.65 * (1 - rad / 480)).toFixed(2)})`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(V_WIDTH / 2, V_HEIGHT / 2, rad, 0, Math.PI * 2);
            ctx.stroke();
        }
        for (let i = 0; i < 24; i++) {
            const px = ((i * 79 + fc * 1.8) % V_WIDTH + V_WIDTH) % V_WIDTH;
            const py = ((i * 57 + fc * 2.6) % V_HEIGHT);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(fc * 0.05 + i);
            ctx.fillStyle = i % 2 === 0 ? '#fbcfe8' : '#fef08a';
            ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
    } else if (cid === 'hyakki') {
        // 百鬼夜行・紅月の闇夜＋無数の開く赤い妖眼＋鬼火の渦！
        const hg = ctx.createRadialGradient(V_WIDTH / 2, V_HEIGHT / 2 - 40, 24, V_WIDTH / 2, V_HEIGHT / 2, 470);
        hg.addColorStop(0, 'rgba(220, 38, 38, 0.52)');
        hg.addColorStop(0.45, 'rgba(69, 10, 24, 0.82)');
        hg.addColorStop(1, 'rgba(4, 2, 10, 0.96)');
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
        // 巨大な血紅満月
        ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
        ctx.beginPath(); ctx.arc(V_WIDTH / 2, 145, 92 + pulse * 6, 0, Math.PI * 2); ctx.fill();
        // 闇夜に開く24個の赤い妖眼
        for (let i = 0; i < 24; i++) {
            const ex = ((i * 117 + 42) % (V_WIDTH - 80)) + 40;
            const ey = 66 + ((i * 83) % (V_HEIGHT - 132));
            const openAmt = Math.max(0, Math.min(1, p * 2.4 - (i % 6) * 0.14));
            if (openAmt > 0.05) {
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.ellipse(ex, ey, 11 * openAmt, 5.2 * openAmt, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(ex, ey, 2.4 * openAmt, 0, Math.PI * 2); ctx.fill();
            }
        }
        // 立ち昇る鬼火
        for (let j = 0; j < 18; j++) {
            const fx = ((j * 91 + Math.sin(fc * 0.08 + j) * 28) % V_WIDTH + V_WIDTH) % V_WIDTH;
            const fy = V_HEIGHT - ((fc * 3.4 + j * 43) % V_HEIGHT);
            ctx.fillStyle = j % 2 === 0 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(248, 113, 113, 0.72)';
            ctx.beginPath(); ctx.arc(fx, fy, 5.5, 0, Math.PI * 2); ctx.fill();
        }
    } else {
        ctx.fillStyle = 'rgba(10, 5, 10, 0.84)';
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
    }

    // 上下WARNING帯
    const barCol = cid === 'hyakki' ? '#991b1b' : (cid === 'zeta00' ? '#047857' : (cid === 'senju' ? '#b45309' : (cid === 'azazel' ? '#dc2626' : (cid === 'musashi' ? '#0891b2' : (cid === 'father' ? '#d97706' : '#be123c')))));
    ctx.fillStyle = barCol;
    ctx.globalAlpha = 0.86;
    ctx.fillRect(0, 18, V_WIDTH, 34);
    ctx.fillRect(0, V_HEIGHT - 52, V_WIDTH, 34);
    ctx.globalAlpha = 1;

    ctx.font = '900 18px "Black Ops One", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const warnLine = cid === 'hyakki' ? '👹 WARNING!!  ULTIMATE HYAKKI YAGYO BOSS APPROACHING  👹' : '⚠️ WARNING!!  HIDDEN CHALLENGER APPROACHING  ⚠️ WARNING!!';
    ctx.fillText(warnLine, V_WIDTH / 2, 35);
    ctx.fillText(warnLine, V_WIDTH / 2, V_HEIGHT - 35);

    // メインカットイン帯
    const bannerY = V_HEIGHT / 2;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.strokeStyle = (cid === 'azazel' || cid === 'hyakki') ? '#ef4444' : (cid === 'musashi' ? '#22d3ee' : (cid === 'father' ? '#facc15' : '#34d399'));
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(60, bannerY - 62, V_WIDTH - 120, 124, 14);
    else ctx.rect(60, bannerY - 62, V_WIDTH - 120, 124);
    ctx.fill();
    ctx.stroke();

    const msgMap = {
        aiki: '電話に出ろ…乱入者：AIKI',
        musashi: 'ERROR // 機密プロトコル：零式 起動',
        father: '黙示録ノ使徒：ヨハネ 降臨',
        azazel: 'WARNING!! 終末の審判：アザゼル'
    };
    const subMap = {
        aiki: 'ピンチからの逆転劇を聞きつけ、謎の通話男が緊急参戦！',
        musashi: '究極の戦技に反応し、封印されていた対人戦闘機体が起動した！',
        father: '神の領域に達した拳に応え、狂信の使徒が聖堂から降臨する！',
        azazel: '魔王すら超えた者の前に、終末を司る六枚翼の堕天使が顕現する！'
    };

    ctx.font = '900 32px "Black Ops One", "Noto Sans JP", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 6;
    const titleStr = intrusionState.bannerText || msgMap[cid] || 'WARNING!! 乱入者出現';
    ctx.strokeText(titleStr, V_WIDTH / 2, bannerY - 14);
    ctx.fillText(titleStr, V_WIDTH / 2, bannerY - 14);

    ctx.font = 'bold 15px "Noto Sans JP", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(intrusionState.subText || subMap[cid] || '勝利すれば即座にプレイアブル解放！', V_WIDTH / 2, bannerY + 28);

    ctx.restore();
}
