// ============================================================================
// ドットクエスト!! — 臨場感バトルステージ＆エフェクト描画エンジン (battle_fx.js)
// ・エリア別イラスト背景（草原・洞窟・聖印の祭壇・海・砂漠・雪山・火山・魔王城）
// ・カード枠廃止！地面にしっかり立つモンスター＋足元影＋呼吸・飛びかかり・被弾ノックバック・撃破消滅
// ・斬撃／会心／2連撃／雷／氷／炎／光／闇／回復／バフ／必殺技のリアルタイム60fpsエフェクト
// ・跳ねるダメージ／WEAK!!／CRITICAL!! ポップアップ数値＋画面揺れ＋フラッシュ
// ============================================================================
(function () {
    'use strict';

    const W = 960;
    const H = 540;
    const bgCache = Object.create(null);

    const bfx = {
        active: false,
        cv: null,
        ctx: null,
        theme: 'field',
        frame: 0,
        shakeTime: 0,
        shakeMag: 0,
        flashTime: 0,
        flashMax: 1,
        flashColor: '#ffffff',
        // Per-enemy animation runtime: uid -> { x, y, baseW, baseH, hitTimer, hitColor, lungeTimer, dieTimer, deadDissolved }
        enemyVis: [],
        effects: [],   // { kind, x, y, timer, maxTimer, color, extra }
        particles: [], // { x, y, vx, vy, r, color, life, maxLife, grav }
        popups: [],    // { x, y, vy, text, sub, color, scale, life, maxLife }
        battleRef: null,
        stateRef: null,
        onSelectTarget: null
    };

    // =========================================================================
    // 1. エリア別バトル背景（オフスクリーンキャッシュで60fps超軽量＆高品位！）
    // =========================================================================
    function resolveBattleTheme(mapId, isBoss) {
        if (!mapId) return 'field';
        if (mapId === 'cave_b2' || (isBoss && mapId.startsWith('cave'))) return 'altar';
        if (mapId.startsWith('cave') || mapId.endsWith('_well') || mapId.endsWith('_cellar')) return 'cave';
        if (mapId === 'field_ch1_abyss_forest') return 'mist_forest';
        if (mapId === 'field_ch1_south') return 'sea';
        if (mapId.includes('porto') || mapId.includes('sunken')) return 'sea';
        if (mapId.includes('desert_ex')) return 'pyramid';
        if (mapId.includes('sahara') || mapId.includes('pyramid') || mapId.startsWith('field_ch3')) return 'desert';
        if (mapId.startsWith('frost_ex_')) return 'frost_palace';
        if (mapId.includes('frost') || mapId === 'field_ch4' || mapId === 'field_ch4_north') return 'snow';
        if (mapId.startsWith('astral_ex_')) return 'astral_ark';
        if (mapId.includes('ruins') || mapId.includes('stardust_tower') || mapId.startsWith('field_ch5')) return 'ruins';
        if (mapId.startsWith('vulcan_ex_')) return 'crimson_forge';
        if (mapId.includes('vulcan') || mapId.includes('lava') || mapId.startsWith('field_ch6')) return 'volcano';
        if (mapId === 'fountain_abyss_vault') return 'kinoko_vault';
        if (mapId.startsWith('abyss_ex_')) return 'abyss_sanctuary';
        if (mapId.includes('demon') || mapId.startsWith('field_ch7')) return 'demon_castle';
        return 'field';
    }

    function getBackdrop(theme) {
        if (bgCache[theme]) return bgCache[theme];
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const c = cv.getContext('2d');
        const horY = 235; // 地平線ライン

        if (theme === 'field') {
            // === 始まりの草原：爽やかな青空・入道雲・遠くのアルカディア城＆山脈・緑の草原と街道 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#1d6fd6');
            sky.addColorStop(0.55, '#59b2f5');
            sky.addColorStop(1, '#c5ecff');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);

            // 太陽の光輪
            const sun = c.createRadialGradient(780, 74, 8, 780, 74, 115);
            sun.addColorStop(0, 'rgba(255, 251, 214, 0.95)');
            sun.addColorStop(0.45, 'rgba(254, 240, 138, 0.35)');
            sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
            c.fillStyle = sun; c.fillRect(620, 0, 340, 210);

            // ふんわり入道雲
            const drawCloud = (cx, cy, sc) => {
                c.fillStyle = 'rgba(255, 255, 255, 0.90)';
                [[0,0,34],[28,-8,28],[-28,-4,24],[52,4,20],[-48,6,18]].forEach(([ox, oy, r]) => {
                    c.beginPath(); c.arc(cx + ox * sc, cy + oy * sc, r * sc, 0, Math.PI * 2); c.fill();
                });
                c.fillStyle = 'rgba(186, 230, 253, 0.55)';
                c.fillRect(cx - 56 * sc, cy + 10 * sc, 118 * sc, 8 * sc);
            };
            drawCloud(190, 96, 1.05);
            drawCloud(560, 78, 0.85);
            drawCloud(845, 118, 0.72);

            // 遠景の山並み
            c.fillStyle = '#5b8fb8';
            c.beginPath();
            c.moveTo(0, horY);
            c.lineTo(110, 152); c.lineTo(245, 204); c.lineTo(395, 128);
            c.lineTo(540, 198); c.lineTo(680, 140); c.lineTo(820, 192);
            c.lineTo(960, 156); c.lineTo(960, horY); c.closePath(); c.fill();
            // 雪の稜線ハイライト
            c.fillStyle = '#e0f2fe';
            [[395, 128, 34], [680, 140, 28], [110, 152, 24]].forEach(([mx, my, sz]) => {
                c.beginPath(); c.moveTo(mx, my); c.lineTo(mx - sz, my + sz * 0.7); c.lineTo(mx + sz * 0.8, my + sz * 0.65); c.closePath(); c.fill();
            });

            // 遠くに小さく見える王都アルカディア城のシルエット！
            c.fillStyle = '#476b94';
            c.fillRect(268, 178, 56, 36);
            c.fillRect(264, 168, 14, 14); c.fillRect(314, 168, 14, 14); c.fillRect(286, 156, 20, 26);
            c.fillStyle = '#2563eb';
            c.beginPath(); c.moveTo(283, 156); c.lineTo(296, 138); c.lineTo(309, 156); c.closePath(); c.fill();

            // 中景の緑の丘＆森ライン
            c.fillStyle = '#2f7a38';
            c.beginPath();
            c.moveTo(0, horY + 12);
            c.quadraticCurveTo(220, horY - 38, 480, horY - 12);
            c.quadraticCurveTo(730, horY - 42, 960, horY + 8);
            c.lineTo(960, horY + 25); c.lineTo(0, horY + 25); c.closePath(); c.fill();

            // 遠くの並木シルエット
            for (let x = 20; x < W; x += 44) {
                const ty = horY - 6 + Math.sin(x * 0.02) * 8;
                c.fillStyle = (x % 88 === 0) ? '#1f5e28' : '#286e31';
                c.beginPath(); c.arc(x, ty, 20, 0, Math.PI * 2); c.fill();
            }

            // バトル地面（手前へ向かって奥行きのある緑の草原）
            const grd = c.createLinearGradient(0, horY, 0, H);
            grd.addColorStop(0, '#58b048');
            grd.addColorStop(0.45, '#3f9238');
            grd.addColorStop(1, '#235e26');
            c.fillStyle = grd; c.fillRect(0, horY, W, H - horY);

            // 奥から手前へ広がる土の街道（遠近感！）
            const roadG = c.createLinearGradient(0, horY, 0, H);
            roadG.addColorStop(0, 'rgba(214, 180, 126, 0.78)');
            roadG.addColorStop(1, 'rgba(176, 134, 82, 0.92)');
            c.fillStyle = roadG;
            c.beginPath();
            c.moveTo(435, horY); c.lineTo(525, horY);
            c.lineTo(740, H); c.lineTo(220, H);
            c.closePath(); c.fill();

            // 草むら・野花のアクセント
            for (let i = 0; i < 48; i++) {
                const gx = (i * 113 + 37) % W;
                const gy = horY + 18 + ((i * 67) % 180);
                c.fillStyle = '#256124';
                c.fillRect(gx, gy, 4, 8); c.fillRect(gx + 5, gy - 2, 4, 10); c.fillRect(gx + 10, gy + 1, 4, 7);
                if (i % 6 === 0) {
                    c.fillStyle = i % 12 === 0 ? '#fef08a' : '#f472b6';
                    c.fillRect(gx + 4, gy - 4, 4, 4);
                }
            }
        } else if (theme === 'cave') {
            // === 試練の洞窟：深い岩窟・鍾乳石・揺らめく松明の照り返し・奥へ続く坑道 ===
            const bg = c.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#0c090e');
            bg.addColorStop(0.42, '#241b1c');
            bg.addColorStop(0.55, '#3a2d27');
            bg.addColorStop(1, '#1a1412');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);

            // 洞窟の奥の暗がりアーチ
            c.fillStyle = '#070508';
            c.beginPath(); c.ellipse(480, horY + 2, 165, 118, 0, Math.PI, 0); c.fill();

            // 岩壁のシルエット（左右）
            c.fillStyle = '#1b1414';
            c.beginPath(); c.moveTo(0, 0); c.lineTo(250, 0); c.lineTo(175, 115); c.lineTo(210, horY + 25); c.lineTo(0, horY + 60); c.closePath(); c.fill();
            c.beginPath(); c.moveTo(W, 0); c.lineTo(W - 250, 0); c.lineTo(W - 175, 115); c.lineTo(W - 210, horY + 25); c.lineTo(W, horY + 60); c.closePath(); c.fill();

            // 天井の鍾乳石
            c.fillStyle = '#151012';
            for (let x = 25; x < W; x += 62) {
                const len = 34 + ((x * 19) % 58);
                c.beginPath(); c.moveTo(x - 22, 0); c.lineTo(x + 22, 0); c.lineTo(x + ((x % 7) - 3), len); c.closePath(); c.fill();
            }

            // 岩の床（奥行きグラデーション＋亀裂・小石）
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#463932');
            fl.addColorStop(0.5, '#332924');
            fl.addColorStop(1, '#1c1614');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);

            // 左右の壁掛け松明＆温かいオレンジ光
            [175, 785].forEach((tx) => {
                const glow = c.createRadialGradient(tx, 178, 8, tx, 178, 125);
                glow.addColorStop(0, 'rgba(251, 146, 60, 0.50)');
                glow.addColorStop(0.5, 'rgba(234, 88, 12, 0.18)');
                glow.addColorStop(1, 'rgba(0,0,0,0)');
                c.fillStyle = glow; c.fillRect(tx - 130, 48, 260, 260);
                c.fillStyle = '#78350f'; c.fillRect(tx - 5, 184, 10, 32);
                c.fillStyle = '#f97316'; c.beginPath(); c.arc(tx, 178, 11, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#fef08a'; c.beginPath(); c.arc(tx, 176, 5.5, 0, Math.PI * 2); c.fill();
            });

            // 地面のゴツゴツした岩
            for (let i = 0; i < 28; i++) {
                const rx = (i * 137 + 41) % W;
                const ry = horY + 14 + ((i * 53) % 165);
                c.fillStyle = '#5c4d44';
                c.fillRect(rx, ry, 18 + (i % 14), 6);
                c.fillStyle = '#241c18';
                c.fillRect(rx + 2, ry + 5, 16 + (i % 12), 3);
            }
        } else if (theme === 'altar') {
            // === 聖印の祭壇（B2F・ボス戦）：神秘の古代神殿・石柱・輝く魔法陣 ===
            const bg = c.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#070b1e');
            bg.addColorStop(0.45, '#172554');
            bg.addColorStop(0.52, '#1e293b');
            bg.addColorStop(1, '#090d1a');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);

            // 天井から差し込む神秘の光柱
            const beam = c.createLinearGradient(480, 0, 480, 340);
            beam.addColorStop(0, 'rgba(254, 240, 138, 0.30)');
            beam.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)');
            beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
            c.fillStyle = beam;
            c.beginPath(); c.moveTo(395, 0); c.lineTo(565, 0); c.lineTo(660, 355); c.lineTo(300, 355); c.closePath(); c.fill();

            // 古代石柱×4
            [110, 260, 700, 850].forEach((px, idx) => {
                const pw = idx === 0 || idx === 3 ? 52 : 38;
                c.fillStyle = '#1e293b'; c.fillRect(px - pw * 0.5, 0, pw, horY + 26);
                c.fillStyle = '#334155'; c.fillRect(px - pw * 0.5 + 6, 0, pw * 0.35, horY + 26);
                c.fillStyle = '#475569'; c.fillRect(px - pw * 0.6, horY + 12, pw * 1.2, 16);
            });

            // 祭壇の石床
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#334155');
            fl.addColorStop(1, '#0f172a');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);

            // 床に刻まれた『太陽の聖印』魔法陣
            c.save();
            c.translate(480, 318);
            c.scale(1, 0.34);
            c.strokeStyle = 'rgba(250, 204, 21, 0.55)'; c.lineWidth = 6;
            c.beginPath(); c.arc(0, 0, 195, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(56, 189, 248, 0.55)'; c.lineWidth = 3;
            c.beginPath(); c.arc(0, 0, 150, 0, Math.PI * 2); c.stroke();
            for (let a = 0; a < 8; a++) {
                const ang = (a * Math.PI) / 4;
                c.beginPath(); c.moveTo(Math.cos(ang) * 150, Math.sin(ang) * 150);
                c.lineTo(Math.cos(ang) * 195, Math.sin(ang) * 195); c.stroke();
            }
            c.restore();
        } else if (theme === 'mist_forest') {
            // === 霧の樹海：深い森と立ち込める銀霧 ===
            const bg = c.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#17292e'); bg.addColorStop(0.45, '#3b5c63'); bg.addColorStop(0.55, '#274534'); bg.addColorStop(1, '#12241a');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);
            for (let x = 25; x < W; x += 72) {
                c.fillStyle = '#182b24'; c.fillRect(x, 0, 26 + (x % 15), horY + 18);
                c.fillStyle = '#244235'; c.beginPath(); c.arc(x + 14, 70 + (x % 40), 58, 0, Math.PI * 2); c.fill();
            }
            const fog = c.createLinearGradient(0, 140, 0, 310);
            fog.addColorStop(0, 'rgba(203, 213, 225, 0)'); fog.addColorStop(0.5, 'rgba(203, 213, 225, 0.34)'); fog.addColorStop(1, 'rgba(203, 213, 225, 0)');
            c.fillStyle = fog; c.fillRect(0, 140, W, 170);
        } else if (theme === 'sea') {
            // === 水没の古神殿：蒼い海中光・珊瑚の石柱・神秘の水面 ===
            const bg = c.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#082f49'); bg.addColorStop(0.45, '#0369a1'); bg.addColorStop(0.52, '#0c4a6e'); bg.addColorStop(1, '#081b2e');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);
            [220, 480, 740].forEach((bx) => {
                const bm = c.createLinearGradient(bx, 0, bx, 320);
                bm.addColorStop(0, 'rgba(186, 230, 253, 0.34)'); bm.addColorStop(1, 'rgba(56, 189, 248, 0)');
                c.fillStyle = bm; c.beginPath(); c.moveTo(bx - 35, 0); c.lineTo(bx + 35, 0); c.lineTo(bx + 90, 320); c.lineTo(bx - 90, 320); c.closePath(); c.fill();
            });
            [110, 850].forEach((px) => {
                c.fillStyle = '#164e63'; c.fillRect(px - 28, 0, 56, horY + 35);
                c.fillStyle = '#f43f5e'; c.beginPath(); c.arc(px + (px < 400 ? 28 : -28), horY - 10, 22, 0, Math.PI * 2); c.fill();
            });
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#1e5c82'); fl.addColorStop(1, '#0b253a');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
        } else if (theme === 'desert') {
            // === 熱砂の砂漠：灼熱の空・黄金の砂丘・遠くのピラミッド ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#c2410c'); sky.addColorStop(0.55, '#f59e0b'); sky.addColorStop(1, '#fef08a');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            const sun = c.createRadialGradient(740, 86, 14, 740, 86, 110);
            sun.addColorStop(0, '#ffffff'); sun.addColorStop(0.4, 'rgba(254,240,138,0.65)'); sun.addColorStop(1, 'rgba(245,158,11,0)');
            c.fillStyle = sun; c.fillRect(600, 0, 300, 220);
            c.fillStyle = '#b45309';
            c.beginPath(); c.moveTo(150, horY); c.lineTo(255, 136); c.lineTo(360, horY); c.closePath(); c.fill();
            c.fillStyle = '#d97706';
            c.beginPath(); c.moveTo(255, 136); c.lineTo(360, horY); c.lineTo(280, horY); c.closePath(); c.fill();
            c.fillStyle = '#92400e';
            c.beginPath(); c.moveTo(310, horY); c.lineTo(385, 168); c.lineTo(460, horY); c.closePath(); c.fill();
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#eab364'); fl.addColorStop(0.5, '#d69747'); fl.addColorStop(1, '#9a6326');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
        } else if (theme === 'pyramid') {
            // === 盗賊王のピラミッド内部：黄金砂岩の石室・壁画・揺らめく篝火 ===
            const bg = c.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#1c1005'); bg.addColorStop(0.48, '#543514'); bg.addColorStop(0.55, '#6e491e'); bg.addColorStop(1, '#2b1b0a');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);
            c.strokeStyle = 'rgba(250, 204, 21, 0.24)'; c.lineWidth = 3;
            for (let x = 80; x < W; x += 120) {
                c.strokeRect(x, 42, 76, 152);
                c.fillStyle = 'rgba(250, 204, 21, 0.16)'; c.fillRect(x + 14, 72, 48, 12); c.fillRect(x + 26, 108, 24, 38);
            }
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#855a27'); fl.addColorStop(1, '#3d260f');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            [160, 800].forEach((tx) => {
                const gl = c.createRadialGradient(tx, 178, 8, tx, 178, 110);
                gl.addColorStop(0, 'rgba(253, 224, 71, 0.55)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
                c.fillStyle = gl; c.fillRect(tx - 110, 68, 220, 220);
                c.fillStyle = '#f97316'; c.beginPath(); c.arc(tx, 178, 12, 0, Math.PI * 2); c.fill();
            });
        } else if (theme === 'snow') {
            // === 白銀の雪原＆凍てつく古城：オーロラの夜空・氷結晶の山脈・雪原 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#09142b'); sky.addColorStop(0.5, '#1e3a6e'); sky.addColorStop(1, '#7dd3fc');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            // 幻想オーロラリボン
            const aur = c.createLinearGradient(120, 20, 820, 140);
            aur.addColorStop(0, 'rgba(56, 189, 248, 0)'); aur.addColorStop(0.35, 'rgba(74, 222, 128, 0.36)');
            aur.addColorStop(0.65, 'rgba(168, 85, 247, 0.30)'); aur.addColorStop(1, 'rgba(56, 189, 248, 0)');
            c.fillStyle = aur;
            c.beginPath(); c.moveTo(80, 95); c.quadraticCurveTo(360, 18, 620, 85); c.quadraticCurveTo(790, 118, 910, 42);
            c.lineTo(910, 118); c.quadraticCurveTo(760, 168, 590, 125); c.quadraticCurveTo(330, 72, 80, 150); c.closePath(); c.fill();
            // 雪山＆氷城シルエット
            c.fillStyle = '#3b6ea5';
            c.beginPath(); c.moveTo(0, horY); c.lineTo(140, 118); c.lineTo(290, 195); c.lineTo(480, 108); c.lineTo(660, 188); c.lineTo(820, 122); c.lineTo(960, horY); c.closePath(); c.fill();
            c.fillStyle = '#e0f2fe';
            [[140,118,36],[480,108,44],[820,122,38]].forEach(([mx,my,s]) => {
                c.beginPath(); c.moveTo(mx, my); c.lineTo(mx - s, my + s * 0.72); c.lineTo(mx + s, my + s * 0.72); c.closePath(); c.fill();
            });
            // 雪原地面
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#e0f2fe'); fl.addColorStop(0.55, '#bae6fd'); fl.addColorStop(1, '#60a5fa');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
        } else if (theme === 'ruins') {
            // === 古代遺跡＆眠れる星屑の塔：星空の回廊・浮遊クリスタル・黄金ルーン床 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#070416'); sky.addColorStop(0.55, '#1e1b4b'); sky.addColorStop(1, '#312e81');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            for (let i = 0; i < 42; i++) {
                c.fillStyle = i % 3 === 0 ? '#fef08a' : '#bae6fd';
                c.fillRect((i * 197 + 23) % W, (i * 89 + 11) % (horY - 20), i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
            }
            // 古代石柱＆光るルーン
            [130, 310, 650, 830].forEach((px) => {
                c.fillStyle = '#1e293b'; c.fillRect(px - 22, 24, 44, horY + 12);
                c.fillStyle = 'rgba(56, 189, 248, 0.55)'; c.fillRect(px - 4, 54, 8, 120);
            });
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#334155'); fl.addColorStop(0.55, '#1e293b'); fl.addColorStop(1, '#0f172a');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            c.save(); c.translate(480, 322); c.scale(1, 0.32);
            c.strokeStyle = 'rgba(125, 211, 252, 0.55)'; c.lineWidth = 5;
            c.beginPath(); c.arc(0, 0, 185, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(250, 204, 21, 0.45)'; c.lineWidth = 3;
            c.beginPath(); c.arc(0, 0, 130, 0, Math.PI * 2); c.stroke();
            c.restore();
        } else if (theme === 'volcano') {
            // === 灼熱の熔岩洞・鍛冶里バルカン：紅蓮の噴火空・溶岩の川・黒曜石の大地 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#140406'); sky.addColorStop(0.55, '#450a0a'); sky.addColorStop(1, '#9a3412');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            // 遠景の火山峰＆噴火グロー
            const glow = c.createRadialGradient(480, horY, 16, 480, horY, 260);
            glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
            glow.addColorStop(0.45, 'rgba(234, 88, 12, 0.35)');
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = glow; c.fillRect(0, 0, W, horY);
            c.fillStyle = '#1c0f13';
            c.beginPath(); c.moveTo(0, horY); c.lineTo(150, 75); c.lineTo(310, horY); c.closePath(); c.fill();
            c.beginPath(); c.moveTo(640, horY); c.lineTo(800, 62); c.lineTo(960, horY); c.closePath(); c.fill();
            // 地平の溶岩川
            const lv = c.createLinearGradient(0, horY - 14, 0, horY + 18);
            lv.addColorStop(0, '#ef4444'); lv.addColorStop(0.5, '#facc15'); lv.addColorStop(1, '#b91c1c');
            c.fillStyle = lv; c.fillRect(0, horY - 8, W, 22);
            // 黒曜石のバトル床＋溶岩の亀裂
            const fl = c.createLinearGradient(0, horY + 12, 0, H);
            fl.addColorStop(0, '#3b241c'); fl.addColorStop(0.5, '#271714'); fl.addColorStop(1, '#140c0a');
            c.fillStyle = fl; c.fillRect(0, horY + 12, W, H - horY);
            c.strokeStyle = 'rgba(249, 115, 22, 0.45)'; c.lineWidth = 3;
            c.beginPath(); c.moveTo(140, 290); c.lineTo(290, 325); c.lineTo(410, 360); c.stroke();
            c.beginPath(); c.moveTo(820, 285); c.lineTo(660, 330); c.lineTo(540, 365); c.stroke();
        } else if (theme === 'demon_castle') {
            // === 漆黒の魔王城：境界の紅月・紫雷の虚空・黒曜の玉座と深紅の絨毯 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#04010a'); sky.addColorStop(0.5, '#1a0633'); sky.addColorStop(1, '#580a2a');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            // 境界の紅い大月＆オーラ
            const moonG = c.createRadialGradient(480, 96, 18, 480, 96, 165);
            moonG.addColorStop(0, 'rgba(254, 202, 202, 0.85)');
            moonG.addColorStop(0.32, 'rgba(225, 29, 72, 0.55)');
            moonG.addColorStop(0.68, 'rgba(147, 51, 234, 0.24)');
            moonG.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = moonG; c.beginPath(); c.arc(480, 96, 165, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#fecdd3'; c.beginPath(); c.arc(480, 96, 36, 0, Math.PI * 2); c.fill();
            // 漆黒のゴシック石柱
            [95, 255, 705, 865].forEach((px) => {
                c.fillStyle = '#140921'; c.fillRect(px - 22, 10, 44, horY + 18);
                c.strokeStyle = 'rgba(168, 85, 247, 0.5)'; c.lineWidth = 2; c.strokeRect(px - 22, 10, 44, horY + 18);
                c.fillStyle = 'rgba(244, 63, 94, 0.55)'; c.fillRect(px - 3, 44, 6, 128);
            });
            // 黒曜石床＆中央深紅カーペット
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#2e1d47'); fl.addColorStop(0.55, '#1a102b'); fl.addColorStop(1, '#090412');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            c.fillStyle = 'rgba(153, 27, 27, 0.72)';
            c.beginPath(); c.moveTo(395, horY); c.lineTo(565, horY); c.lineTo(660, H); c.lineTo(300, H); c.closePath(); c.fill();
            c.strokeStyle = '#f59e0b'; c.lineWidth = 3;
            c.beginPath(); c.moveTo(398, horY); c.lineTo(306, H); c.moveTo(562, horY); c.lineTo(654, H); c.stroke();
        } else if (theme === 'frost_palace') {
            // === 零度の蒼鏡宮：オーロラが揺らめく極北の鏡面結晶神殿 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#020617'); sky.addColorStop(0.45, '#0c2444'); sky.addColorStop(1, '#164e63');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            const aur = c.createLinearGradient(120, 20, 840, 175);
            aur.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
            aur.addColorStop(0.3, 'rgba(45, 212, 191, 0.36)');
            aur.addColorStop(0.6, 'rgba(129, 140, 248, 0.32)');
            aur.addColorStop(0.85, 'rgba(232, 121, 249, 0.22)');
            aur.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
            c.fillStyle = aur;
            c.beginPath(); c.moveTo(0, 125); c.quadraticCurveTo(260, 28, 490, 95); c.quadraticCurveTo(740, 155, 960, 52); c.lineTo(960, 130); c.quadraticCurveTo(720, 195, 480, 145); c.quadraticCurveTo(240, 88, 0, 175); c.closePath(); c.fill();
            [110, 275, 685, 850].forEach((px) => {
                const pg = c.createLinearGradient(px - 22, 0, px + 22, 0);
                pg.addColorStop(0, '#0e3a5c'); pg.addColorStop(0.5, '#7dd3fc'); pg.addColorStop(1, '#0c2444');
                c.fillStyle = pg; c.fillRect(px - 20, 14, 40, horY + 14);
                c.strokeStyle = 'rgba(224, 242, 254, 0.65)'; c.lineWidth = 2; c.strokeRect(px - 20, 14, 40, horY + 14);
            });
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#1e3a5f'); fl.addColorStop(0.5, '#0f2942'); fl.addColorStop(1, '#061326');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            c.save(); c.translate(480, 326); c.scale(1, 0.30);
            c.strokeStyle = 'rgba(186, 230, 253, 0.55)'; c.lineWidth = 4;
            c.beginPath(); c.arc(0, 0, 200, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(253, 224, 71, 0.38)'; c.lineWidth = 2.5;
            c.beginPath(); c.arc(0, 0, 142, 0, Math.PI * 2); c.stroke();
            c.restore();
        } else if (theme === 'astral_ark') {
            // === 虚空の星暦神殿：銀河渦巻く深宇宙・黄金の天球儀・星紋大理石の祭壇 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#040212'); sky.addColorStop(0.5, '#190b38'); sky.addColorStop(1, '#2e1065');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            // 銀河ネビュラの帯
            const neb = c.createRadialGradient(480, 128, 18, 480, 128, 280);
            neb.addColorStop(0, 'rgba(253, 224, 71, 0.26)');
            neb.addColorStop(0.38, 'rgba(139, 92, 246, 0.30)');
            neb.addColorStop(0.72, 'rgba(56, 189, 248, 0.16)');
            neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = neb; c.fillRect(0, 0, W, horY);
            // 巨大黄金アストロラーベ天球輪
            c.save(); c.translate(480, 130);
            c.strokeStyle = 'rgba(250, 204, 21, 0.42)'; c.lineWidth = 3;
            c.beginPath(); c.arc(0, 0, 120, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(167, 139, 250, 0.35)'; c.lineWidth = 2;
            c.beginPath(); c.arc(0, 0, 92, 0, Math.PI * 2); c.stroke();
            for (let k = 0; k < 12; k++) {
                const a = (Math.PI * 2 * k) / 12;
                c.beginPath(); c.moveTo(Math.cos(a) * 92, Math.sin(a) * 92); c.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); c.stroke();
            }
            c.restore();
            // 宇宙星粒
            for (let s = 0; s < 48; s++) {
                const sx = (s * 173 + 31) % W, sy = (s * 79 + 13) % (horY - 10);
                c.fillStyle = s % 4 === 0 ? '#fef08a' : (s % 3 === 0 ? '#67e8f9' : '#e2e8f0');
                c.fillRect(sx, sy, s % 5 === 0 ? 3 : 2, s % 5 === 0 ? 3 : 2);
            }
            // 星暦の祭壇フロア
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#1e1640'); fl.addColorStop(0.5, '#120c2b'); fl.addColorStop(1, '#060314');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            c.save(); c.translate(480, 326); c.scale(1, 0.30);
            c.strokeStyle = 'rgba(250, 204, 21, 0.55)'; c.lineWidth = 4;
            c.beginPath(); c.arc(0, 0, 210, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(52, 211, 153, 0.40)'; c.lineWidth = 2.5;
            c.beginPath(); c.arc(0, 0, 150, 0, Math.PI * 2); c.stroke();
            c.restore();
        } else if (theme === 'crimson_forge') {
            // === 紅蓮の鍛冶神殿：原初の溶鉱炉・垂れ下がる赤熱の鎖・燃え上がる黒曜の神殿 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#140404'); sky.addColorStop(0.5, '#450a0a'); sky.addColorStop(1, '#9a3412');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            // 中央奥の巨大溶鉱炉の輝き
            const furn = c.createRadialGradient(480, horY - 24, 18, 480, horY - 24, 240);
            furn.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
            furn.addColorStop(0.35, 'rgba(249, 115, 22, 0.48)');
            furn.addColorStop(0.75, 'rgba(185, 28, 28, 0.25)');
            furn.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = furn; c.fillRect(0, 0, W, horY);
            // 黒曜の鍛冶柱と赤熱の鎖
            [115, 290, 670, 845].forEach((px) => {
                c.fillStyle = '#1c0b0b'; c.fillRect(px - 22, 0, 44, horY + 12);
                c.strokeStyle = '#ea580c'; c.lineWidth = 2; c.strokeRect(px - 22, 0, 44, horY + 12);
                c.fillStyle = '#f97316'; c.fillRect(px - 4, 28, 8, horY - 40);
            });
            // 鍛冶神殿の鉄床フロア＋溶岩の溝
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#3b1510'); fl.addColorStop(0.5, '#240b08'); fl.addColorStop(1, '#120504');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            c.save(); c.translate(480, 326); c.scale(1, 0.30);
            c.strokeStyle = 'rgba(251, 146, 60, 0.62)'; c.lineWidth = 5;
            c.beginPath(); c.arc(0, 0, 210, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(254, 240, 138, 0.45)'; c.lineWidth = 2.5;
            c.beginPath(); c.arc(0, 0, 145, 0, Math.PI * 2); c.stroke();
            c.restore();
        } else if (theme === 'abyss_sanctuary') {
            // === 終焉の境界聖域：裂け目の巨大ブラックホール・紅紫の次元稲妻・浮遊する黒曜断片 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#03010a'); sky.addColorStop(0.5, '#1c0633'); sky.addColorStop(1, '#3b0764');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            // 中央の巨大次元裂け目（黒蝕ボルテックス）
            const bh = c.createRadialGradient(480, 126, 22, 480, 126, 230);
            bh.addColorStop(0, '#000000');
            bh.addColorStop(0.24, '#090212');
            bh.addColorStop(0.36, 'rgba(244, 63, 94, 0.72)');
            bh.addColorStop(0.55, 'rgba(192, 38, 211, 0.40)');
            bh.addColorStop(0.82, 'rgba(88, 28, 135, 0.18)');
            bh.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = bh; c.fillRect(0, 0, W, horY);
            // 裂け目の外周リング
            c.save(); c.translate(480, 126);
            c.strokeStyle = 'rgba(251, 113, 133, 0.55)'; c.lineWidth = 3;
            c.beginPath(); c.ellipse(0, 0, 155, 58, -0.18, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(232, 121, 249, 0.45)'; c.lineWidth = 2;
            c.beginPath(); c.ellipse(0, 0, 128, 42, 0.22, 0, Math.PI * 2); c.stroke();
            c.restore();
            // 境界聖域の黒曜星床
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#220b3b'); fl.addColorStop(0.5, '#120521'); fl.addColorStop(1, '#05010d');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            c.save(); c.translate(480, 326); c.scale(1, 0.30);
            c.strokeStyle = 'rgba(232, 121, 249, 0.58)'; c.lineWidth = 4.5;
            c.beginPath(); c.arc(0, 0, 214, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(251, 113, 133, 0.45)'; c.lineWidth = 2.5;
            c.beginPath(); c.arc(0, 0, 148, 0, Math.PI * 2); c.stroke();
            c.restore();
        } else if (theme === 'kinoko_vault') {
            // === 腐蝕の菌糸宝庫：陥没した噴水から降り注ぐ一筋の陽光・毒キノコ巨菌糸・黄金の山 ===
            const sky = c.createLinearGradient(0, 0, 0, horY);
            sky.addColorStop(0, '#090e08'); sky.addColorStop(0.5, '#1e162e'); sky.addColorStop(1, '#26381c');
            c.fillStyle = sky; c.fillRect(0, 0, W, horY);
            const beam = c.createLinearGradient(480, 0, 480, H);
            beam.addColorStop(0, 'rgba(254, 249, 195, 0.50)');
            beam.addColorStop(0.55, 'rgba(190, 242, 100, 0.24)');
            beam.addColorStop(1, 'rgba(168, 85, 247, 0.05)');
            c.fillStyle = beam;
            c.beginPath(); c.moveTo(410, 0); c.lineTo(550, 0); c.lineTo(680, H); c.lineTo(280, H); c.closePath(); c.fill();
            [[130, horY - 10, 62, '#a855f7'], [240, horY - 5, 42, '#84cc16'], [730, horY - 8, 54, '#ec4899'], [845, horY - 12, 66, '#a855f7']].forEach(([mx, my, mr, col]) => {
                c.fillStyle = '#3f2e22'; c.fillRect(mx - 10, my - mr * 0.5, 20, mr * 0.6);
                c.fillStyle = col; c.beginPath(); c.arc(mx, my - mr * 0.45, mr * 0.65, Math.PI, 0); c.closePath(); c.fill();
            });
            const fl = c.createLinearGradient(0, horY, 0, H);
            fl.addColorStop(0, '#2e3824'); fl.addColorStop(0.5, '#1b2216'); fl.addColorStop(1, '#0c100a');
            c.fillStyle = fl; c.fillRect(0, horY, W, H - horY);
            c.save(); c.translate(480, 326); c.scale(1, 0.30);
            c.strokeStyle = 'rgba(163, 230, 53, 0.58)'; c.lineWidth = 4.5;
            c.beginPath(); c.arc(0, 0, 214, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(232, 121, 249, 0.45)'; c.lineWidth = 2.5;
            c.beginPath(); c.arc(0, 0, 152, 0, Math.PI * 2); c.stroke();
            c.restore();
        } else {
            // 汎用ファンタジー石床（城・将来エリア用）
            const bg = c.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#120820'); bg.addColorStop(0.5, '#2e1640'); bg.addColorStop(1, '#100a18');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);
            c.fillStyle = '#271e36'; c.fillRect(0, horY, W, H - horY);
        }

        // 地面と空の境界にほんのり霧をかけて立体感を出す
        const mist = c.createLinearGradient(0, horY - 18, 0, horY + 26);
        mist.addColorStop(0, 'rgba(255,255,255,0)');
        mist.addColorStop(0.5, theme === 'field' ? 'rgba(224,242,254,0.22)' : 'rgba(15,23,42,0.28)');
        mist.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = mist; c.fillRect(0, horY - 18, W, 44);

        bgCache[theme] = cv;
        return cv;
    }

    // =========================================================================
    // 2. モンスターの自然な立ち位置レイアウト（カード整列ではなく戦場フォーメーション！）
    // =========================================================================
    function layoutEnemies(enemies) {
        bfx.enemyVis = [];
        const n = enemies.length;
        enemies.forEach((e, i) => {
            let cx, footY, maxH;
            if (e.isBoss || n === 1) {
                cx = W * 0.5;
                footY = e.isBoss ? 344 : 334;
                maxH = e.isBoss ? 225 : 168;
            } else if (n === 2) {
                cx = i === 0 ? W * 0.34 : W * 0.66;
                footY = i === 0 ? 326 : 340;
                maxH = 160;
            } else {
                const xs = [W * 0.25, W * 0.50, W * 0.75];
                const ys = [322, 344, 326];
                cx = xs[i % 3];
                footY = ys[i % 3];
                maxH = 148;
            }
            bfx.enemyVis.push({
                uid: e.uid, cx, footY, maxH,
                hitTimer: 0, hitColor: '#ffffff',
                lungeTimer: 0,
                dieTimer: 0, deadDissolved: false,
                bobPhase: i * 1.9
            });
        });
    }

    function getEnemyVis(uid) {
        return bfx.enemyVis.find((v) => v.uid === uid) || bfx.enemyVis[0] || { cx: W * 0.5, footY: 330, maxH: 160 };
    }

    // =========================================================================
    // 3. ヒット＆魔法エフェクト・パーティクル・ポップアップ数値生成！
    // =========================================================================
    function spawnParticles(x, y, color, count, speed, grav = 0.22) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (0.35 + Math.random() * 0.9) * speed;
            bfx.particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.5,
                r: 2.5 + Math.random() * 4.5,
                color,
                life: 20 + Math.floor(Math.random() * 18),
                maxLife: 38,
                grav
            });
        }
    }

    function addPopup(x, y, text, color, scale = 1.0, sub = '') {
        bfx.popups.push({
            x, y, vy: -2.9, text: String(text), sub, color, scale,
            life: 48, maxLife: 48
        });
    }

    function triggerShake(mag = 10, frames = 14) {
        bfx.shakeMag = Math.max(bfx.shakeMag, mag);
        bfx.shakeTime = Math.max(bfx.shakeTime, frames);
    }

    function triggerFlash(color = '#ffffff', frames = 10) {
        bfx.flashColor = color;
        bfx.flashTime = frames;
        bfx.flashMax = frames;
    }

    // =========================================================================
    // 4. 60FPS リアルタイム描画（背景＋モンスター＋エフェクト＋ダメージ数値）
    // =========================================================================
    function render() {
        if (!bfx.active || !bfx.ctx || !bfx.battleRef) return;
        const c = bfx.ctx;
        const battle = bfx.battleRef;
        const state = bfx.stateRef;
        bfx.frame++;

        let sx = 0, sy = 0;
        if (bfx.shakeTime > 0) {
            bfx.shakeTime--;
            const decay = bfx.shakeTime / 14;
            sx = Math.round((Math.random() - 0.5) * 2 * bfx.shakeMag * Math.min(1, decay + 0.2));
            sy = Math.round((Math.random() - 0.5) * 2 * bfx.shakeMag * Math.min(1, decay + 0.2));
            if (bfx.shakeTime <= 0) bfx.shakeMag = 0;
        }

        c.save();
        c.fillStyle = '#050814';
        c.fillRect(0, 0, W, H);
        c.translate(sx, sy);

        // 1) エリア別イラスト背景
        const bg = getBackdrop(bfx.theme);
        c.drawImage(bg, 0, 0);

        // 環境アニメーション（草原の舞う風びら／洞窟の松明ゆらぎ／祭壇の昇る聖光）
        if (bfx.theme === 'kinoko_vault') {
            for (let i = 0; i < 32; i++) {
                const sxF = ((i * 109 + Math.sin(bfx.frame * 0.03 + i) * 34) % W + W) % W;
                const syF = ((i * 61 - bfx.frame * (0.7 + (i % 3) * 0.25)) % (H - 60) + (H - 60)) % (H - 60);
                c.fillStyle = i % 3 === 0 ? 'rgba(190, 242, 100, 0.85)' : (i % 2 === 0 ? 'rgba(232, 121, 249, 0.80)' : 'rgba(251, 113, 133, 0.72)');
                c.beginPath(); c.arc(sxF, syF, i % 4 === 0 ? 3.2 : 2.0, 0, Math.PI * 2); c.fill();
            }
        } else if (bfx.theme === 'abyss_sanctuary') {
            for (let i = 0; i < 28; i++) {
                const sxF = ((i * 119 + Math.cos(bfx.frame * 0.03 + i) * 32) % W + W) % W;
                const syF = ((i * 73 - bfx.frame * (0.9 + (i % 3) * 0.35)) % (H - 70) + (H - 70)) % (H - 70);
                c.fillStyle = i % 3 === 0 ? 'rgba(244, 63, 94, 0.82)' : (i % 3 === 1 ? 'rgba(232, 121, 249, 0.82)' : 'rgba(253, 224, 71, 0.78)');
                c.beginPath(); c.arc(sxF, syF, i % 4 === 0 ? 2.8 : 1.8, 0, Math.PI * 2); c.fill();
            }
        } else if (bfx.theme === 'crimson_forge') {
            for (let i = 0; i < 28; i++) {
                const sxF = ((i * 107 + Math.sin(bfx.frame * 0.04 + i) * 24) % W + W) % W;
                const syF = ((i * 67 - bfx.frame * (1.1 + (i % 3) * 0.4)) % (H - 70) + (H - 70)) % (H - 70);
                c.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.85)' : (i % 2 === 0 ? 'rgba(249, 115, 22, 0.80)' : 'rgba(239, 68, 68, 0.72)');
                c.beginPath(); c.arc(sxF, syF, i % 4 === 0 ? 2.8 : 1.8, 0, Math.PI * 2); c.fill();
            }
        } else if (bfx.theme === 'astral_ark') {
            for (let i = 0; i < 24; i++) {
                const sxF = ((i * 113 + bfx.frame * 0.55) % W);
                const syF = ((i * 71 - bfx.frame * (0.65 + (i % 3) * 0.25)) % (H - 80) + (H - 80)) % (H - 80);
                c.fillStyle = i % 3 === 0 ? 'rgba(253, 224, 71, 0.80)' : (i % 3 === 1 ? 'rgba(167, 139, 250, 0.78)' : 'rgba(103, 232, 249, 0.75)');
                c.beginPath(); c.arc(sxF, syF, i % 4 === 0 ? 2.5 : 1.7, 0, Math.PI * 2); c.fill();
            }
        } else if (bfx.theme === 'snow' || bfx.theme === 'frost_palace') {
            for (let i = 0; i < 24; i++) {
                const sxF = ((i * 97 + bfx.frame * (0.8 + (i % 3) * 0.4)) % W);
                const syF = ((i * 53 + bfx.frame * (1.2 + (i % 4) * 0.35)) % (H - 80));
                c.fillStyle = 'rgba(255,255,255,0.75)';
                c.beginPath(); c.arc(sxF, syF, 2 + (i % 2), 0, Math.PI * 2); c.fill();
            }
        } else if (bfx.theme === 'ruins') {
            for (let i = 0; i < 16; i++) {
                const ph = (i * 0.17 + bfx.frame * 0.008) % 1;
                const px = 120 + ((i * 151) % 720);
                const py = 360 - ph * 330;
                c.fillStyle = i % 2 === 0 ? 'rgba(253,224,71,0.65)' : 'rgba(125,211,252,0.65)';
                c.fillRect(px, py, 3, 3);
            }
        } else if (bfx.theme === 'sea') {
            for (let i = 0; i < 14; i++) {
                const ph = (i * 0.23 + bfx.frame * 0.010) % 1;
                const px = 90 + ((i * 173) % 780) + Math.sin(bfx.frame * 0.05 + i) * 10;
                const py = 360 - ph * 340;
                c.strokeStyle = 'rgba(186, 230, 253, 0.55)'; c.lineWidth = 1.5;
                c.beginPath(); c.arc(px, py, 2.5 + (i % 4), 0, Math.PI * 2); c.stroke();
            }
        } else if (bfx.theme === 'altar') {
            for (let i = 0; i < 12; i++) {
                const ph = (i * 0.19 + bfx.frame * 0.008) % 1;
                const px = 290 + Math.sin(i * 4.3 + bfx.frame * 0.03) * 190 + 190;
                const py = 350 - ph * 290;
                c.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.55)' : 'rgba(125, 211, 252, 0.50)';
                c.beginPath(); c.arc(px, py, 2.5 + (1 - ph) * 2, 0, Math.PI * 2); c.fill();
            }
        } else if (bfx.theme === 'volcano') {
            const flk = 0.08 + Math.sin(bfx.frame * 0.22) * 0.05;
            c.fillStyle = `rgba(239, 68, 68, ${flk.toFixed(3)})`;
            c.fillRect(0, 0, W, H);
            for (let i = 0; i < 22; i++) {
                const ph = (i * 0.13 + bfx.frame * 0.012) % 1;
                const px = 40 + ((i * 179) % 880) + Math.sin(bfx.frame * 0.08 + i) * 18;
                const py = 370 - ph * 350;
                c.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(249, 115, 22, 0.80)';
                c.beginPath(); c.arc(px, py, 1.8 + (1 - ph) * 2.2, 0, Math.PI * 2); c.fill();
            }
        } else if (bfx.theme === 'cave') {
            const flk = 0.06 + Math.sin(bfx.frame * 0.24) * 0.04;
            c.fillStyle = `rgba(251, 146, 60, ${flk.toFixed(3)})`;
            c.fillRect(0, 0, W, H);
        }

        // ★漆黒の魔王城＆ラスボス『ヴァルゴス』専用：境界の闇オーラ＆紫紅の落雷フラッシュ！
        const hasVargos1 = battle.enemies.some((en) => en.hp > 0 && en.sp === 'vargos1');
        const hasVargos2 = battle.enemies.some((en) => en.hp > 0 && en.sp === 'vargos2');
        if (bfx.theme === 'demon_castle' || hasVargos1 || hasVargos2) {
            for (let di = 0; di < (hasVargos2 ? 28 : 16); di++) {
                const ph = (di * 0.14 + bfx.frame * (hasVargos2 ? 0.015 : 0.009)) % 1;
                const dx = 60 + ((di * 167) % 840) + Math.sin(bfx.frame * 0.06 + di) * 22;
                const dy = 370 - ph * 355;
                c.fillStyle = di % 2 === 0 ? 'rgba(244, 63, 94, 0.72)' : 'rgba(192, 132, 252, 0.70)';
                c.beginPath(); c.arc(dx, dy, hasVargos2 ? 2.8 : 2.0, 0, Math.PI * 2); c.fill();
            }
            if (hasVargos2 && (bfx.frame % 95 === 0 || bfx.frame % 95 === 2)) {
                c.fillStyle = 'rgba(244, 63, 94, 0.18)';
                c.fillRect(0, 0, W, H);
            }
        }

        // ★星穹の守護者アストラル専用：星雲オーラ＆降注ぐ星屑演出（鉄甲ガーディアンとの明確な差別化！）
        const hasAstralBoss = battle.enemies.some((en) => en.hp > 0 && en.sp === 'astral_guardian');
        if (hasAstralBoss) {
            const neb = c.createRadialGradient(W * 0.5, H * 0.42, 30, W * 0.5, H * 0.42, 360);
            neb.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
            neb.addColorStop(0.45, 'rgba(139, 92, 246, 0.16)');
            neb.addColorStop(1, 'rgba(15, 23, 42, 0)');
            c.fillStyle = neb;
            c.fillRect(0, 0, W, H);
            for (let si = 0; si < 26; si++) {
                const ang = bfx.frame * 0.014 + si * 0.52;
                const rad = 70 + ((si * 41) % 240);
                const sxA = W * 0.5 + Math.cos(ang) * rad * 1.45;
                const syA = H * 0.40 + Math.sin(ang * 1.2) * rad * 0.55;
                const tw = 0.35 + 0.65 * Math.abs(Math.sin(bfx.frame * 0.08 + si));
                c.fillStyle = si % 3 === 0 ? `rgba(253, 224, 71, ${tw.toFixed(2)})` : `rgba(125, 211, 252, ${tw.toFixed(2)})`;
                c.beginPath(); c.arc(sxA, syA, 1.5 + (si % 3) * 0.8, 0, Math.PI * 2); c.fill();
            }
        }

        // 2) 敵モンスター描画（カード枠なし！地面に接地＆影＆ターゲット矢印＆攻撃飛びかかり＆被弾震え！）
        const spImgs = window.DQ_SPRITE_IMGS || {};
        const drawOrder = battle.enemies.map((e, i) => ({ e, i, v: getEnemyVis(e.uid) })).sort((a, b) => a.v.footY - b.v.footY);

        drawOrder.forEach(({ e, i, v }) => {
            if (v.hitTimer > 0) v.hitTimer--;
            if (v.lungeTimer > 0) v.lungeTimer--;
            if (e.hp <= 0 && !v.deadDissolved) {
                v.dieTimer++;
                if (v.dieTimer === 1) {
                    spawnParticles(v.cx, v.footY - v.maxH * 0.45, '#fef08a', 18, 6.2, 0.04);
                    spawnParticles(v.cx, v.footY - v.maxH * 0.45, '#f8fafc', 14, 4.8, -0.05);
                }
                if (v.dieTimer >= 22) v.deadDissolved = true;
            }
            if (v.deadDissolved) return;

            const img = e.isBoss ? ((spImgs.bosses && spImgs.bosses[e.sp]) || (spImgs.monsters && spImgs.monsters[e.sp])) : (spImgs.monsters && spImgs.monsters[e.sp]);
            const isTarget = (battle.phase === 'input' && i === battle.targetEnemyIdx && e.hp > 0);

            // Lunge forward (enemy attacking!)
            let lungeScale = 1.0, lungeY = 0;
            if (v.lungeTimer > 0) {
                const p = Math.sin((v.lungeTimer / 18) * Math.PI);
                lungeScale = 1.0 + p * 0.28;
                lungeY = p * 26;
            }
            // Hit recoil & shake!
            let hitOffX = 0, hitOffY = 0;
            if (v.hitTimer > 0) {
                hitOffX = (v.hitTimer % 2 === 0 ? 1 : -1) * Math.min(12, v.hitTimer * 1.1);
                hitOffY = -Math.min(8, v.hitTimer * 0.6);
            }
            // Subtle living breath
            const breath = Math.sin(bfx.frame * 0.09 + v.bobPhase);
            const sxE = lungeScale * (1 - breath * 0.022);
            const syE = lungeScale * (1 + breath * 0.026);
            const deathAlpha = v.dieTimer > 0 ? Math.max(0, 1 - v.dieTimer / 22) : 1;

            // Ground shadow right under monster's feet
            c.save();
            c.globalAlpha = deathAlpha;
            const shW = (e.isBoss ? 92 : 60) * lungeScale;
            c.fillStyle = 'rgba(0, 0, 0, 0.42)';
            c.beginPath(); c.ellipse(v.cx + hitOffX * 0.3, v.footY + lungeY * 0.4, shW, shW * 0.24, 0, 0, Math.PI * 2); c.fill();

            // Target floor ring (when player selecting target)
            if (isTarget) {
                const rp = 1 + Math.sin(bfx.frame * 0.18) * 0.08;
                c.strokeStyle = '#fde047'; c.lineWidth = 3;
                c.beginPath(); c.ellipse(v.cx, v.footY, (shW + 14) * rp, (shW * 0.28 + 4) * rp, 0, 0, Math.PI * 2); c.stroke();
            }

            // Charge aura (if enemy is charging big attack!)
            if (e.charging && e.hp > 0) {
                const cr = (e.isBoss ? 98 : 68) + Math.sin(bfx.frame * 0.35) * 10;
                const cg = c.createRadialGradient(v.cx, v.footY - v.maxH * 0.48, 12, v.cx, v.footY - v.maxH * 0.48, cr);
                cg.addColorStop(0, 'rgba(239, 68, 68, 0.48)');
                cg.addColorStop(0.6, 'rgba(250, 204, 21, 0.22)');
                cg.addColorStop(1, 'rgba(0,0,0,0)');
                c.fillStyle = cg; c.beginPath(); c.arc(v.cx, v.footY - v.maxH * 0.48, cr, 0, Math.PI * 2); c.fill();
            }

            const isAstral = (e.sp === 'astral_guardian' && e.hp > 0);
            const isVerdallos = (e.sp === 'verdallos' && e.hp > 0);
            const isAnubis = (e.sp === 'anubis_ra' && e.hp > 0);
            if (isVerdallos) {
                const vcX = v.cx + hitOffX * 0.5, vcY = v.footY - v.maxH * 0.5;
                const vr = 122 + Math.sin(bfx.frame * 0.1) * 9;
                const vg = c.createRadialGradient(vcX, vcY, 18, vcX, vcY, vr);
                vg.addColorStop(0, 'rgba(168, 85, 247, 0.34)');
                vg.addColorStop(0.55, 'rgba(22, 101, 52, 0.24)');
                vg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = vg; c.beginPath(); c.arc(vcX, vcY, vr, 0, Math.PI * 2); c.fill();
                for (let pi = 0; pi < 10; pi++) {
                    const ang = bfx.frame * 0.03 + pi * 0.63;
                    const px = vcX + Math.cos(ang) * (74 + (pi % 3) * 18);
                    const py = vcY + Math.sin(ang * 1.3) * 58;
                    c.fillStyle = pi % 2 === 0 ? 'rgba(216, 180, 254, 0.80)' : 'rgba(244, 63, 94, 0.65)';
                    c.beginPath(); c.arc(px, py, 2.5 + (pi % 2), 0, Math.PI * 2); c.fill();
                }
            }
            const isMotherK = (e.sp === 'mother_kinoko' && e.hp > 0);
            if (isMotherK) {
                const mkX = v.cx + hitOffX * 0.5, mkY = v.footY - v.maxH * 0.50;
                const mkr = 178 + Math.sin(bfx.frame * 0.14) * 12;
                const mkg = c.createRadialGradient(mkX, mkY, 18, mkX, mkY, mkr);
                mkg.addColorStop(0, 'rgba(163, 230, 53, 0.46)');
                mkg.addColorStop(0.48, 'rgba(192, 38, 211, 0.34)');
                mkg.addColorStop(0.82, 'rgba(244, 63, 94, 0.18)');
                mkg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = mkg; c.beginPath(); c.arc(mkX, mkY, mkr, 0, Math.PI * 2); c.fill();
                for (let si = 0; si < 18; si++) {
                    const ang = bfx.frame * 0.035 + si * 0.7;
                    const sx = mkX + Math.cos(ang) * (76 + (si % 4) * 28);
                    const sy = mkY + Math.sin(ang * 1.4) * 78 - ((bfx.frame * 0.8 + si * 15) % 45);
                    c.fillStyle = si % 3 === 0 ? 'rgba(190, 242, 100, 0.88)' : (si % 2 === 0 ? 'rgba(232, 121, 249, 0.82)' : 'rgba(244, 114, 182, 0.78)');
                    c.beginPath(); c.arc(sx, sy, 3.2 + (si % 3), 0, Math.PI * 2); c.fill();
                }
            }
            const isAbyss1 = (e.sp === 'abyss_nova' && e.hp > 0);
            const isAbyss2 = (e.sp === 'ouroboros_omega' && e.hp > 0);
            if (isAbyss1 || isAbyss2) {
                const acX2 = v.cx + hitOffX * 0.5, acY2 = v.footY - v.maxH * 0.52;
                const ar2 = (isAbyss2 ? 176 : 144) + Math.sin(bfx.frame * 0.13) * 10;
                const ag2 = c.createRadialGradient(acX2, acY2, 18, acX2, acY2, ar2);
                ag2.addColorStop(0, isAbyss2 ? 'rgba(244, 63, 94, 0.45)' : 'rgba(192, 38, 211, 0.42)');
                ag2.addColorStop(0.5, isAbyss2 ? 'rgba(168, 85, 247, 0.36)' : 'rgba(88, 28, 135, 0.28)');
                ag2.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = ag2; c.beginPath(); c.arc(acX2, acY2, ar2, 0, Math.PI * 2); c.fill();
                // 逆回転する次元亀裂リング
                c.save(); c.translate(acX2, acY2); c.rotate(-bfx.frame * (isAbyss2 ? 0.025 : 0.015));
                c.strokeStyle = isAbyss2 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(232, 121, 249, 0.80)';
                c.lineWidth = isAbyss2 ? 3.2 : 2.4;
                c.setLineDash([14, 7]);
                c.beginPath(); c.arc(0, 0, isAbyss2 ? 144 : 118, 0, Math.PI * 2); c.stroke();
                c.restore();
                // 紅蓮・虚無・星光の三色オーブがウロボロスの周囲を旋回！
                if (isAbyss2) {
                    const cols = ['#f43f5e', '#c084fc', '#fde047'];
                    for (let oi = 0; oi < 9; oi++) {
                        const oa = bfx.frame * 0.042 + (Math.PI * 2 * oi) / 9;
                        const ox = acX2 + Math.cos(oa) * 144;
                        const oy = acY2 + Math.sin(oa) * 72;
                        c.fillStyle = cols[oi % 3];
                        c.beginPath(); c.arc(ox, oy, 4.2, 0, Math.PI * 2); c.fill();
                    }
                }
            }
            const isVulc1 = (e.sp === 'vulcanus1' && e.hp > 0);
            const isVulc2 = (e.sp === 'vulcanus2' && e.hp > 0);
            if (isVulc1 || isVulc2) {
                const vcX2 = v.cx + hitOffX * 0.5, vcY2 = v.footY - v.maxH * 0.50;
                const vr2 = (isVulc2 ? 168 : 138) + Math.sin(bfx.frame * 0.14) * 10;
                const vg2 = c.createRadialGradient(vcX2, vcY2, 16, vcX2, vcY2, vr2);
                vg2.addColorStop(0, isVulc2 ? 'rgba(254, 240, 138, 0.48)' : 'rgba(249, 115, 22, 0.42)');
                vg2.addColorStop(0.5, isVulc2 ? 'rgba(220, 38, 38, 0.36)' : 'rgba(185, 28, 28, 0.25)');
                vg2.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = vg2; c.beginPath(); c.arc(vcX2, vcY2, vr2, 0, Math.PI * 2); c.fill();
                // 噴き上がる紅蓮の火の粉＆阿修羅鍛冶オーラ
                const sparks = isVulc2 ? 16 : 9;
                for (let si = 0; si < sparks; si++) {
                    const sx = vcX2 + Math.sin(bfx.frame * 0.05 + si * 1.3) * (isVulc2 ? 126 : 96);
                    const sy = v.footY - ((bfx.frame * (1.8 + (si % 3) * 0.5) + si * 31) % 210);
                    c.fillStyle = si % 3 === 0 ? '#fef08a' : (si % 2 === 0 ? '#fb923c' : '#ef4444');
                    c.beginPath(); c.arc(sx, sy, isVulc2 ? 3.5 : 2.6, 0, Math.PI * 2); c.fill();
                }
            }
            const isChrono1 = (e.sp === 'chrono_omega1' && e.hp > 0);
            const isChrono2 = (e.sp === 'chrono_omega2' && e.hp > 0);
            if (isChrono1 || isChrono2) {
                const ccX = v.cx + hitOffX * 0.5, ccY = v.footY - v.maxH * 0.52;
                const cr2 = (isChrono2 ? 168 : 138) + Math.sin(bfx.frame * 0.11) * 9;
                const cg2 = c.createRadialGradient(ccX, ccY, 18, ccX, ccY, cr2);
                cg2.addColorStop(0, isChrono2 ? 'rgba(253, 224, 71, 0.46)' : 'rgba(52, 211, 153, 0.36)');
                cg2.addColorStop(0.5, isChrono2 ? 'rgba(139, 92, 246, 0.34)' : 'rgba(234, 179, 8, 0.24)');
                cg2.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = cg2; c.beginPath(); c.arc(ccX, ccY, cr2, 0, Math.PI * 2); c.fill();
                // 回転する黄道十二宮・星暦アストロラーベ光輪
                c.save(); c.translate(ccX, ccY); c.rotate(bfx.frame * (isChrono2 ? 0.020 : 0.012));
                c.strokeStyle = isChrono2 ? 'rgba(253, 224, 71, 0.88)' : 'rgba(52, 211, 153, 0.78)';
                c.lineWidth = isChrono2 ? 3.2 : 2.4;
                c.beginPath(); c.arc(0, 0, isChrono2 ? 132 : 112, 0, Math.PI * 2); c.stroke();
                c.setLineDash([12, 8]);
                c.strokeStyle = isChrono2 ? 'rgba(167, 139, 250, 0.85)' : 'rgba(250, 204, 21, 0.80)';
                c.lineWidth = 2.2;
                c.beginPath(); c.arc(0, 0, isChrono2 ? 148 : 124, 0, Math.PI * 2); c.stroke();
                c.restore();
                // 第2形態（虚空星神）は軌道上を巡る6つの煌めく小惑星！
                if (isChrono2) {
                    for (let pi = 0; pi < 6; pi++) {
                        const pa2 = bfx.frame * 0.036 + (Math.PI * 2 * pi) / 6;
                        const px2 = ccX + Math.cos(pa2) * 136;
                        const py2 = ccY + Math.sin(pa2) * 64;
                        c.fillStyle = pi % 3 === 0 ? '#fde047' : (pi % 3 === 1 ? '#67e8f9' : '#c084fc');
                        c.beginPath(); c.arc(px2, py2, 4.5, 0, Math.PI * 2); c.fill();
                    }
                }
            }
            const isSeraph1 = (e.sp === 'seraphina1' && e.hp > 0);
            const isSeraph2 = (e.sp === 'seraphina2' && e.hp > 0);
            if (isSeraph1 || isSeraph2) {
                const scX = v.cx + hitOffX * 0.5, scY = v.footY - v.maxH * 0.52;
                const sr = (isSeraph2 ? 156 : 132) + Math.sin(bfx.frame * 0.12) * 9;
                const sg = c.createRadialGradient(scX, scY, 18, scX, scY, sr);
                sg.addColorStop(0, isSeraph2 ? 'rgba(254, 240, 138, 0.44)' : 'rgba(125, 211, 252, 0.38)');
                sg.addColorStop(0.5, isSeraph2 ? 'rgba(56, 189, 248, 0.32)' : 'rgba(192, 132, 252, 0.22)');
                sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = sg; c.beginPath(); c.arc(scX, scY, sr, 0, Math.PI * 2); c.fill();
                c.save(); c.translate(scX, scY); c.rotate(bfx.frame * (isSeraph2 ? 0.022 : 0.012));
                c.strokeStyle = isSeraph2 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(186, 230, 253, 0.72)';
                c.lineWidth = isSeraph2 ? 3 : 2.2;
                c.beginPath(); c.arc(0, 0, isSeraph2 ? 124 : 106, 0, Math.PI * 2); c.stroke();
                c.setLineDash([10, 8]);
                c.strokeStyle = 'rgba(56, 189, 248, 0.82)'; c.lineWidth = 2;
                c.beginPath(); c.arc(0, 0, isSeraph2 ? 138 : 118, 0, Math.PI * 2); c.stroke();
                c.restore();
                if (isSeraph2) {
                    for (let bi = 0; bi < 12; bi++) {
                        const ang = bfx.frame * 0.04 + (Math.PI * 2 * bi) / 12;
                        const bx = scX + Math.cos(ang) * 118;
                        const by = scY + Math.sin(ang) * 74;
                        c.fillStyle = bi % 2 === 0 ? '#fef08a' : '#7dd3fc';
                        c.beginPath(); c.arc(bx, by, 3.2, 0, Math.PI * 2); c.fill();
                    }
                }
            }
            if (isAnubis) {
                const acX = v.cx + hitOffX * 0.5, acY = v.footY - v.maxH * 0.52;
                const ar = 138 + Math.sin(bfx.frame * 0.12) * 8;
                const ag = c.createRadialGradient(acX, acY, 16, acX, acY, ar);
                ag.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
                ag.addColorStop(0.55, 'rgba(217, 119, 6, 0.22)');
                ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = ag; c.beginPath(); c.arc(acX, acY, ar, 0, Math.PI * 2); c.fill();
                c.save(); c.translate(acX, acY); c.rotate(bfx.frame * 0.014);
                c.strokeStyle = 'rgba(253, 224, 71, 0.72)'; c.lineWidth = 2.6;
                c.beginPath(); c.arc(0, 0, 108, 0, Math.PI * 2); c.stroke();
                c.setLineDash([12, 8]);
                c.strokeStyle = 'rgba(245, 158, 11, 0.75)'; c.lineWidth = 2;
                c.beginPath(); c.arc(0, 0, 122, 0, Math.PI * 2); c.stroke();
                c.restore();
            }
            const isVargosBoss = ((e.sp === 'vargos1' || e.sp === 'vargos2') && e.hp > 0);
            if (isVargosBoss) {
                const vcX = v.cx + hitOffX * 0.5, vcY = v.footY - v.maxH * 0.48;
                const vr = (e.sp === 'vargos2' ? 148 : 118) + Math.sin(bfx.frame * 0.14) * 10;
                const vg = c.createRadialGradient(vcX, vcY, 16, vcX, vcY, vr);
                vg.addColorStop(0, e.sp === 'vargos2' ? 'rgba(244, 63, 94, 0.45)' : 'rgba(168, 85, 247, 0.42)');
                vg.addColorStop(0.55, 'rgba(88, 28, 135, 0.24)');
                vg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = vg; c.beginPath(); c.arc(vcX, vcY, vr, 0, Math.PI * 2); c.fill();
            }
            const hoverY = isAstral ? (-16 + Math.sin(bfx.frame * 0.085) * 9) : 0;

            // ★アストラル専用：背後に回転する星紋魔法陣リング！
            if (isAstral) {
                const mcX = v.cx + hitOffX * 0.5;
                const mcY = v.footY - v.maxH * 0.52 + hoverY;
                c.save();
                c.translate(mcX, mcY);
                const hg = c.createRadialGradient(0, 0, 18, 0, 0, 128);
                hg.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
                hg.addColorStop(0.65, 'rgba(167, 139, 250, 0.18)');
                hg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                c.fillStyle = hg;
                c.beginPath(); c.arc(0, 0, 128, 0, Math.PI * 2); c.fill();

                c.rotate(bfx.frame * 0.015);
                c.strokeStyle = 'rgba(125, 211, 252, 0.72)';
                c.lineWidth = 2.4;
                c.beginPath(); c.arc(0, 0, 96, 0, Math.PI * 2); c.stroke();
                c.strokeStyle = 'rgba(253, 224, 71, 0.55)';
                c.lineWidth = 1.6;
                c.beginPath(); c.arc(0, 0, 82, 0, Math.PI * 2); c.stroke();
                for (let t = 0; t < 2; t++) {
                    c.beginPath();
                    for (let k = 0; k < 3; k++) {
                        const a = (k * Math.PI * 2 / 3) + (t * Math.PI / 3);
                        const rx = Math.cos(a) * 82, ry = Math.sin(a) * 82;
                        if (k === 0) c.moveTo(rx, ry); else c.lineTo(rx, ry);
                    }
                    c.closePath();
                    c.strokeStyle = t === 0 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(250, 204, 21, 0.55)';
                    c.stroke();
                }
                c.restore();

                c.save();
                c.strokeStyle = 'rgba(56, 189, 248, 0.62)';
                c.lineWidth = 2.2;
                const gr = 1 + Math.sin(bfx.frame * 0.1) * 0.06;
                c.beginPath();
                c.ellipse(v.cx, v.footY, 88 * gr, 21 * gr, 0, 0, Math.PI * 2);
                c.stroke();
                c.restore();
            }

            // Monster sprite!
            let drawH = v.maxH, drawW = v.maxH;
            if (img && img.complete && img.naturalWidth > 0) {
                drawH = v.maxH;
                drawW = Math.round(drawH * (img.naturalWidth / img.naturalHeight));
                if (drawW > (e.isBoss ? 255 : 190)) {
                    drawW = e.isBoss ? 255 : 190;
                    drawH = Math.round(drawW * (img.naturalHeight / img.naturalWidth));
                }
                v._box = { x: v.cx - drawW * 0.52, y: v.footY - drawH + hoverY, w: drawW * 1.04, h: drawH + 14 };
                c.save();
                c.translate(v.cx + hitOffX, v.footY + lungeY + hitOffY + hoverY);
                c.scale(sxE, syE);
                c.imageSmoothingEnabled = true;
                if (isAstral) {
                    c.shadowColor = 'rgba(56, 189, 248, 0.85)';
                    c.shadowBlur = 18;
                }
                // Blink on hit or dissolve
                if (v.dieTimer > 0 && v.dieTimer % 4 < 2) c.globalAlpha = deathAlpha * 0.25;
                c.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
                // Bright flash silhouette overlay on hit!
                if (v.hitTimer > 8 && v.hitTimer % 2 === 1) {
                    c.globalCompositeOperation = 'lighter';
                    c.globalAlpha = 0.55;
                    c.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
                }
                c.restore();
            }

            // ★アストラル専用：周囲を旋回する3基の星光衛星ビット！
            if (isAstral) {
                const orbCx = v.cx + hitOffX * 0.4;
                const orbCy = v.footY - drawH * 0.52 + hoverY;
                for (let oi = 0; oi < 3; oi++) {
                    const oa = bfx.frame * 0.055 + (oi * Math.PI * 2 / 3);
                    const ox = orbCx + Math.cos(oa) * 116;
                    const oy = orbCy + Math.sin(oa) * 34;
                    const front = Math.sin(oa) >= 0;
                    const rBit = front ? 9 : 6.5;
                    c.save();
                    const bgOrb = c.createRadialGradient(ox, oy, 1, ox, oy, rBit * 2.2);
                    bgOrb.addColorStop(0, '#ffffff');
                    bgOrb.addColorStop(0.4, oi === 1 ? '#fde047' : '#38bdf8');
                    bgOrb.addColorStop(1, 'rgba(56, 189, 248, 0)');
                    c.fillStyle = bgOrb;
                    c.beginPath(); c.arc(ox, oy, rBit * 2.2, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#f8fafc';
                    c.beginPath(); c.arc(ox, oy, rBit * 0.55, 0, Math.PI * 2); c.fill();
                    c.restore();
                }
            }

            // ★鏡面リフレクト（蒼鏡障壁）展開中の敵に前面六角ミラーバリアを表示！
            if (e.reflect > 0 && e.hp > 0) {
                const rcX = v.cx + hitOffX * 0.5, rcY = v.footY - drawH * 0.50 + hoverY;
                const rr = Math.max(52, Math.min(drawW, drawH) * 0.52) + Math.sin(bfx.frame * 0.18) * 3;
                c.save(); c.translate(rcX, rcY); c.rotate(-bfx.frame * 0.02);
                c.strokeStyle = 'rgba(186, 230, 253, 0.92)'; c.lineWidth = 3;
                c.fillStyle = 'rgba(56, 189, 248, 0.18)';
                c.beginPath();
                for (let k = 0; k < 6; k++) {
                    const a = (Math.PI / 3) * k;
                    const hx = Math.cos(a) * rr, hy = Math.sin(a) * rr;
                    if (k === 0) c.moveTo(hx, hy); else c.lineTo(hx, hy);
                }
                c.closePath(); c.fill(); c.stroke();
                c.restore();
            }

            // Bouncing golden RPG cursor pointer above targeted monster
            if (isTarget) {
                const arrowY = v.footY - drawH - 18 + Math.sin(bfx.frame * 0.22) * 5;
                c.fillStyle = '#fde047'; c.strokeStyle = '#0f172a'; c.lineWidth = 3;
                c.beginPath();
                c.moveTo(v.cx, arrowY + 12);
                c.lineTo(v.cx - 11, arrowY - 4);
                c.lineTo(v.cx + 11, arrowY - 4);
                c.closePath(); c.fill(); c.stroke();
            }

            // Sleek minimal nameplate & HP bar below monster's feet (no card box!)
            if (e.hp > 0) {
                const ny = v.footY + 14;
                const barW = e.isBoss ? 150 : 104;
                c.fillStyle = 'rgba(6, 10, 22, 0.80)';
                c.fillRect(v.cx - barW * 0.5 - 2, ny + 8, barW + 4, 9);
                const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
                c.fillStyle = hpPct > 0.35 ? '#ef4444' : '#facc15';
                c.fillRect(v.cx - barW * 0.5, ny + 10, Math.round(barW * hpPct), 5);

                c.font = '900 12px "Hiragino Kaku Gothic ProN", sans-serif';
                c.textAlign = 'center'; c.textBaseline = 'middle';
                c.lineWidth = 4; c.strokeStyle = '#090d1a';
                const statusBits = [];
                if (e.charging) statusBits.push('🔥力溜め');
                if (e.reflect > 0) statusBits.push('🪞反射');
                if (e.forgeCounter > 0) statusBits.push('🔥反撃');
                if (e.guarding) statusBits.push('🛡防御');
                if (e.defDown > 0) statusBits.push('守↓');
                if (e.atkDown > 0) statusBits.push('攻↓');
                const knownW = (state && state.knownWeakness && state.knownWeakness[e.id]) || [];
                const titleTxt = e.name + (statusBits.length ? ' ' + statusBits.join(' ') : '');
                c.strokeText(titleTxt, v.cx, ny);
                c.fillStyle = isTarget ? '#fef08a' : '#f8fafc';
                c.fillText(titleTxt, v.cx, ny);

                if (knownW.length && window.DQ_CORE) {
                    const wTxt = '弱点:' + knownW.map((w) => window.DQ_CORE.ELEM_LABELS[w] || w).join(' ');
                    c.font = '900 10px "Hiragino Kaku Gothic ProN", sans-serif';
                    c.strokeText(wTxt, v.cx, ny + 26);
                    c.fillStyle = '#e879f9';
                    c.fillText(wTxt, v.cx, ny + 26);
                }
            }
            c.restore();
        });

        // 3) 攻撃・魔法エフェクト描画 (Slash / Crit / Thunder / Ice / Fire / Light / Dark / Heal / Limit)
        for (let i = bfx.effects.length - 1; i >= 0; i--) {
            const ef = bfx.effects[i];
            ef.timer++;
            const p = ef.timer / ef.maxTimer;
            drawBattleEffect(c, ef, p);
            if (ef.timer >= ef.maxTimer) bfx.effects.splice(i, 1);
        }

        // 4) パーティクル描画
        for (let i = bfx.particles.length - 1; i >= 0; i--) {
            const pt = bfx.particles[i];
            pt.x += pt.vx; pt.y += pt.vy; pt.vy += pt.grav;
            pt.life--;
            c.save();
            c.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            c.fillStyle = pt.color;
            c.beginPath(); c.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); c.fill();
            c.restore();
            if (pt.life <= 0) bfx.particles.splice(i, 1);
        }

        // 5) フローティングダメージ＆回復数値ポップアップ！
        for (let i = bfx.popups.length - 1; i >= 0; i--) {
            const pp = bfx.popups[i];
            pp.y += pp.vy;
            pp.vy *= 0.90;
            pp.life--;
            const alpha = pp.life < 12 ? (pp.life / 12) : 1;
            const popBounce = pp.life > pp.maxLife - 7 ? (1 + ((pp.life - (pp.maxLife - 7)) / 7) * 0.45) : 1;
            c.save();
            c.globalAlpha = alpha;
            c.translate(pp.x, pp.y);
            c.scale(pp.scale * popBounce, pp.scale * popBounce);
            c.textAlign = 'center'; c.textBaseline = 'middle';
            if (pp.sub) {
                c.font = '900 13px "Hiragino Kaku Gothic ProN", sans-serif';
                c.lineWidth = 4; c.strokeStyle = '#09090b';
                c.strokeText(pp.sub, 0, -24);
                c.fillStyle = '#fef08a';
                c.fillText(pp.sub, 0, -24);
            }
            c.font = '900 32px "Arial Black", "Hiragino Kaku Gothic ProN", sans-serif';
            c.lineWidth = 6; c.strokeStyle = '#09090b';
            c.strokeText(pp.text, 0, 0);
            c.fillStyle = pp.color;
            c.fillText(pp.text, 0, 0);
            c.restore();
            if (pp.life <= 0) bfx.popups.splice(i, 1);
        }

        c.restore(); // end shake translate

        // 6) 画面フラッシュ（落雷・会心・被弾レッドフラッシュ・必殺技！）
        if (bfx.flashTime > 0) {
            const a = (bfx.flashTime / bfx.flashMax) * 0.48;
            c.save();
            c.globalAlpha = a;
            c.fillStyle = bfx.flashColor;
            c.fillRect(0, 0, W, H);
            c.restore();
            bfx.flashTime--;
        }
    }

    function drawBattleEffect(c, ef, p) {
        c.save();
        const alpha = p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3);
        c.globalAlpha = alpha;
        const x = ef.x, y = ef.y;

        if (ef.kind === 'slash' || ef.kind === 'crit' || ef.kind === 'multi_slash') {
            const isCrit = ef.kind === 'crit';
            const len = isCrit ? 115 : 82;
            const prog = Math.min(1, p * 2.1);
            // 斜め斬撃アーク
            c.strokeStyle = isCrit ? '#fef08a' : '#f8fafc';
            c.lineWidth = (isCrit ? 14 : 9) * (1 - p * 0.65);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(x - len, y - len * 0.65);
            c.lineTo(x - len + len * 2 * prog, y - len * 0.65 + len * 1.3 * prog);
            c.stroke();

            c.strokeStyle = isCrit ? '#f97316' : '#38bdf8';
            c.lineWidth = (isCrit ? 6 : 4) * (1 - p * 0.6);
            c.beginPath();
            c.moveTo(x - len, y - len * 0.65);
            c.lineTo(x - len + len * 2 * prog, y - len * 0.65 + len * 1.3 * prog);
            c.stroke();

            if (ef.kind === 'multi_slash' && p > 0.25) {
                const p2 = Math.min(1, (p - 0.25) * 2.4);
                c.strokeStyle = '#fef08a'; c.lineWidth = 8 * (1 - p * 0.5);
                c.beginPath();
                c.moveTo(x + len * 0.9, y - len * 0.65);
                c.lineTo(x + len * 0.9 - len * 1.8 * p2, y - len * 0.65 + len * 1.3 * p2);
                c.stroke();
            }
            if (isCrit) {
                // 会心の十字閃光＋衝撃波リング
                c.strokeStyle = '#fde047'; c.lineWidth = 5 * (1 - p);
                c.beginPath(); c.arc(x, y, 22 + p * 105, 0, Math.PI * 2); c.stroke();
                c.fillStyle = '#ffffff';
                c.beginPath(); c.ellipse(x, y, 90 * (1 - p), 10 * (1 - p), 0, 0, Math.PI * 2); c.fill();
                c.beginPath(); c.ellipse(x, y, 10 * (1 - p), 90 * (1 - p), 0, 0, Math.PI * 2); c.fill();
            } else {
                c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3 * (1 - p);
                c.beginPath(); c.arc(x, y, 14 + p * 64, 0, Math.PI * 2); c.stroke();
            }
        } else if (ef.kind === 'thunder') {
            // 天から落ちる稲妻ボルト！
            const segs = 7;
            c.strokeStyle = '#fef08a'; c.lineWidth = 10 * (1 - p * 0.5); c.lineJoin = 'round';
            c.beginPath(); c.moveTo(x + (Math.random() - 0.5) * 24, 0);
            for (let s = 1; s < segs; s++) {
                const ty = (y / segs) * s;
                const tx = x + ((s % 2 === 0 ? 1 : -1) * (18 + Math.random() * 24));
                c.lineTo(tx, ty);
            }
            c.lineTo(x, y + 18); c.stroke();
            c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke();
            // 着弾放電リング
            c.strokeStyle = '#38bdf8'; c.lineWidth = 4 * (1 - p);
            c.beginPath(); c.arc(x, y, 18 + p * 82, 0, Math.PI * 2); c.stroke();
        } else if (ef.kind === 'ice') {
            // 突き刺さる氷の結晶クリスタル×5
            for (let k = 0; k < 5; k++) {
                const ang = (k / 5) * Math.PI * 2 + p * 0.5;
                const dist = 56 * (1 - Math.min(1, p * 1.4)) + 12;
                const ix = x + Math.cos(ang) * dist;
                const iy = y + Math.sin(ang) * dist;
                c.save(); c.translate(ix, iy); c.rotate(ang);
                c.fillStyle = '#bae6fd'; c.strokeStyle = '#0284c7'; c.lineWidth = 2.5;
                c.beginPath(); c.moveTo(22, 0); c.lineTo(0, 9); c.lineTo(-16, 0); c.lineTo(0, -9); c.closePath();
                c.fill(); c.stroke();
                c.restore();
            }
            c.strokeStyle = '#7dd3fc'; c.lineWidth = 4 * (1 - p);
            c.beginPath(); c.arc(x, y, 20 + p * 74, 0, Math.PI * 2); c.stroke();
        } else if (ef.kind === 'fire') {
            // 紅蓮の炎渦＆大爆発リング
            const r = 24 + p * 88;
            const g = c.createRadialGradient(x, y, 8, x, y, r);
            g.addColorStop(0, '#fef08a'); g.addColorStop(0.45, '#f97316'); g.addColorStop(0.8, '#dc2626'); g.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#fef08a'; c.lineWidth = 4 * (1 - p);
            c.beginPath(); c.arc(x, y, r * 0.9, 0, Math.PI * 2); c.stroke();
        } else if (ef.kind === 'light') {
            // 聖なる星屑の光柱＆十字星
            const bw = 64 * (1 - p * 0.4);
            const lg = c.createLinearGradient(x - bw, 0, x + bw, 0);
            lg.addColorStop(0, 'rgba(254, 240, 138, 0)');
            lg.addColorStop(0.5, 'rgba(254, 240, 138, 0.85)');
            lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
            c.fillStyle = lg; c.fillRect(x - bw, 0, bw * 2, y + 40);
            c.fillStyle = '#ffffff';
            c.beginPath(); c.ellipse(x, y, 76 * (1 - p * 0.5), 11, 0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(x, y, 11, 76 * (1 - p * 0.5), 0, 0, Math.PI * 2); c.fill();
        } else if (ef.kind === 'dark' || ef.kind === 'debuff') {
            const r = 74 * (1 - p * 0.55);
            c.fillStyle = 'rgba(126, 34, 206, 0.55)';
            c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#e879f9'; c.lineWidth = 4;
            c.beginPath(); c.arc(x, y, 20 + p * 70, 0, Math.PI * 2); c.stroke();
        } else if (ef.kind === 'heal' || ef.kind === 'buff') {
            // 画面全体に舞い上がる聖なる回復・補助オーラ
            const col = ef.kind === 'heal' ? '#4ade80' : '#38bdf8';
            c.strokeStyle = col; c.lineWidth = 4 * (1 - p);
            c.beginPath(); c.arc(W * 0.5, 90, 40 + p * 240, 0, Math.PI * 2); c.stroke();
        } else if (ef.kind === 'limit') {
            // 必殺技：画面全体の超衝撃波＆十字閃光！
            c.strokeStyle = ef.color || '#fef08a';
            c.lineWidth = 10 * (1 - p);
            c.beginPath(); c.arc(x, y, 30 + p * 220, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = '#ffffff'; c.lineWidth = 6 * (1 - p);
            c.beginPath(); c.moveTo(x - 160, y - 100); c.lineTo(x + 160, y + 100);
            c.moveTo(x + 160, y - 100); c.lineTo(x - 160, y + 100); c.stroke();
        }
        c.restore();
    }

    // =========================================================================
    // 5. PUBLIC API
    // =========================================================================
    function bindCanvasClick(cv) {
        if (cv._dqBound) return;
        cv._dqBound = true;
        cv.addEventListener('pointerdown', (ev) => {
            if (!bfx.active || !bfx.battleRef || bfx.battleRef.phase !== 'input') return;
            const rect = cv.getBoundingClientRect();
            const mx = (ev.clientX - rect.left) * (W / rect.width);
            const my = (ev.clientY - rect.top) * (H / rect.height);
            for (let i = 0; i < bfx.battleRef.enemies.length; i++) {
                const e = bfx.battleRef.enemies[i];
                if (e.hp <= 0) continue;
                const v = getEnemyVis(e.uid);
                const box = v._box || { x: v.cx - 80, y: v.footY - 160, w: 160, h: 170 };
                if (mx >= box.x && mx <= box.x + box.w && my >= box.y && my <= box.y + box.h) {
                    if (bfx.onSelectTarget) bfx.onSelectTarget(i);
                    return;
                }
            }
        });
    }

    window.DQ_BATTLE_FX = {
        start(battle, state, mapId, onSelectTarget) {
            bfx.cv = document.getElementById('battle-canvas');
            if (!bfx.cv) return;
            bfx.ctx = bfx.cv.getContext('2d');
            bindCanvasClick(bfx.cv);
            bfx.active = true;
            bfx.battleRef = battle;
            bfx.stateRef = state;
            bfx.onSelectTarget = onSelectTarget;
            bfx.theme = resolveBattleTheme(mapId, battle.isBoss);
            bfx.effects = [];
            bfx.particles = [];
            bfx.popups = [];
            bfx.shakeTime = 0; bfx.flashTime = 0;
            layoutEnemies(battle.enemies);
            render();
        },
        stop() {
            bfx.active = false;
            bfx.battleRef = null;
            bfx.effects = [];
            bfx.particles = [];
            bfx.popups = [];
        },
        tick() {
            if (bfx.active) render();
        },
        playHitEnemy(uid, kind, dmgText, opts) {
            const o = opts || {};
            const v = getEnemyVis(uid);
            const cx = v.cx, cy = v.footY - v.maxH * 0.48;
            v.hitTimer = o.crit ? 18 : 13;
            bfx.effects.push({ kind: kind || 'slash', x: cx, y: cy, timer: 0, maxTimer: kind === 'thunder' || kind === 'limit' ? 24 : 18, color: o.color || '#fef08a' });
            const pCol = kind === 'fire' ? '#f97316' : (kind === 'ice' ? '#7dd3fc' : (kind === 'thunder' ? '#fde047' : (kind === 'light' ? '#fef08a' : (kind === 'dark' ? '#c084fc' : '#f8fafc'))));
            spawnParticles(cx, cy, pCol, o.crit ? 22 : 12, o.crit ? 7.5 : 5.2);
            if (o.crit) {
                triggerShake(13, 15);
                triggerFlash('#fef08a', 9);
                addPopup(cx, cy - 22, dmgText, '#fde047', 1.32, '💥 CRITICAL!!');
            } else if (o.weak) {
                triggerShake(9, 12);
                triggerFlash(pCol, 7);
                addPopup(cx, cy - 20, dmgText, '#f5d0fe', 1.18, '⚡ WEAK!!');
            } else {
                triggerShake(kind === 'limit' ? 14 : 6, kind === 'limit' ? 16 : 9);
                if (kind === 'thunder' || kind === 'light' || kind === 'limit') triggerFlash(pCol, 7);
                addPopup(cx, cy - 16, dmgText, dmgText === 0 ? '#94a3b8' : '#ffffff', 1.0, o.sub || '');
            }
        },
        playEnemyAttack(uid, isBig) {
            const v = getEnemyVis(uid);
            v.lungeTimer = 18;
            triggerShake(isBig ? 16 : 10, isBig ? 18 : 12);
            triggerFlash('#ef4444', isBig ? 12 : 8);
        },
        playPartySupport(kind, label) {
            const col = kind === 'heal' ? '#4ade80' : '#38bdf8';
            bfx.effects.push({ kind: kind || 'heal', x: W * 0.5, y: 120, timer: 0, maxTimer: 22, color: col });
            spawnParticles(W * 0.5, 110, col, 18, 5.5, -0.06);
            if (label) addPopup(W * 0.5, 140, label, col, 0.95);
        }
    };
})();
