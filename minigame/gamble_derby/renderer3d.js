// ============================================================================
// BACK ALLEY DERBY — 3D Broadcast Camera & High-Detail Thoroughbred / Centaur Renderer
// 本格3Dパース投影競馬場・5アングルTV中継カメラ・4拍子ギャロップ競走馬＆
// ケンタウロス『ギャンブル兄やん』・パドック中継・スローVTR・スリット写真判定
// ============================================================================
(function () {
    'use strict';

    // 3D Vector Helpers
    function vSub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
    function vCross(a, b) {
        return {
            x: a.y * b.z - a.z * b.y,
            y: a.z * b.x - a.x * b.z,
            z: a.x * b.y - a.y * b.x
        };
    }
    function vDot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
    function vNorm(a) {
        const l = Math.hypot(a.x, a.y, a.z) || 1;
        return { x: a.x / l, y: a.y / l, z: a.z / l };
    }

    function buildCamera(pos, target, fovDeg, W, H) {
        const fwd = vNorm(vSub(target, pos));
        const worldUp = { x: 0, y: 1, z: 0 };
        const right = vNorm(vCross(fwd, worldUp));
        const up = vNorm(vCross(right, fwd));
        const f = (H * 0.5) / Math.tan((fovDeg * Math.PI / 180) * 0.5);
        const yaw = Math.atan2(fwd.x, fwd.z);
        const pitch = Math.asin(Math.max(-0.98, Math.min(0.98, fwd.y)));
        return { pos, target, fwd, right, up, f, W, H, yaw, pitch, fovDeg };
    }

    function toCamSpace(p, cam) {
        const dx = p.x - cam.pos.x;
        const dy = p.y - cam.pos.y;
        const dz = p.z - cam.pos.z;
        return {
            cx: dx * cam.right.x + dy * cam.right.y + dz * cam.right.z,
            cy: dx * cam.up.x    + dy * cam.up.y    + dz * cam.up.z,
            cz: dx * cam.fwd.x   + dy * cam.fwd.y   + dz * cam.fwd.z
        };
    }

    function projectPt(p, cam) {
        const c = toCamSpace(p, cam);
        if (c.cz <= 0.8) return null;
        const s = cam.f / c.cz;
        return {
            sx: cam.W * 0.5 + c.cx * s,
            sy: cam.H * 0.5 - c.cy * s,
            scale: s,
            cz: c.cz
        };
    }

    // Near-plane polygon clipper for rock-solid 3D track quads at any angle
    function projectPoly3D(pts, cam, nearZ) {
        const nz = nearZ || 1.4;
        const cs = pts.map((p) => toCamSpace(p, cam));
        const out = [];
        for (let i = 0; i < cs.length; i++) {
            const a = cs[i];
            const b = cs[(i + 1) % cs.length];
            const aIn = a.cz >= nz;
            const bIn = b.cz >= nz;
            if (aIn) out.push(a);
            if (aIn !== bIn) {
                const t = (nz - a.cz) / (b.cz - a.cz);
                out.push({
                    cx: a.cx + (b.cx - a.cx) * t,
                    cy: a.cy + (b.cy - a.cy) * t,
                    cz: nz
                });
            }
        }
        if (out.length < 3) return null;
        return out.map((c) => {
            const s = cam.f / c.cz;
            return { sx: cam.W * 0.5 + c.cx * s, sy: cam.H * 0.5 - c.cy * s };
        });
    }

    function fillPoly2D(ctx, pts, fill, stroke, lw) {
        if (!pts || pts.length < 3) return;
        ctx.beginPath();
        ctx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    }

    // Persistent turf/dirt kickup particles & rain drops
    let trackParticles = [];
    let rainDrops = Array.from({ length: 75 }, () => ({
        x: Math.random(), y: Math.random(), len: 14 + Math.random() * 14, spd: 0.025 + Math.random() * 0.02
    }));

    function clearParticles() {
        trackParticles = [];
    }

    function spawnKickup(wx, wy, wz, tx, tz, surface, isRain) {
        if (trackParticles.length > 130) trackParticles.splice(0, 12);
        const col = surface === 'dirt'
            ? (isRain ? '#5c4028' : '#b08960')
            : (isRain ? '#1e4620' : '#2f7a32');
        for (let i = 0; i < 2; i++) {
            trackParticles.push({
                x: wx - tx * 1.1 + (Math.random() - 0.5) * 0.8,
                y: wy + 0.25,
                z: wz - tz * 1.1 + (Math.random() - 0.5) * 0.8,
                vx: -tx * (4 + Math.random() * 4) + (Math.random() - 0.5) * 2.5,
                vy: 2.2 + Math.random() * 3.0,
                vz: -tz * (4 + Math.random() * 4) + (Math.random() - 0.5) * 2.5,
                size: surface === 'dirt' ? (0.34 + Math.random() * 0.25) : (0.24 + Math.random() * 0.16),
                col,
                life: 0.45 + Math.random() * 0.25,
                maxLife: 0.65
            });
        }
    }

    function stepParticles(dt) {
        for (let i = trackParticles.length - 1; i >= 0; i--) {
            const p = trackParticles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.vy -= 12.5 * dt;
            if (p.y < 0) p.y = 0;
            p.life -= dt;
            if (p.life <= 0) trackParticles.splice(i, 1);
        }
    }

    // =========================================================================
    // Sky, Atmospheric Panorama, Distant Mountains & Racecourse Grandstand
    // =========================================================================
    function drawSkyAndHorizon(ctx, W, H, cam, race, timeSec) {
        const horizonY = H * 0.5 + Math.tan(cam.pitch) * cam.f;
        const hY = Math.max(-H * 0.4, Math.min(H * 1.1, horizonY));
        const wid = race.weather.id;

        // 1. Multi-stop photographic sky
        const sky = ctx.createLinearGradient(0, 0, 0, Math.max(40, hY + 40));
        if (wid === 'sunset') {
            sky.addColorStop(0, '#17153b');
            sky.addColorStop(0.35, '#5b2c6f');
            sky.addColorStop(0.68, '#d9534f');
            sky.addColorStop(0.92, '#f59e0b');
            sky.addColorStop(1, '#fef08a');
        } else if (wid === 'rain' || wid === 'storm') {
            sky.addColorStop(0, '#1e293b');
            sky.addColorStop(0.55, '#334155');
            sky.addColorStop(1, '#64748b');
        } else if (wid === 'cloudy') {
            sky.addColorStop(0, '#3b5984');
            sky.addColorStop(0.55, '#7c98b6');
            sky.addColorStop(1, '#cbd5e1');
        } else {
            sky.addColorStop(0, '#0c4a8e');
            sky.addColorStop(0.45, '#2580d8');
            sky.addColorStop(0.84, '#7dd3fc');
            sky.addColorStop(1, '#e0f2fe');
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, Math.max(0, hY + 8));

        // 2. Ground horizon plane (lush stadium infield green extending to horizon)
        const gnd = ctx.createLinearGradient(0, Math.max(0, hY - 6), 0, H);
        if (wid === 'rain' || wid === 'storm') {
            gnd.addColorStop(0, '#1a3a26');
            gnd.addColorStop(0.35, '#14331f');
            gnd.addColorStop(1, '#0b1e12');
        } else if (wid === 'sunset') {
            gnd.addColorStop(0, '#3a5a2c');
            gnd.addColorStop(0.3, '#1f4a24');
            gnd.addColorStop(1, '#0f2814');
        } else {
            gnd.addColorStop(0, '#468a3e');
            gnd.addColorStop(0.28, '#256c2c');
            gnd.addColorStop(1, '#123d18');
        }
        ctx.fillStyle = gnd;
        ctx.fillRect(0, Math.max(0, hY - 2), W, H - Math.max(0, hY - 2));

        // 3. Sun / Clouds anchored to camera yaw so panning looks panoramic!
        const panPx = ((cam.yaw / (Math.PI * 2)) * W * 2.4);
        if (wid === 'sunny' || wid === 'sunset') {
            const sunX = ((W * 0.72 - panPx * 0.45) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.2;
            const sunY = hY - (wid === 'sunset' ? H * 0.14 : H * 0.28);
            const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, wid === 'sunset' ? 130 : 95);
            sg.addColorStop(0, 'rgba(255, 255, 240, 0.92)');
            sg.addColorStop(0.25, wid === 'sunset' ? 'rgba(253, 186, 116, 0.55)' : 'rgba(254, 249, 195, 0.42)');
            sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(sunX, sunY, wid === 'sunset' ? 130 : 95, 0, Math.PI * 2); ctx.fill();
        }

        // Layered soft clouds
        ctx.fillStyle = (wid === 'rain' || wid === 'storm') ? 'rgba(30, 41, 59, 0.55)'
            : (wid === 'sunset' ? 'rgba(254, 202, 202, 0.34)' : 'rgba(255, 255, 255, 0.44)');
        for (let i = 0; i < 9; i++) {
            const cx = (((i * 210 + timeSec * 4 - panPx * 0.55) % (W + 320)) + (W + 320)) % (W + 320) - 160;
            const cy = hY - 48 - (i % 3) * 34;
            const cw = 90 + (i % 4) * 34;
            ctx.beginPath();
            ctx.ellipse(cx, cy, cw, 16 + (i % 3) * 6, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + cw * 0.35, cy - 8, cw * 0.55, 14, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // 4. Panoramic Distant Mountain Ridges & Stadium Tree Line
        const drawRidge = (color, baseH, amp, freq, parallax) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(0, hY + 2);
            for (let x = 0; x <= W + 20; x += 20) {
                const a = (x + panPx * parallax) * freq;
                const y = hY - baseH - Math.sin(a) * amp - Math.cos(a * 2.3) * (amp * 0.42);
                ctx.lineTo(x, y);
            }
            ctx.lineTo(W, hY + 2);
            ctx.closePath();
            ctx.fill();
        };
        const mCol1 = wid === 'sunset' ? '#4c2a52' : ((wid === 'rain' || wid === 'storm') ? '#334155' : '#4b7aa1');
        const mCol2 = wid === 'sunset' ? '#2c1e38' : ((wid === 'rain' || wid === 'storm') ? '#1e293b' : '#2b5944');
        drawRidge(mCol1, 22, 18, 0.0055, 0.65);
        drawRidge(mCol2, 10, 9, 0.011, 0.92);

        // Soft atmospheric horizon mist
        const mist = ctx.createLinearGradient(0, hY - 18, 0, hY + 24);
        mist.addColorStop(0, 'rgba(255, 255, 255, 0)');
        mist.addColorStop(0.5, wid === 'sunset' ? 'rgba(254, 215, 170, 0.28)' : 'rgba(226, 232, 240, 0.24)');
        mist.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = mist;
        ctx.fillRect(0, hY - 18, W, 42);
    }

    // =========================================================================
    // 3D Projected Racecourse Track, Rails, Furlong Poles, Grandstand & Gate
    // =========================================================================
    function drawTrackAndStadium(ctx, cam, race, sim, timeSec) {
        const SIM = window.GD_SIM;
        const isDirt = race.surface === 'dirt';
        const wet = race.weather.condIdx; // 0=良, 1=稍重, 2=重, 3=不良

        // 1. Grandstand behind home stretch (z = -36 to -66, x = -150 to +175)
        drawGrandstand3D(ctx, cam, race, timeSec);

        // 2. Giant Turf Vision Screen in the infield (x = +125, z = +54)
        drawTurfVision3D(ctx, cam, race, sim);

        // 3. Draw 3D Curved Track Surface Ribbon around the visible oval
        const STEP_S = 14;
        const segCount = Math.ceil(SIM.LAP_LEN / STEP_S);
        const quads = [];
        for (let i = 0; i < segCount; i++) {
            const s0 = i * STEP_S;
            const s1 = Math.min(SIM.LAP_LEN, (i + 1) * STEP_S);
            const p0In = SIM.sampleTrack(s0, 0.0, race.course.id);
            const p0Out = SIM.sampleTrack(s0, 1.0, race.course.id);
            const p1In = SIM.sampleTrack(s1, 0.0, race.course.id);
            const p1Out = SIM.sampleTrack(s1, 1.0, race.course.id);

            const mid = { x: (p0In.x + p1Out.x) * 0.5, y: p0In.y, z: (p0In.z + p1Out.z) * 0.5 };
            const mc = toCamSpace(mid, cam);
            if (mc.cz < -35 || mc.cz > 460) continue;
            quads.push({ i, s0, s1, p0In, p0Out, p1In, p1Out, cz: mc.cz });
        }
        quads.sort((a, b) => b.cz - a.cz);

        const turfLight = wet >= 2 ? '#1e5b27' : (wet === 1 ? '#297a33' : '#32963d');
        const turfDark  = wet >= 2 ? '#17481f' : (wet === 1 ? '#21662a' : '#287e32');
        const dirtLight = wet >= 2 ? '#6e4e32' : (wet === 1 ? '#99724b' : '#be9568');
        const dirtDark  = wet >= 2 ? '#5d4028' : (wet === 1 ? '#876340' : '#ad8559');

        for (let k = 0; k < quads.length; k++) {
            const q = quads[k];
            const poly = projectPoly3D([q.p0In, q.p0Out, q.p1Out, q.p1In], cam, 1.2);
            if (!poly) continue;
            const col = isDirt
                ? (q.i % 2 === 0 ? dirtLight : dirtDark)
                : (q.i % 2 === 0 ? turfLight : turfDark);
            fillPoly2D(ctx, poly, col, null, 0);

            // Subtle outer/inner rail shadow strip
            const railStrip = projectPoly3D([
                q.p0In,
                SIM.sampleTrack(q.s0, 0.06, race.course.id),
                SIM.sampleTrack(q.s1, 0.06, race.course.id),
                q.p1In
            ], cam, 1.2);
            if (railStrip) fillPoly2D(ctx, railStrip, 'rgba(0,0,0,0.14)', null, 0);
        }

        // 4. White Running Rails (内ラチ & 外ラチ) + Posts
        const drawRail = (laneEdge) => {
            for (let k = 0; k < quads.length; k++) {
                const q = quads[k];
                if (q.cz > 260) continue;
                const a = laneEdge === 0 ? q.p0In : q.p0Out;
                const b = laneEdge === 0 ? q.p1In : q.p1Out;
                const pa = projectPt({ x: a.x, y: a.y + 1.15, z: a.z }, cam);
                const pb = projectPt({ x: b.x, y: b.y + 1.15, z: b.z }, cam);
                if (pa && pb) {
                    ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
                    ctx.lineWidth = Math.max(1.2, Math.min(4.2, pa.scale * 0.24));
                    ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
                }
                const pBot = projectPt({ x: a.x, y: a.y, z: a.z }, cam);
                if (pa && pBot && q.cz < 190) {
                    ctx.strokeStyle = 'rgba(203, 213, 225, 0.78)';
                    ctx.lineWidth = Math.max(1.0, Math.min(3.0, pa.scale * 0.14));
                    ctx.beginPath(); ctx.moveTo(pBot.sx, pBot.sy); ctx.lineTo(pa.sx, pa.sy); ctx.stroke();
                }
            }
        };
        drawRail(1); // Outer rail first (farther)

        // 5. Furlong Distance Marker Poles (ハロン棒: 残り1000m, 800m, 600m, 400m, 200m)
        [1000, 800, 600, 400, 200].forEach((remM) => {
            if (remM >= race.distance) return;
            const s = SIM.distToS(race.distance, race.distance - remM);
            const pt = SIM.sampleTrack(s, 1.06, race.course.id);
            const pBot = projectPt(pt, cam);
            const pTop = projectPt({ x: pt.x, y: pt.y + 4.4, z: pt.z }, cam);
            if (!pBot || !pTop || pBot.cz > 240) return;
            const sc = pBot.scale;
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = Math.max(2, sc * 0.28);
            ctx.beginPath(); ctx.moveTo(pBot.sx, pBot.sy); ctx.lineTo(pTop.sx, pTop.sy); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 1.5;
            const bw = Math.max(18, sc * 2.2), bh = Math.max(10, sc * 1.15);
            ctx.fillRect(pTop.sx - bw * 0.5, pTop.sy - bh * 0.5, bw, bh);
            ctx.strokeRect(pTop.sx - bw * 0.5, pTop.sy - bh * 0.5, bw, bh);
            ctx.fillStyle = '#0f172a';
            ctx.font = `900 ${Math.max(8, Math.round(sc * 0.72))}px "Black Ops One", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(remM), pTop.sx, pTop.sy);
        });

        // 6. Iconic Finish Line & Goal Mirror Post (ゴール板!)
        const fIn  = SIM.sampleTrack(SIM.FINISH_S, 0.0, race.course.id);
        const fOut = SIM.sampleTrack(SIM.FINISH_S, 1.0, race.course.id);
        const pfIn  = projectPt(fIn, cam);
        const pfOut = projectPt(fOut, cam);
        if (pfIn && pfOut && pfIn.cz < 280) {
            // Crisp white painted finish stripe on turf/dirt
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = Math.max(2, pfIn.scale * 0.35);
            ctx.beginPath(); ctx.moveTo(pfIn.sx, pfIn.sy); ctx.lineTo(pfOut.sx, pfOut.sy); ctx.stroke();

            // Outer & Inner Goal Posts with Emblem
            [fOut, fIn].forEach((gp, isInner) => {
                const pb = projectPt(gp, cam);
                const pt = projectPt({ x: gp.x, y: gp.y + 6.2, z: gp.z }, cam);
                if (!pb || !pt) return;
                const sc = pb.scale;
                ctx.strokeStyle = '#f8fafc';
                ctx.lineWidth = Math.max(2.5, sc * 0.36);
                ctx.beginPath(); ctx.moveTo(pb.sx, pb.sy); ctx.lineTo(pt.sx, pt.sy); ctx.stroke();
                // Gold-rimmed circular Goal Crest (ゴール板)
                const cr = Math.max(7, sc * 1.35);
                ctx.fillStyle = race.grade === 'GI' ? '#dc2626' : '#15803d';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = Math.max(1.8, sc * 0.22);
                ctx.beginPath(); ctx.arc(pt.sx, pt.sy, cr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef08a';
                ctx.font = `900 ${Math.max(7, Math.round(cr * 0.72))}px "Black Ops One", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(isInner ? 'G' : race.grade, pt.sx, pt.sy);
            });
        }

        // 7. Starting Gate (スターティングゲート) at startS
        if (sim && (sim.phase === 'gate' || (sim.time - sim.gateOpenTime) < 4.0)) {
            drawStartingGate3D(ctx, cam, race, sim);
        }

        return { drawInnerRail: () => drawRail(0) };
    }

    function drawGrandstand3D(ctx, cam, race, timeSec) {
        // Multi-tier stadium grandstand along home stretch outer edge (z = -38..-64)
        const baseZ = -40;
        const tiers = [
            { x0: -145, x1: 165, y0: 0,  y1: 11, z: baseZ,      col: '#1e293b' },
            { x0: -140, x1: 160, y0: 11, y1: 22, z: baseZ - 9,  col: '#334155' },
            { x0: -148, x1: 168, y0: 22, y1: 27, z: baseZ - 14, col: '#e2e8f0' } // Iconic white roof canopy!
        ];
        tiers.forEach((tr, idx) => {
            const poly = projectPoly3D([
                { x: tr.x0, y: tr.y0, z: tr.z },
                { x: tr.x1, y: tr.y0, z: tr.z },
                { x: tr.x1, y: tr.y1, z: tr.z },
                { x: tr.x0, y: tr.y1, z: tr.z }
            ], cam, 2.0);
            if (!poly) return;
            fillPoly2D(ctx, poly, tr.col, 'rgba(15, 23, 42, 0.55)', 1.2);

            // Animated crowd rows on tiers 0 and 1!
            if (idx < 2) {
                const crowdColors = ['#ef4444', '#facc15', '#38bdf8', '#f8fafc', '#fb923c', '#a855f7'];
                for (let row = 0; row < 3; row++) {
                    const ry = tr.y0 + 2.2 + row * 2.8;
                    for (let cx = tr.x0 + 8; cx < tr.x1 - 8; cx += 11) {
                        const bob = Math.sin(timeSec * 6.5 + cx * 0.3 + row) * 0.35;
                        const pp = projectPt({ x: cx, y: ry + bob, z: tr.z + 0.5 }, cam);
                        if (!pp || pp.cz > 340) continue;
                        const r = Math.max(1.2, Math.min(4.2, pp.scale * 0.42));
                        ctx.fillStyle = crowdColors[(Math.abs(Math.floor(cx)) + row) % crowdColors.length];
                        ctx.beginPath(); ctx.arc(pp.sx, pp.sy, r, 0, Math.PI * 2); ctx.fill();
                    }
                }
            }
        });

        // Stadium course banner along the grandstand front fascia
        const bannerPoly = projectPoly3D([
            { x: -135, y: 9.8,  z: baseZ + 0.4 },
            { x: 155,  y: 9.8,  z: baseZ + 0.4 },
            { x: 155,  y: 12.2, z: baseZ + 0.4 },
            { x: -135, y: 12.2, z: baseZ + 0.4 }
        ], cam, 2.0);
        if (bannerPoly) {
            fillPoly2D(ctx, bannerPoly, race.grade === 'GI' ? '#7f1d1d' : '#064e3b', '#fde047', 1.4);
        }
    }

    function drawTurfVision3D(ctx, cam, race, sim) {
        // Giant LED Turf Vision jumbotron in the infield near finish line
        const vx = 115, vz = 58;
        const pCenter = projectPt({ x: vx, y: 12, z: vz }, cam);
        if (!pCenter || pCenter.cz > 360 || pCenter.cz < 20) return;

        const board = projectPoly3D([
            { x: vx - 24, y: 6,  z: vz },
            { x: vx + 24, y: 6,  z: vz },
            { x: vx + 24, y: 20, z: vz },
            { x: vx - 24, y: 20, z: vz }
        ], cam, 2.0);
        if (!board) return;
        fillPoly2D(ctx, board, '#090d16', '#94a3b8', 2);

        const screen = projectPoly3D([
            { x: vx - 22, y: 7.2,  z: vz - 0.2 },
            { x: vx + 22, y: 7.2,  z: vz - 0.2 },
            { x: vx + 22, y: 18.8, z: vz - 0.2 },
            { x: vx - 22, y: 18.8, z: vz - 0.2 }
        ], cam, 2.0);
        if (screen) {
            fillPoly2D(ctx, screen, '#0b1e36', '#38bdf8', 1.2);
            const ptTxt = projectPt({ x: vx, y: 13.5, z: vz - 0.3 }, cam);
            if (ptTxt && ptTxt.scale > 1.8) {
                ctx.save();
                ctx.fillStyle = '#fde047';
                ctx.font = `900 ${Math.max(8, Math.round(ptTxt.scale * 2.1))}px "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(`${race.grade} ${race.name}`, ptTxt.sx, ptTxt.sy - ptTxt.scale * 1.4);
                ctx.fillStyle = '#a7f3d0';
                ctx.font = `900 ${Math.max(7, Math.round(ptTxt.scale * 1.5))}px monospace`;
                ctx.fillText(`${race.surfaceLabel}${race.distance}m ${race.weather.cond}`, ptTxt.sx, ptTxt.sy + ptTxt.scale * 1.5);
                ctx.restore();
            }
        }
    }

    function drawStartingGate3D(ctx, cam, race, sim) {
        const SIM = window.GD_SIM;
        const startS = SIM.distToS(race.distance, 0);
        const pIn  = SIM.sampleTrack(startS, 0.02, race.course.id);
        const pOut = SIM.sampleTrack(startS, 0.98, race.course.id);
        const gateOpen = (sim.phase !== 'gate');

        // Top metallic beam of the 8-stall starting gate
        const beam = projectPoly3D([
            { x: pIn.x,  y: pIn.y + 3.6,  z: pIn.z },
            { x: pOut.x, y: pOut.y + 3.6, z: pOut.z },
            { x: pOut.x, y: pOut.y + 4.8, z: pOut.z },
            { x: pIn.x,  y: pIn.y + 4.8,  z: pIn.z }
        ], cam, 1.5);
        if (beam) fillPoly2D(ctx, beam, '#e2e8f0', '#334155', 1.6);

        // Stall dividers + gate numbers
        for (let g = 0; g <= 8; g++) {
            const lane = 0.02 + (g / 8) * 0.96;
            const gp = SIM.sampleTrack(startS, lane, race.course.id);
            const pb = projectPt(gp, cam);
            const pt = projectPt({ x: gp.x, y: gp.y + 4.2, z: gp.z }, cam);
            if (pb && pt) {
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = Math.max(1.5, pb.scale * 0.18);
                ctx.beginPath(); ctx.moveTo(pb.sx, pb.sy); ctx.lineTo(pt.sx, pt.sy); ctx.stroke();
            }
            if (g < 8) {
                const gm = SIM.sampleTrack(startS, 0.02 + ((g + 0.5) / 8) * 0.96, race.course.id);
                const pm = projectPt({ x: gm.x, y: gm.y + 4.2, z: gm.z }, cam);
                if (pm && pm.scale > 2.2) {
                    const wk = SIM.WAKU_COLORS[g];
                    const sz = Math.max(8, pm.scale * 0.85);
                    ctx.fillStyle = wk.bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1;
                    ctx.fillRect(pm.sx - sz * 0.5, pm.sy - sz * 0.5, sz, sz);
                    ctx.strokeRect(pm.sx - sz * 0.5, pm.sy - sz * 0.5, sz, sz);
                    ctx.fillStyle = wk.fg;
                    ctx.font = `900 ${Math.max(7, Math.round(sz * 0.72))}px "Black Ops One", sans-serif`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(String(g + 1), pm.sx, pm.sy);
                }
                // Closed gate doors before start
                if (!gateOpen) {
                    const d1 = SIM.sampleTrack(startS + 1.4, 0.04 + (g / 8) * 0.94, race.course.id);
                    const d2 = SIM.sampleTrack(startS + 1.4, 0.02 + ((g + 0.92) / 8) * 0.94, race.course.id);
                    const dPoly = projectPoly3D([
                        { x: d1.x, y: d1.y + 0.4, z: d1.z },
                        { x: d2.x, y: d2.y + 0.4, z: d2.z },
                        { x: d2.x, y: d2.y + 2.4, z: d2.z },
                        { x: d1.x, y: d1.y + 2.4, z: d1.z }
                    ], cam, 1.5);
                    if (dPoly) fillPoly2D(ctx, dPoly, 'rgba(226, 232, 240, 0.55)', '#475569', 1.2);
                }
            }
        }
    }

    // =========================================================================
    // High-Detail Biomechanical Thoroughbred & Centaur ギャンブル兄やん Renderer
    // =========================================================================
    function drawArticulatedHorseLeg(ctx, hipX, hipY, phase, isHind, coat, isFar) {
        // Authentic 4-beat gallop articulation (upper thigh/shoulder -> knee/hock -> cannon -> hoof)
        const s1 = Math.sin(phase);
        const c1 = Math.cos(phase);
        const upperLen = isHind ? 15.5 : 14.5;
        const lowerLen = isHind ? 15.0 : 14.5;

        const baseUpperAng = isHind ? (Math.PI * 0.58 + s1 * 0.62) : (Math.PI * 0.46 + s1 * 0.68);
        const kneeBend = isHind
            ? (-0.42 - Math.max(0, -c1) * 0.72)
            : (0.28 + Math.max(0, c1) * 0.95);
        const lowerAng = baseUpperAng + kneeBend;

        const kx = hipX + Math.cos(baseUpperAng) * upperLen;
        const ky = hipY + Math.sin(baseUpperAng) * upperLen;
        const fx = kx + Math.cos(lowerAng) * lowerLen;
        const fy = ky + Math.sin(lowerAng) * lowerLen;

        const col = isFar ? coat.shade : coat.body;
        const border = '#120b08';

        // Upper muscular segment
        ctx.strokeStyle = col;
        ctx.lineCap = 'round';
        ctx.lineWidth = isHind ? 6.8 : 5.4;
        ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.stroke();

        // Lower slender cannon bone
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();

        // White racing sock / fetlock
        const sx = kx + (fx - kx) * 0.68;
        const sy = ky + (fy - ky) * 0.68;
        ctx.strokeStyle = isFar ? '#cbd5e1' : coat.sock;
        ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(fx, fy); ctx.stroke();

        // Black hoof
        ctx.fillStyle = border;
        ctx.beginPath();
        ctx.ellipse(fx + 1.4, fy + 0.6, 2.8, 1.9, 0.1, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawSilkPattern(ctx, x, y, w, h, silk) {
        ctx.save();
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.clip();
        ctx.fillStyle = silk.main;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = silk.sub;
        if (silk.pat === 'sash') {
            ctx.beginPath();
            ctx.moveTo(x - 2, y); ctx.lineTo(x + 6, y); ctx.lineTo(x + w + 2, y + h); ctx.lineTo(x + w - 6, y + h);
            ctx.closePath(); ctx.fill();
        } else if (silk.pat === 'stripes') {
            for (let sx = x + 2; sx < x + w; sx += 5) ctx.fillRect(sx, y, 2.2, h);
        } else if (silk.pat === 'diamonds') {
            ctx.beginPath();
            ctx.moveTo(x + w * 0.5, y + 2); ctx.lineTo(x + w - 2, y + h * 0.5);
            ctx.lineTo(x + w * 0.5, y + h - 2); ctx.lineTo(x + 2, y + h * 0.5);
            ctx.closePath(); ctx.fill();
        } else if (silk.pat === 'chevron') {
            ctx.beginPath();
            ctx.moveTo(x, y + 4); ctx.lineTo(x + w * 0.5, y + h * 0.65); ctx.lineTo(x + w, y + 4);
            ctx.lineTo(x + w, y + 9); ctx.lineTo(x + w * 0.5, y + h * 0.92); ctx.lineTo(x, y + 9);
            ctx.closePath(); ctx.fill();
        } else if (silk.pat === 'halves') {
            ctx.fillRect(x, y + h * 0.5, w, h * 0.5);
        } else {
            ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.5, 3.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // Main High-Detail Runner Drawing (scaled in screen space at projected ground position!)
    function drawHorseOrKeita(ctx, sx, sy, pxScale, runnerState, horse, dirSign, foreshorten, timeSec, isSelectedBet) {
        const sc = pxScale * 0.082; // Converts local ~38px horse height cleanly to ~3.1m in 3D world!
        if (sc < 0.06) return;

        const phase = runnerState.stridePhase || 0;
        const speedNorm = Math.min(1.4, (runnerState.speed || 0) / 55);
        const gallopBob = Math.sin(phase * 2) * (1.8 * speedNorm);
        const pitchTilt = Math.cos(phase) * (0.045 * speedNorm);
        const coat = horse.coat;
        const wk = horse.waku;

        ctx.save();
        ctx.translate(sx, sy);

        // 1. Soft grounded oval shadow on turf/dirt
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 1, Math.max(4, 34 * sc * foreshorten), Math.max(2, 6.5 * sc), 0, 0, Math.PI * 2);
        ctx.fill();

        // Highlight ring under player's bet horse!
        if (isSelectedBet) {
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
            ctx.lineWidth = Math.max(1.5, 2.6 * sc);
            ctx.beginPath();
            ctx.ellipse(0, 1, Math.max(6, 39 * sc * foreshorten), Math.max(3, 8.5 * sc), 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Keita 確変 Rainbow / Golden Aura!
        if (horse.isKeita && runnerState.kakuhenActive) {
            const auraR = 46 * sc;
            const hue = (timeSec * 240) % 360;
            const ag = ctx.createRadialGradient(0, -32 * sc, 4 * sc, 0, -32 * sc, auraR);
            ag.addColorStop(0, `hsla(${hue}, 100%, 68%, 0.58)`);
            ag.addColorStop(0.55, `hsla(${(hue + 60) % 360}, 100%, 55%, 0.28)`);
            ag.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = ag;
            ctx.beginPath(); ctx.arc(0, -32 * sc, auraR, 0, Math.PI * 2); ctx.fill();
        }

        ctx.scale(dirSign * sc * foreshorten, sc);
        ctx.translate(0, -31 + gallopBob);
        ctx.rotate(pitchTilt);

        // 2. Flowing Tail (waving behind hindquarters)
        const tailWave = Math.sin(phase * 1.4) * 5;
        ctx.fillStyle = coat.mane;
        ctx.beginPath();
        ctx.moveTo(-24, -6);
        ctx.quadraticCurveTo(-40, -10 + tailWave * 0.5, -48, 2 + tailWave);
        ctx.quadraticCurveTo(-36, 4 + tailWave * 0.4, -24, 0);
        ctx.closePath();
        ctx.fill();

        // 3. Far-side Legs (back pair)
        drawArticulatedHorseLeg(ctx, -18, 4, phase + 1.25, true,  coat, true);
        drawArticulatedHorseLeg(ctx,  17, 4, phase + 4.35, false, coat, true);

        // 4. Sculpted Muscular Equine Barrel, Chest & Hindquarters
        const bodyGrad = ctx.createLinearGradient(0, -15, 0, 11);
        bodyGrad.addColorStop(0, coat.hi);
        bodyGrad.addColorStop(0.48, coat.body);
        bodyGrad.addColorStop(1, coat.shade);
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = 'rgba(15, 10, 6, 0.65)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-24, -5);
        ctx.quadraticCurveTo(-28, 6, -15, 9);   // powerful rounded hindquarters (トモ)
        ctx.quadraticCurveTo(0, 10.5, 16, 8);   // taut racing belly
        ctx.quadraticCurveTo(26, 5, 24, -4);    // broad muscular chest
        ctx.quadraticCurveTo(14, -12, 2, -10);  // withers
        ctx.quadraticCurveTo(-13, -13, -24, -5);// croup
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dapple Gray Spots (芦毛の連銭模様)
        if (coat.dapple) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
            [[-16, -2, 3.2], [-10, 2, 2.8], [-4, -4, 2.6], [4, 1, 3.0], [12, -2, 2.5]].forEach(([dx, dy, dr]) => {
                ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
            });
        }

        // 5. Racing Saddlecloth with Official Gate Color & Number (ゼッケン)
        ctx.fillStyle = wk.bg;
        ctx.strokeStyle = wk.border;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(-10, -10, 17, 13.5, 2); ctx.fill(); ctx.stroke();
        // Girth strap
        ctx.fillStyle = '#18181b';
        ctx.fillRect(1, -10, 2.5, 19);
        ctx.fillStyle = wk.fg;
        ctx.font = '900 10px "Black Ops One", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(horse.gateNum), -2.2, -3);

        // 6. Near-side Legs (front pair)
        drawArticulatedHorseLeg(ctx, -16, 5, phase,        true,  coat, false);
        drawArticulatedHorseLeg(ctx,  18, 5, phase + 3.10, false, coat, false);

        if (horse.isKeita) {
            // =================================================================
            // ★ケンタウロス『ギャンブル兄やん』上半身（富士山Tシャツ＋眼鏡＋赤グローブ）
            // =================================================================
            const pump = Math.sin(phase);
            ctx.save();
            ctx.translate(16, -7);
            ctx.rotate(runnerState.spurting ? 0.34 : 0.22); // Leaning forward like a sprinter!

            // Back pumping arm + red boxing glove
            ctx.strokeStyle = '#e6d3c7'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-2, -16); ctx.lineTo(10 - pump * 7, -10 + pump * 3); ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.arc(11 - pump * 7, -10 + pump * 3, 4.2, 0, Math.PI * 2); ctx.fill();

            // White T-Shirt Torso with Signature Mt. Fuji & Red Sun Graphic!
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.roundRect(-9, -24, 18, 22, 4); ctx.fill(); ctx.stroke();
            // Red Sun
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(3, -15, 3.6, 0, Math.PI * 2); ctx.fill();
            // Blue Mt. Fuji + Snowcap
            ctx.fillStyle = '#1d4ed8';
            ctx.beginPath();
            ctx.moveTo(-7, -4); ctx.lineTo(-1, -15); ctx.lineTo(2, -15); ctx.lineTo(8, -4);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(-1, -15); ctx.lineTo(2, -15); ctx.lineTo(3.5, -11.5); ctx.lineTo(-2.5, -11.5); ctx.closePath(); ctx.fill();

            // Authentic Centaur Human Head (Glasses, Stubble, Neat Black Hair, Gate Headband!)
            ctx.save();
            ctx.translate(1, -25);
            // Neck
            ctx.fillStyle = '#f8ebe3'; ctx.fillRect(-3.5, -3, 7, 5);
            // Head oval
            ctx.fillStyle = '#fdf7f2'; ctx.strokeStyle = '#b89f91'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.ellipse(0.5, -10, 8.2, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Stubble chin shadow
            ctx.fillStyle = 'rgba(71, 85, 105, 0.28)';
            ctx.beginPath(); ctx.arc(1.5, -6, 6.5, 0.1, Math.PI - 0.2); ctx.fill();
            // Black Hair
            ctx.fillStyle = '#18181b';
            ctx.beginPath();
            ctx.moveTo(-8, -11); ctx.quadraticCurveTo(-9, -22, 1, -21);
            ctx.quadraticCurveTo(9, -21, 9, -12); ctx.quadraticCurveTo(3, -16, -8, -11);
            ctx.closePath(); ctx.fill();
            // Gate-colored Racing Headband (鉢巻) with trailing tails!
            ctx.fillStyle = wk.bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 0.8;
            ctx.fillRect(-8, -15.5, 16.5, 3.2); ctx.strokeRect(-8, -15.5, 16.5, 3.2);
            ctx.beginPath();
            ctx.moveTo(-8, -14); ctx.lineTo(-16, -15 + pump * 2.5); ctx.lineTo(-15, -12 + pump * 2.5); ctx.lineTo(-8, -12.5);
            ctx.closePath(); ctx.fill();
            // Signature Rectangular Black Glasses!
            ctx.fillStyle = runnerState.kakuhenActive ? 'rgba(254, 240, 138, 0.85)' : 'rgba(186, 230, 253, 0.45)';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.25;
            ctx.fillRect(1.5, -12.5, 6.8, 4.2); ctx.strokeRect(1.5, -12.5, 6.8, 4.2);
            ctx.beginPath(); ctx.moveTo(-6, -10.5); ctx.lineTo(1.5, -10.5); ctx.stroke();
            // Glasses anime glint when 確変!
            if (runnerState.kakuhenActive) {
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(5, -16); ctx.lineTo(5, -5);
                ctx.moveTo(0, -10.5); ctx.lineTo(10, -10.5);
                ctx.stroke();
            }
            // Shouting mouth when spurting!
            if (runnerState.spurting || runnerState.kakuhenActive) {
                ctx.fillStyle = '#7f1d1d';
                ctx.beginPath(); ctx.ellipse(4.5, -4.5, 3.2, 2.2, 0, 0, Math.PI * 2); ctx.fill();
            }
            // Sweat drop if tired/pulling
            if (runnerState.tired) {
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath(); ctx.arc(-4, -10, 1.8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();

            // Front pumping arm + red boxing glove
            ctx.strokeStyle = '#fdf7f2'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-1, -15); ctx.lineTo(9 + pump * 8, -8 - pump * 4); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.arc(10 + pump * 8, -8 - pump * 4, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        } else {
            // =================================================================
            // ★本格サラブレッド（首・頭部・メンコ・ブリンカー）＆ 騎手（モンキー乗り）
            // =================================================================
            const neckReach = runnerState.spurting ? 3.5 : 0;
            // Flowing Mane
            ctx.fillStyle = coat.mane;
            ctx.beginPath();
            ctx.moveTo(14, -9);
            ctx.quadraticCurveTo(21, -24, 30 + neckReach, -27);
            ctx.lineTo(27 + neckReach, -20);
            ctx.quadraticCurveTo(18, -16, 12, -6);
            ctx.closePath(); ctx.fill();

            // Muscular Arched Equine Neck
            const neckGrad = ctx.createLinearGradient(14, -10, 34 + neckReach, -24);
            neckGrad.addColorStop(0, coat.body);
            neckGrad.addColorStop(1, coat.hi);
            ctx.fillStyle = neckGrad;
            ctx.strokeStyle = 'rgba(15, 10, 6, 0.55)'; ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(14, -8);
            ctx.quadraticCurveTo(24, -22, 31 + neckReach, -27);
            ctx.lineTo(35 + neckReach, -21);
            ctx.quadraticCurveTo(28, -9, 22, 4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Sculpted Thoroughbred Head
            const hx = 32 + neckReach, hy = -24;
            ctx.fillStyle = horse.hasHood ? horse.silk.main : coat.body;
            ctx.beginPath();
            ctx.moveTo(hx - 2, hy - 4);
            ctx.lineTo(hx + 11, hy + 2);
            ctx.quadraticCurveTo(hx + 12, hy + 6, hx + 8, hy + 6.5);
            ctx.lineTo(hx - 2, hy + 3);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // White Blaze (流星)
            if (horse.blaze && !horse.hasHood) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(hx + 2, hy - 2); ctx.lineTo(hx + 10.5, hy + 2.5); ctx.lineTo(hx + 9.5, hy + 4.2); ctx.lineTo(hx + 1, hy);
                ctx.closePath(); ctx.fill();
            }
            // Ears (pinned back during spurt!)
            ctx.fillStyle = horse.hasHood ? horse.silk.sub : coat.shade;
            ctx.beginPath();
            ctx.moveTo(hx - 1, hy - 3);
            ctx.lineTo(hx - (runnerState.spurting ? 5 : 1), hy - 9);
            ctx.lineTo(hx + 2, hy - 3);
            ctx.closePath(); ctx.fill();

            // Blinkers / Eye & Reins
            if (horse.hasBlinkers) {
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(hx + 2.5, hy - 0.5, 2.2, 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.fillStyle = '#09090b';
                ctx.beginPath(); ctx.arc(hx + 3, hy - 0.5, 1.3, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.moveTo(hx + 8, hy + 4); ctx.lineTo(13, -15); ctx.stroke();

            // Aerodynamic Monkey-Mount Jockey!
            const jBob = Math.sin(phase) * 1.4;
            ctx.save();
            ctx.translate(1, -11 + jBob);
            // White breeches + black riding boot in stirrup
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4.0; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(3, 2); ctx.stroke();
            ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(3, 2); ctx.lineTo(-1, 9); ctx.stroke();
            // Patterned Racing Silks Torso (crouched low!)
            ctx.save();
            ctx.rotate(0.55);
            drawSilkPattern(ctx, -6, -14, 13, 14, horse.silk);
            ctx.restore();
            // Jockey Helmet with Official JRA Gate Cap Color + Goggles
            ctx.fillStyle = wk.cap; ctx.strokeStyle = wk.capRim; ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.arc(9, -14, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f5d0b5';
            ctx.beginPath(); ctx.arc(10.8, -12.6, 2.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(10.5, -14.8, 3.8, 2.0);
            // Whip motion during final stretch spurt
            if (runnerState.spurting) {
                const wAng = Math.sin(runnerState.whipPhase || 0) * 0.9;
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(6, -8);
                ctx.lineTo(6 - Math.cos(wAng) * 12, -8 - Math.sin(wAng) * 12);
                ctx.stroke();
            }
            ctx.restore();
        }

        ctx.restore();

        // 7. Crisp Floating Broadcast Gate Number Tag above horse when close enough
        if (sc > 0.34) {
            const tagY = sy - (horse.isKeita ? 68 : 60) * sc;
            const r = Math.max(7.5, Math.min(12.5, 11 * sc));
            ctx.save();
            ctx.fillStyle = wk.bg;
            ctx.strokeStyle = isSelectedBet ? '#fde047' : '#0f172a';
            ctx.lineWidth = isSelectedBet ? 2.2 : 1.4;
            ctx.beginPath(); ctx.arc(sx, tagY, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = wk.fg;
            ctx.font = `900 ${Math.round(r * 1.2)}px "Black Ops One", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(horse.gateNum), sx, tagY + 0.5);

            if (horse.isKeita && sc > 0.45) {
                ctx.font = `900 ${Math.max(8, Math.round(9.5 * sc))}px "Noto Sans JP", sans-serif`;
                ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3;
                const lbl = runnerState.kakuhenActive ? '🔥確変兄やん!!' : '🐎兄やん';
                ctx.strokeText(lbl, sx, tagY - r - 6);
                ctx.fillStyle = runnerState.kakuhenActive ? '#fef08a' : '#86efac';
                ctx.fillText(lbl, sx, tagY - r - 6);
            }
            ctx.restore();
        }
    }

    // =========================================================================
    // TV Broadcast Camera Director (Auto 5-Angle / Side / Straight / Aerial / VTR)
    // =========================================================================
    function computeCamera(race, runnersState, mode, elapsed, isVtr, W, H) {
        const SIM = window.GD_SIM;
        const D = race.distance;

        // Compute leader & pack center distance
        let leadD = 0, packSum = 0;
        for (let i = 0; i < runnersState.length; i++) {
            const d = runnersState[i].dist;
            if (d > leadD) leadD = d;
            packSum += d;
        }
        const avgD = packSum / Math.max(1, runnersState.length);
        const focusD = leadD * 0.72 + avgD * 0.28;
        const focusS = SIM.distToS(D, focusD);
        const leadS = SIM.distToS(D, leadD);
        const rem = D - leadD;

        const fp = SIM.sampleTrack(focusS, 0.48, race.course.id);

        if (isVtr) {
            // Dramatic tight telephoto VTR Finish Line Camera!
            const finP = SIM.sampleTrack(SIM.FINISH_S + 8, 0.0, race.course.id);
            const camPos = { x: finP.x + 14, y: 5.2, z: finP.z + 32 };
            const tgt = { x: Math.min(148, fp.x + 2), y: fp.y + 2.2, z: fp.z };
            return buildCamera(camPos, tgt, 34, W, H);
        }

        if (mode === 'aerial') {
            const camPos = {
                x: fp.x - fp.nx * 78 - fp.tx * 16,
                y: 52,
                z: fp.z - fp.nz * 78 - fp.tz * 16
            };
            return buildCamera(camPos, { x: fp.x, y: fp.y + 1, z: fp.z }, 48, W, H);
        }

        if (mode === 'straight') {
            const finP = SIM.sampleTrack(SIM.FINISH_S + 18, 0.35, race.course.id);
            const camPos = { x: finP.x + 18, y: 7.4, z: finP.z + 44 };
            return buildCamera(camPos, { x: fp.x, y: fp.y + 2.0, z: fp.z }, 38, W, H);
        }

        if (mode === 'side') {
            const camPos = {
                x: fp.x - fp.nx * 54 + fp.tx * 8,
                y: 12.8,
                z: fp.z - fp.nz * 54 + fp.tz * 8
            };
            return buildCamera(camPos, { x: fp.x + fp.tx * 4, y: fp.y + 2.2, z: fp.z + fp.tz * 4 }, 44, W, H);
        }

        // AUTO TV DIRECTOR: Authentic broadcast angle cuts by race segment!
        if (elapsed < 2.4) {
            // 1. Start Gate Diagonal Camera
            const sp = SIM.sampleTrack(SIM.distToS(D, 14), 0.45, race.course.id);
            const camPos = {
                x: sp.x - sp.nx * 38 + sp.tx * 16,
                y: 9.2,
                z: sp.z - sp.nz * 38 + sp.tz * 16
            };
            return buildCamera(camPos, { x: fp.x + fp.tx * 4, y: fp.y + 2.2, z: fp.z + fp.tz * 4 }, 44, W, H);
        }

        if (rem <= 345) {
            // 4. Final Home Stretch Dramatic Broadcast Tower + Low-Angle Finish Pan!
            const finP = SIM.sampleTrack(SIM.FINISH_S, 0.35, race.course.id);
            const blend = Math.max(0, Math.min(1, (345 - rem) / 280));
            const camX = (finP.x - 40) * (1 - blend) + (finP.x + 18) * blend;
            const camY = 10.5 * (1 - blend) + 6.4 * blend;
            const camZ = 48 * (1 - blend) + 36 * blend;
            return buildCamera(
                { x: camX, y: camY, z: camZ },
                { x: Math.min(165, fp.x + 3), y: fp.y + 2.2, z: fp.z },
                41 - blend * 5,
                W, H
            );
        }

        if (rem <= 590) {
            // 3. 4th Corner Sweeping Turn Camera (captures outside charges!)
            const p4 = SIM.sampleTrack(leadS + 26, 0.5, race.course.id);
            const camPos = {
                x: p4.x - p4.nx * 46,
                y: 11.2,
                z: p4.z - p4.nz * 46
            };
            return buildCamera(camPos, { x: fp.x + fp.tx * 5, y: fp.y + 2.2, z: fp.z + fp.tz * 5 }, 44, W, H);
        }

        // 2. Backstretch / 1st-3rd Corner Crane Tracking Camera
        const camPos = {
            x: fp.x - fp.nx * 56 + fp.tx * 10,
            y: 14.2,
            z: fp.z - fp.nz * 56 + fp.tz * 10
        };
        return buildCamera(camPos, { x: fp.x + fp.tx * 4, y: fp.y + 2.2, z: fp.z + fp.tz * 4 }, 44, W, H);
    }

    // =========================================================================
    // Main Race Scene Renderer (Live Race & Slow-Motion VTR Replay!)
    // =========================================================================
    function renderRaceScene(ctx, W, H, race, runnersState, opts) {
        const o = opts || {};
        const SIM = window.GD_SIM;
        const timeSec = o.timeSec || 0;
        const isVtr = !!o.isVtr;
        const camMode = o.camMode || 'auto';
        const betGates = o.betGates || new Set();
        const isRain = (race.weather.id === 'rain' || race.weather.id === 'storm');

        const cam = computeCamera(race, runnersState, camMode, o.elapsed || 0, isVtr, W, H);

        // 1. Sky, Horizon, Mountains & Infield Ground
        drawSkyAndHorizon(ctx, W, H, cam, race, timeSec);

        // 2. Track Surface, Outer Rail, Grandstand, Turf Vision, Furlong Poles, Finish Post
        const trackHandles = drawTrackAndStadium(ctx, cam, race, o.sim, timeSec);

        // 3. Build depth-sorted draw list (Horses + Turf/Dirt Particles)
        const drawList = [];
        for (let i = 0; i < runnersState.length; i++) {
            const rs = runnersState[i];
            const horse = rs.horse || race.horses.find((h) => h.gateNum === rs.gateNum);
            const s = SIM.distToS(race.distance, rs.dist);
            const tp = SIM.sampleTrack(s, rs.lane, race.course.id);
            const proj = projectPt(tp, cam);
            if (!proj) continue;

            // Spawn kickup clods on live race when running
            if (!isVtr && rs.speed > 18 && Math.random() < 0.28) {
                spawnKickup(tp.x, tp.y, tp.z, tp.tx, tp.tz, race.surface, isRain);
            }

            // Screen heading & 3D perspective foreshortening
            const screenRightDot = tp.tx * cam.right.x + tp.tz * cam.right.z;
            const dirSign = screenRightDot >= -0.05 ? 1 : -1;
            const foreshorten = Math.max(0.58, Math.min(1.0, Math.abs(screenRightDot) * 0.85 + 0.25));

            drawList.push({
                kind: 'horse',
                cz: proj.cz,
                sx: proj.sx,
                sy: proj.sy,
                scale: proj.scale,
                rs, horse, dirSign, foreshorten
            });
        }

        for (let i = 0; i < trackParticles.length; i++) {
            const pt = trackParticles[i];
            const proj = projectPt(pt, cam);
            if (!proj) continue;
            drawList.push({ kind: 'part', cz: proj.cz, sx: proj.sx, sy: proj.sy, scale: proj.scale, pt });
        }

        // Far-to-near depth sort!
        drawList.sort((a, b) => b.cz - a.cz);

        for (let i = 0; i < drawList.length; i++) {
            const item = drawList[i];
            if (item.kind === 'part') {
                const r = Math.max(1.2, item.pt.size * item.scale);
                ctx.fillStyle = item.pt.col;
                ctx.globalAlpha = Math.max(0, item.pt.life / item.pt.maxLife);
                ctx.beginPath(); ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = 1;
            } else {
                drawHorseOrKeita(
                    ctx, item.sx, item.sy, item.scale,
                    item.rs, item.horse, item.dirSign, item.foreshorten,
                    timeSec, betGates.has(item.horse.gateNum)
                );
            }
        }

        // 4. Inner rail in foreground (horses run authentically behind inner rail!)
        if (trackHandles && trackHandles.drawInnerRail) {
            trackHandles.drawInnerRail();
        }

        // 5. Weather Rain Overlay
        if (isRain) {
            ctx.save();
            ctx.strokeStyle = race.weather.id === 'storm' ? 'rgba(203, 213, 225, 0.52)' : 'rgba(226, 232, 240, 0.34)';
            ctx.lineWidth = race.weather.id === 'storm' ? 1.8 : 1.2;
            const speedMul = isVtr ? 0.25 : 1.0;
            for (let i = 0; i < rainDrops.length; i++) {
                const d = rainDrops[i];
                d.y = (d.y + d.spd * speedMul) % 1;
                d.x = (d.x - d.spd * 0.28 * speedMul + 1) % 1;
                const rx = d.x * W, ry = d.y * H;
                ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - d.len * 0.28, ry + d.len); ctx.stroke();
            }
            ctx.restore();
        }

        // 6. Goal Camera Flash Burst
        if (o.flashFrames && o.flashFrames > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(o.flashFrames / 14) * 0.65})`;
            ctx.fillRect(0, 0, W, H);
        }

        // 7. Broadcast Slow-Motion VTR Overlay (TV Scanlines + Blinking ● VTR Badge)
        if (isVtr) {
            ctx.save();
            // Subtle cinematic letterbox vignette
            const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.28, W * 0.5, H * 0.5, W * 0.65);
            vig.addColorStop(0, 'rgba(0,0,0,0)');
            vig.addColorStop(1, 'rgba(0,0,0,0.42)');
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, W, H);

            // Subtle TV scanlines
            ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
            for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

            // Top-center VTR REPLAY bug
            const bw = 204, bh = 30, bx = (W - bw) * 0.5, by = 12;
            ctx.fillStyle = 'rgba(9, 13, 24, 0.86)';
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill(); ctx.stroke();
            if (Math.floor(timeSec * 3) % 2 === 0) {
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(bx + 18, by + 15, 5.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 13px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('VTR SLOW REPLAY 0.25x', bx + bw * 0.5 + 8, by + 15.5);
            ctx.restore();
        }
    }

    // =========================================================================
    // Authentic Slit-Camera Photo Finish Overlay (📷 写真判定)
    // =========================================================================
    function renderPhotoFinish(ctx, W, H, race, finishOrder, betGates) {
        ctx.save();
        ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
        ctx.fillRect(0, 0, W, H);

        // Photo strip frame
        const padX = Math.max(18, W * 0.06);
        const padY = Math.max(18, H * 0.11);
        const fw = W - padX * 2;
        const fh = H - padY * 2;

        // Warm vintage photo-finish strip background
        const bg = ctx.createLinearGradient(padX, padY, padX, padY + fh);
        bg.addColorStop(0, '#1f2937');
        bg.addColorStop(0.18, race.surface === 'dirt' ? '#7a5c3e' : '#1f5a29');
        bg.addColorStop(0.85, race.surface === 'dirt' ? '#5e442c' : '#15421d');
        bg.addColorStop(1, '#111827');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(padX, padY, fw, fh, 10); ctx.fill(); ctx.stroke();

        // Clip inside strip
        ctx.save();
        ctx.beginPath(); ctx.roundRect(padX + 2, padY + 2, fw - 4, fh - 4, 8); ctx.clip();

        // Header bar inside photo finish
        ctx.fillStyle = 'rgba(9, 13, 24, 0.90)';
        ctx.fillRect(padX, padY, fw, 36);
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 15px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(`📷 写真判定（PHOTO FINISH） — ${race.grade} ${race.name}`, padX + 14, padY + 18);

        // Red Slit Finish Wire!
        const wireX = padX + fw * 0.72;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(wireX, padY + 36); ctx.lineTo(wireX, padY + fh); ctx.stroke();

        // Draw top 4 finishers aligned accurately by nose-to-wire margin!
        const topN = finishOrder.slice(0, 4);
        const rowH = (fh - 54) / topN.length;
        const pxPerMeter = Math.min(48, fw * 0.068);
        const noseOffsetPx = 50; // Distance from horse center to nose tip at sc≈1.15

        topN.forEach((r, idx) => {
            const ry = padY + 46 + idx * rowH + rowH * 0.74;
            const behindPx = Math.min(fw * 0.56, (r.behindWinnerMeters || 0) * pxPerMeter);
            const horseX = wireX - noseOffsetPx - behindPx;

            // Subtle lane divider
            if (idx > 0) {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(padX, padY + 42 + idx * rowH); ctx.lineTo(padX + fw, padY + 42 + idx * rowH); ctx.stroke();
            }

            const fakeState = {
                stridePhase: 0.45 + idx * 0.9,
                speed: 62,
                spurting: true,
                kakuhenActive: r.kakuhenActive,
                whipPhase: 1.2
            };
            const scalePx = Math.min(13.5, rowH * 0.185);
            drawHorseOrKeita(ctx, horseX, ry, scalePx, fakeState, r.horse, 1, 1, 1.0, betGates && betGates.has(r.gateNum));

            // Right-side official rank & margin stamp
            const badgeX = wireX + 14;
            const badgeY = padY + 42 + idx * rowH + rowH * 0.5;
            const wk = r.horse.waku;
            ctx.fillStyle = idx === 0 ? '#facc15' : (idx === 1 ? '#e2e8f0' : (idx === 2 ? '#fb923c' : '#94a3b8'));
            ctx.font = '900 15px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(`${idx + 1}着`, badgeX, badgeY - 9);

            // Gate square
            ctx.fillStyle = wk.bg; ctx.strokeStyle = wk.border; ctx.lineWidth = 1.2;
            ctx.fillRect(badgeX + 36, badgeY - 19, 20, 20); ctx.strokeRect(badgeX + 36, badgeY - 19, 20, 20);
            ctx.fillStyle = wk.fg; ctx.font = '900 12px "Black Ops One", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(r.gateNum), badgeX + 46, badgeY - 8.5);

            ctx.fillStyle = '#ffffff'; ctx.font = '900 12px "Noto Sans JP", sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(r.horse.name, badgeX + 62, badgeY - 8.5);

            ctx.fillStyle = idx === 0 ? '#fde047' : '#cbd5e1';
            ctx.font = '800 11px "Noto Sans JP", sans-serif';
            const timeStr = `${(r.finishTime + (race.distance / 17.5 - 22)).toFixed(1)}s`;
            ctx.fillText(idx === 0 ? `優勝!!` : `着差: ${r.marginText}`, badgeX, badgeY + 12);
        });

        ctx.restore();
        ctx.restore();
    }

    // =========================================================================
    // Live Paddock Walking Ring Renderer (予想中のパドック生中継！)
    // =========================================================================
    function renderPaddock(ctx, W, H, race, timeSec, betGates) {
        // Lush tree-lined Japanese racecourse paddock ring
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#132a1d');
        bg.addColorStop(0.42, '#1d4d2c');
        bg.addColorStop(1, '#263829');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Paddock dirt/woodchip walking track oval
        const cx = W * 0.5, cy = H * 0.56;
        const rx = W * 0.42, ry = H * 0.34;
        ctx.fillStyle = '#8b6f4e';
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Inner manicured lawn island
        ctx.fillStyle = '#247533';
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.56, ry * 0.48, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Paddock center emblem
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '900 11px "Black Ops One", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`${race.grade} PADDOCK`, cx, cy - 5);
        ctx.fillStyle = '#fde047';
        ctx.font = '800 10px "Noto Sans JP", sans-serif';
        ctx.fillText(`${race.surfaceLabel}${race.distance}m・${race.weather.icon}${race.weather.cond}`, cx, cy + 9);

        // 8 horses calmly walking around the paddock ring (depth-sorted by y!)
        const items = race.horses.map((h, i) => {
            const ang = (i / 8) * Math.PI * 2 + timeSec * 0.24;
            const hx = cx + Math.cos(ang) * (rx * 0.78);
            const hy = cy + Math.sin(ang) * (ry * 0.74);
            const dir = -Math.sin(ang) >= 0 ? 1 : -1;
            const depthScale = 0.78 + ((hy - (cy - ry)) / (ry * 2)) * 0.38;
            return { h, hx, hy, dir, depthScale };
        });
        items.sort((a, b) => a.hy - b.hy);

        items.forEach(({ h, hx, hy, dir, depthScale }) => {
            const walkState = {
                stridePhase: timeSec * 4.2 + h.gateNum * 0.9,
                speed: 14,
                spurting: false,
                kakuhenActive: false,
                tired: h.condition.lv === 0
            };
            drawHorseOrKeita(ctx, hx, hy, 8.8 * depthScale, walkState, h, dir, 0.94, timeSec, betGates && betGates.has(h.gateNum));
        });

        // Live Paddock TV Bug
        ctx.fillStyle = 'rgba(9, 13, 24, 0.82)';
        ctx.beginPath(); ctx.roundRect(10, 8, 126, 22, 5); ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.arc(22, 19, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText('LIVE パドック中継', 31, 19.5);
    }

    // =========================================================================
    // Compact Oval Track Minimap (TV左下・隊列レーダー)
    // =========================================================================
    function drawMinimap(ctx, x, y, w, h, race, runnersState, betGates) {
        const SIM = window.GD_SIM;
        ctx.save();
        ctx.fillStyle = 'rgba(6, 12, 22, 0.76)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();

        const pad = 12;
        const mw = w - pad * 2, mh = h - pad * 2;
        const mapPt = (wx, wz) => ({
            px: x + pad + ((wx + 325) / 650) * mw,
            py: y + pad + ((285 - wz) / 290) * mh
        });

        // Oval outline
        ctx.strokeStyle = race.surface === 'dirt' ? '#d97706' : '#4ade80';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
            const p = SIM.sampleTrack((i / 48) * SIM.LAP_LEN, 0.5, race.course.id);
            const mp = mapPt(p.x, p.z);
            if (i === 0) ctx.moveTo(mp.px, mp.py); else ctx.lineTo(mp.px, mp.py);
        }
        ctx.closePath(); ctx.stroke();

        // Finish line red tick
        const fp = SIM.sampleTrack(SIM.FINISH_S, 0.5, race.course.id);
        const fmp = mapPt(fp.x, fp.z);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(fmp.px - 1.5, fmp.py - 5, 3, 10);

        // Runner dots
        runnersState.forEach((r) => {
            const horse = r.horse || race.horses.find((hh) => hh.gateNum === r.gateNum);
            const p = SIM.sampleTrack(SIM.distToS(race.distance, r.dist), r.lane, race.course.id);
            const mp = mapPt(p.x, p.z);
            const isBet = betGates && betGates.has(horse.gateNum);
            ctx.fillStyle = horse.waku.bg;
            ctx.strokeStyle = isBet ? '#fde047' : '#0f172a';
            ctx.lineWidth = isBet ? 2 : 1;
            ctx.beginPath(); ctx.arc(mp.px, mp.py, isBet ? 4.4 : 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        ctx.restore();
    }

    window.GD_RENDER = {
        clearParticles,
        stepParticles,
        renderRaceScene,
        renderPhotoFinish,
        renderPaddock,
        drawMinimap
    };
})();
