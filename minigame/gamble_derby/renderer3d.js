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
        if (trackParticles.length > 170) trackParticles.splice(0, 16);
        const isDirt = surface === 'dirt';
        const clodCol = isDirt
            ? (isRain ? '#4a321e' : '#8f6944')
            : (isRain ? '#1a3f1d' : '#2c7230');
        // Crisp flying turf/sand clods
        for (let i = 0; i < 2; i++) {
            trackParticles.push({
                x: wx - tx * 1.2 + (Math.random() - 0.5) * 0.8,
                y: wy + 0.22,
                z: wz - tz * 1.2 + (Math.random() - 0.5) * 0.8,
                vx: -tx * (4.5 + Math.random() * 4.5) + (Math.random() - 0.5) * 2.4,
                vy: 2.4 + Math.random() * 3.2,
                vz: -tz * (4.5 + Math.random() * 4.5) + (Math.random() - 0.5) * 2.4,
                size: isDirt ? (0.26 + Math.random() * 0.18) : (0.22 + Math.random() * 0.14),
                col: clodCol,
                soft: false,
                life: 0.40 + Math.random() * 0.22,
                maxLife: 0.62
            });
        }
        // Billowing sand dust / rainy mist puff behind galloping hooves!
        if (isDirt || isRain) {
            trackParticles.push({
                x: wx - tx * 1.6 + (Math.random() - 0.5) * 1.0,
                y: wy + 0.55,
                z: wz - tz * 1.6 + (Math.random() - 0.5) * 1.0,
                vx: -tx * (2.0 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.2,
                vy: 1.0 + Math.random() * 1.4,
                vz: -tz * (2.0 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.2,
                size: isDirt ? (1.15 + Math.random() * 0.75) : (0.95 + Math.random() * 0.55),
                col: isDirt ? (isRain ? 'rgba(110, 84, 58, 0.34)' : 'rgba(218, 186, 148, 0.36)') : 'rgba(226, 232, 240, 0.26)',
                soft: true,
                life: 0.55 + Math.random() * 0.30,
                maxLife: 0.85
            });
        }
    }

    function stepParticles(dt) {
        for (let i = trackParticles.length - 1; i >= 0; i--) {
            const p = trackParticles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.soft) {
                p.size += 1.45 * dt;
                p.vy *= (1 - 2.2 * dt);
            } else {
                p.vy -= 12.5 * dt;
                if (p.y < 0) p.y = 0;
            }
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

        // 1. Realistic Multi-Tier JRA Grandstand & Roof-Mounted TurfVision behind Home Stretch
        //    (Always behind the outer rail z < -(tw+8), so it NEVER crosses between the camera and track!)
        drawGrandstand3D(ctx, cam, race, timeSec);
        drawTurfVision3D(ctx, cam, race, sim);

        // 2. Distant Infield Trees & Scenic Lake (safely far inside oval at z=135..170; auto-culled if close to camera!)
        drawInfieldScenery3D(ctx, cam, race);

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
            if (mc.cz < -35 || mc.cz > 480) continue;
            quads.push({ i, s0, s1, p0In, p0Out, p1In, p1Out, cz: mc.cz });
        }
        quads.sort((a, b) => b.cz - a.cz);

        // Authentic JRA Turf (rich emerald mowed lawn) vs. Real Dirt (smooth sandy cushion, NO checkerboard stripes!)
        const turfLight = wet >= 2 ? '#1e5b27' : (wet === 1 ? '#297a33' : '#33983e');
        const turfDark  = wet >= 2 ? '#17491f' : (wet === 1 ? '#21672a' : '#288133');
        const dirtBaseA = wet >= 2 ? '#6b4c31' : (wet === 1 ? '#9b744d' : '#c0986c');
        const dirtBaseB = wet >= 2 ? '#66482e' : (wet === 1 ? '#967049' : '#bc9468'); // subtle organic variance

        for (let k = 0; k < quads.length; k++) {
            const q = quads[k];
            const poly = projectPoly3D([q.p0In, q.p0Out, q.p1Out, q.p1In], cam, 1.2);
            if (!poly) continue;
            const col = isDirt
                ? (q.i % 2 === 0 ? dirtBaseA : dirtBaseB)
                : (q.i % 2 === 0 ? turfLight : turfDark);
            fillPoly2D(ctx, poly, col, null, 0);

            if (isDirt) {
                // Realistic longitudinal dirt harrow bands & compacted darker rail cushion!
                const innerCushion = projectPoly3D([
                    q.p0In,
                    SIM.sampleTrack(q.s0, 0.22, race.course.id),
                    SIM.sampleTrack(q.s1, 0.22, race.course.id),
                    q.p1In
                ], cam, 1.2);
                if (innerCushion) fillPoly2D(ctx, innerCushion, 'rgba(58, 34, 14, 0.14)', null, 0);

                const midHarrow = projectPoly3D([
                    SIM.sampleTrack(q.s0, 0.38, race.course.id),
                    SIM.sampleTrack(q.s0, 0.62, race.course.id),
                    SIM.sampleTrack(q.s1, 0.62, race.course.id),
                    SIM.sampleTrack(q.s1, 0.38, race.course.id)
                ], cam, 1.2);
                if (midHarrow) fillPoly2D(ctx, midHarrow, 'rgba(255, 240, 215, 0.08)', null, 0);

                const outerCushion = projectPoly3D([
                    SIM.sampleTrack(q.s0, 0.84, race.course.id),
                    q.p0Out,
                    q.p1Out,
                    SIM.sampleTrack(q.s1, 0.84, race.course.id)
                ], cam, 1.2);
                if (outerCushion) fillPoly2D(ctx, outerCushion, 'rgba(65, 38, 16, 0.12)', null, 0);
            } else {
                // Subtle longitudinal mowing sheen on lush turf
                const midBand = projectPoly3D([
                    SIM.sampleTrack(q.s0, 0.34, race.course.id),
                    SIM.sampleTrack(q.s0, 0.66, race.course.id),
                    SIM.sampleTrack(q.s1, 0.66, race.course.id),
                    SIM.sampleTrack(q.s1, 0.34, race.course.id)
                ], cam, 1.2);
                if (midBand) fillPoly2D(ctx, midBand, 'rgba(255,255,255,0.045)', null, 0);
            }

            // Grounded rail shadow strips along both inner & outer rails
            const inShadow = projectPoly3D([
                q.p0In,
                SIM.sampleTrack(q.s0, 0.045, race.course.id),
                SIM.sampleTrack(q.s1, 0.045, race.course.id),
                q.p1In
            ], cam, 1.2);
            if (inShadow) fillPoly2D(ctx, inShadow, 'rgba(0,0,0,0.18)', null, 0);

            const outShadow = projectPoly3D([
                SIM.sampleTrack(q.s0, 0.955, race.course.id),
                q.p0Out,
                q.p1Out,
                SIM.sampleTrack(q.s1, 0.955, race.course.id)
            ], cam, 1.2);
            if (outShadow) fillPoly2D(ctx, outShadow, 'rgba(0,0,0,0.16)', null, 0);
        }

        // 4. White JRA Running Rails (内ラチ & 外ラチ) + Green Trackside Hedge + Posts
        const drawRail = (laneEdge) => {
            for (let k = 0; k < quads.length; k++) {
                const q = quads[k];
                if (q.cz > 280) continue;
                const a = laneEdge === 0 ? q.p0In : q.p0Out;
                const b = laneEdge === 0 ? q.p1In : q.p1Out;
                // Subtle low manicured hedge just outside the outer rail!
                if (laneEdge === 1 && q.cz < 220) {
                    const h0 = SIM.sampleTrack(q.s0, 1.045, race.course.id);
                    const h1 = SIM.sampleTrack(q.s1, 1.045, race.course.id);
                    const hedgePoly = projectPoly3D([
                        { x: h0.x, y: h0.y, z: h0.z },
                        { x: h1.x, y: h1.y, z: h1.z },
                        { x: h1.x, y: h1.y + 1.05, z: h1.z },
                        { x: h0.x, y: h0.y + 1.05, z: h0.z }
                    ], cam, 1.4);
                    if (hedgePoly) fillPoly2D(ctx, hedgePoly, '#184e24', 'rgba(10,35,16,0.45)', 0.8);
                }
                const pa = projectPt({ x: a.x, y: a.y + 1.22, z: a.z }, cam);
                const pb = projectPt({ x: b.x, y: b.y + 1.22, z: b.z }, cam);
                const paLow = projectPt({ x: a.x, y: a.y + 0.65, z: a.z }, cam);
                const pbLow = projectPt({ x: b.x, y: b.y + 0.65, z: b.z }, cam);
                if (pa && pb) {
                    // Under-shadow of top rail bar for 3D plastic tube thickness
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
                    ctx.lineWidth = Math.max(1.8, Math.min(5.2, pa.scale * 0.30));
                    ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy + 1.2); ctx.lineTo(pb.sx, pb.sy + 1.2); ctx.stroke();

                    ctx.strokeStyle = 'rgba(248, 250, 252, 0.96)';
                    ctx.lineWidth = Math.max(1.3, Math.min(4.0, pa.scale * 0.22));
                    ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
                }
                if (paLow && pbLow && q.cz < 160) {
                    ctx.strokeStyle = 'rgba(226, 232, 240, 0.58)';
                    ctx.lineWidth = Math.max(0.9, Math.min(2.2, paLow.scale * 0.11));
                    ctx.beginPath(); ctx.moveTo(paLow.sx, paLow.sy); ctx.lineTo(pbLow.sx, pbLow.sy); ctx.stroke();
                }
                const pBot = projectPt({ x: a.x, y: a.y, z: a.z }, cam);
                if (pa && pBot && q.cz < 195) {
                    ctx.strokeStyle = 'rgba(203, 213, 225, 0.84)';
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
            ctx.strokeStyle = '#b91c1c';
            ctx.lineWidth = Math.max(2, sc * 0.28);
            ctx.beginPath(); ctx.moveTo(pBot.sx, pBot.sy); ctx.lineTo(pTop.sx, pTop.sy); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 1.6;
            const bw = Math.max(20, sc * 2.3), bh = Math.max(11, sc * 1.15);
            ctx.beginPath(); ctx.roundRect(pTop.sx - bw * 0.5, pTop.sy - bh * 0.5, bw, bh, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.font = `900 ${Math.max(8, Math.round(sc * 0.72))}px "Black Ops One", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(remM), pTop.sx, pTop.sy + 0.5);
        });

        // 6. Authentic JRA-Style Finish Line & Ornate Goal Mirror Posts (ゴール板!)
        const fIn  = SIM.sampleTrack(SIM.FINISH_S, 0.0, race.course.id);
        const fOut = SIM.sampleTrack(SIM.FINISH_S, 1.0, race.course.id);
        const pfIn  = projectPt(fIn, cam);
        const pfOut = projectPt(fOut, cam);

        const drawGoalPost = (gp, isInner) => {
            const pb = projectPt(gp, cam);
            const pt = projectPt({ x: gp.x, y: gp.y + 6.4, z: gp.z }, cam);
            if (!pb || !pt || pb.cz > 280) return;
            const sc = pb.scale;
            // Base pedestal
            ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(pb.sx, pb.sy, Math.max(3.5, sc * 0.62), Math.max(1.8, sc * 0.24), 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            // Tapered white ornamental pillar with metallic edge
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = Math.max(3.6, sc * 0.46);
            ctx.beginPath(); ctx.moveTo(pb.sx, pb.sy); ctx.lineTo(pt.sx, pt.sy); ctx.stroke();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = Math.max(2.4, sc * 0.34);
            ctx.beginPath(); ctx.moveTo(pb.sx, pb.sy); ctx.lineTo(pt.sx, pt.sy); ctx.stroke();
            // Gold ring collar midway
            const midY = (pb.sy + pt.sy) * 0.5;
            ctx.fillStyle = '#facc15';
            ctx.fillRect(pb.sx - Math.max(2.5, sc * 0.32), midY, Math.max(5, sc * 0.64), Math.max(2, sc * 0.22));
            // Ornate circular Gold-Rimmed JRA Goal Crest!
            const cr = Math.max(7.5, sc * 1.48);
            const crestFill = race.grade === 'KI' ? '#7e22ce' : (race.grade === 'GI' ? '#b91c1c' : '#15803d');
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(pt.sx + 1.5, pt.sy + 1.5, cr + 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = crestFill;
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = Math.max(2.0, sc * 0.26);
            ctx.beginPath(); ctx.arc(pt.sx, pt.sy, cr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.lineWidth = Math.max(0.8, sc * 0.08);
            ctx.beginPath(); ctx.arc(pt.sx, pt.sy, cr * 0.78, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = `900 ${Math.max(7, Math.round(cr * 0.70))}px "Black Ops One", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(isInner ? 'GOAL' : race.grade, pt.sx, pt.sy + 0.5);
        };

        if (pfIn && pfOut && pfIn.cz < 290) {
            // Crisp white painted finish stripe on turf/dirt
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
            ctx.lineWidth = Math.max(2.2, pfIn.scale * 0.36);
            ctx.beginPath(); ctx.moveTo(pfIn.sx, pfIn.sy); ctx.lineTo(pfOut.sx, pfOut.sy); ctx.stroke();
            drawGoalPost(fOut, false); // Outer goal post behind horses
        }

        // 7. Starting Gate (スターティングゲート) at startS
        if (sim && (sim.phase === 'gate' || (sim.time - sim.gateOpenTime) < 4.0)) {
            drawStartingGate3D(ctx, cam, race, sim);
        }

        return {
            drawInnerRail: () => {
                drawRail(0);
                if (pfIn && pfOut && pfIn.cz < 290) drawGoalPost(fIn, true);
            }
        };
    }

    function drawInfieldScenery3D(ctx, cam, race) {
        // Lush infield park trees & calm pond in center of oval (z = 135..165, x = -90..+90)
        // Strictly depth-guarded so trees only appear gracefully in the mid/far distance and NEVER block horses!
        const pond = projectPoly3D([
            { x: -42, y: 0.05, z: 128 },
            { x: 32,  y: 0.05, z: 128 },
            { x: 46,  y: 0.05, z: 158 },
            { x: -52, y: 0.05, z: 158 }
        ], cam, 22);
        if (pond) {
            fillPoly2D(ctx, pond, race.weather.id === 'sunset' ? 'rgba(180, 110, 95, 0.55)' : 'rgba(30, 102, 152, 0.62)', 'rgba(226, 232, 240, 0.35)', 1.2);
        }

        const trees = [
            { x: -115, z: 145, h: 11, r: 5.5 }, { x: -95, z: 152, h: 13, r: 6.2 },
            { x: -72,  z: 142, h: 10, r: 5.0 }, { x: 64,  z: 146, h: 12, r: 5.8 },
            { x: 88,   z: 150, h: 14, r: 6.5 }, { x: 112, z: 140, h: 11, r: 5.4 },
            { x: -18,  z: 172, h: 12, r: 6.0 }, { x: 18,  z: 174, h: 11, r: 5.5 }
        ];
        const visible = [];
        for (let i = 0; i < trees.length; i++) {
            const tr = trees[i];
            const pb = projectPt({ x: tr.x, y: 0, z: tr.z }, cam);
            // Must be at least 55m away from camera so it stays purely scenic background!
            if (!pb || pb.cz < 55 || pb.cz > 420) continue;
            visible.push({ tr, pb });
        }
        visible.sort((a, b) => b.pb.cz - a.pb.cz);
        visible.forEach(({ tr, pb }) => {
            const sc = pb.scale;
            const pt = projectPt({ x: tr.x, y: tr.h, z: tr.z }, cam);
            if (!pt) return;
            // Trunk
            ctx.strokeStyle = '#3f2a1d';
            ctx.lineWidth = Math.max(1.8, sc * 0.9);
            ctx.beginPath(); ctx.moveTo(pb.sx, pb.sy); ctx.lineTo(pt.sx, pt.sy + sc * 2.5); ctx.stroke();
            // Layered leafy canopy
            const cr = Math.max(4, sc * tr.r);
            const g = ctx.createRadialGradient(pt.sx - cr * 0.25, pt.sy - cr * 0.25, cr * 0.1, pt.sx, pt.sy, cr);
            g.addColorStop(0, race.weather.id === 'sunset' ? '#4d7c3f' : '#4a9e48');
            g.addColorStop(0.65, '#1e5c2b');
            g.addColorStop(1, '#0f3318');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, cr, 0, Math.PI * 2);
            ctx.arc(pt.sx - cr * 0.55, pt.sy + cr * 0.3, cr * 0.68, 0, Math.PI * 2);
            ctx.arc(pt.sx + cr * 0.55, pt.sy + cr * 0.25, cr * 0.65, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function drawGrandstand3D(ctx, cam, race, timeSec) {
        // Architectural JRA Multi-Tier Grandstand behind Home Stretch outer rail!
        // Only drawn when camera is on the infield side (cam.pos.z > baseZ + 6) so we never clip through its back!
        const tw = (window.GD_SIM && window.GD_SIM.getTrackWidth) ? window.GD_SIM.getTrackWidth() : 36;
        const baseZ = -(tw + 12);
        if (cam.pos.z <= baseZ + 8) return;

        const xL = -160, xR = 162;

        // 1. Concrete Foundation Wall & Trackside Sponsor Fascia (y = 0..4)
        const baseWall = projectPoly3D([
            { x: xL, y: 0, z: baseZ }, { x: xR, y: 0, z: baseZ },
            { x: xR, y: 4.0, z: baseZ }, { x: xL, y: 4.0, z: baseZ }
        ], cam, 3.0);
        if (baseWall) fillPoly2D(ctx, baseWall, '#cbd5e1', '#475569', 1.2);

        // 2. Lower Sloped Grandstand Seating Bowl (y = 4..13, z = baseZ -> baseZ - 9)
        const lowerDeck = projectPoly3D([
            { x: xL, y: 4.0, z: baseZ }, { x: xR, y: 4.0, z: baseZ },
            { x: xR, y: 13.0, z: baseZ - 9 }, { x: xL, y: 13.0, z: baseZ - 9 }
        ], cam, 3.0);
        if (lowerDeck) fillPoly2D(ctx, lowerDeck, '#1e293b', '#0f172a', 1.2);

        // 3. Glass VIP Skybox & Concourse Level (y = 13..18.5)
        const glassDeck = projectPoly3D([
            { x: xL + 4, y: 13.0, z: baseZ - 9 }, { x: xR - 4, y: 13.0, z: baseZ - 9 },
            { x: xR - 4, y: 18.5, z: baseZ - 9 }, { x: xL + 4, y: 18.5, z: baseZ - 9 }
        ], cam, 3.0);
        if (glassDeck) {
            fillPoly2D(ctx, glassDeck, race.weather.id === 'sunset' ? '#3b2d4a' : '#16314c', '#94a3b8', 1.2);
            // Vertical architectural glass mullions
            for (let gx = xL + 16; gx < xR - 12; gx += 18) {
                const gb = projectPt({ x: gx, y: 13.0, z: baseZ - 8.8 }, cam);
                const gt = projectPt({ x: gx, y: 18.5, z: baseZ - 8.8 }, cam);
                if (gb && gt && gb.cz < 380) {
                    ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
                    ctx.lineWidth = Math.max(0.8, gb.scale * 0.14);
                    ctx.beginPath(); ctx.moveTo(gb.sx, gb.sy); ctx.lineTo(gt.sx, gt.sy); ctx.stroke();
                }
            }
        }

        // 4. Upper Tier Seating Deck (y = 18.5..26, z = baseZ - 9 -> baseZ - 16)
        const upperDeck = projectPoly3D([
            { x: xL + 4, y: 18.5, z: baseZ - 9 }, { x: xR - 4, y: 18.5, z: baseZ - 9 },
            { x: xR - 4, y: 26.0, z: baseZ - 16 }, { x: xL + 4, y: 26.0, z: baseZ - 16 }
        ], cam, 3.0);
        if (upperDeck) fillPoly2D(ctx, upperDeck, '#253347', '#0f172a', 1.2);

        // 5. Dense, Realistic Multi-Row Spectator Crowd (subtle natural scale, NOT giant polka dots!)
        const crowdPalette = ['#e2e8f0', '#cbd5e1', '#94a3b8', '#fca5a5', '#fde68a', '#93c5fd', '#fdba74', '#475569'];
        const drawCrowdRows = (yStart, yEnd, zStart, zEnd, rows) => {
            for (let r = 0; r < rows; r++) {
                const f = (r + 0.5) / rows;
                const ry = yStart + (yEnd - yStart) * f;
                const rz = zStart + (zEnd - zStart) * f + 0.3;
                // Continuous horizontal bench row shadow
                const ra = projectPt({ x: xL + 6, y: ry - 0.3, z: rz }, cam);
                const rb = projectPt({ x: xR - 6, y: ry - 0.3, z: rz }, cam);
                if (ra && rb && ra.cz < 360) {
                    ctx.strokeStyle = 'rgba(2, 6, 23, 0.38)';
                    ctx.lineWidth = Math.max(0.8, ra.scale * 0.18);
                    ctx.beginPath(); ctx.moveTo(ra.sx, ra.sy); ctx.lineTo(rb.sx, rb.sy); ctx.stroke();
                }
                for (let cx = xL + 8; cx < xR - 8; cx += 4.6) {
                    const hash = Math.abs(Math.floor(cx * 7 + r * 31));
                    if (hash % 5 === 0) continue; // natural empty seats
                    const bob = Math.sin(timeSec * 5.5 + hash) * 0.22;
                    const pp = projectPt({ x: cx + (hash % 3) * 0.4, y: ry + bob, z: rz }, cam);
                    if (!pp || pp.cz > 340) continue;
                    const rad = Math.max(0.9, Math.min(2.6, pp.scale * 0.26));
                    ctx.fillStyle = crowdPalette[hash % crowdPalette.length];
                    ctx.fillRect(pp.sx - rad, pp.sy - rad * 1.2, rad * 2, rad * 2.2);
                }
            }
        };
        drawCrowdRows(4.6, 12.6, baseZ, baseZ - 9, 5);
        drawCrowdRows(19.0, 25.4, baseZ - 9, baseZ - 16, 4);

        // 6. Sleek White Cantilevered Stadium Roof Canopy + Steel Columns + Glowing Floodlights!
        const roofUnderside = projectPoly3D([
            { x: xL - 4, y: 27.5, z: baseZ - 17 }, { x: xR + 4, y: 27.5, z: baseZ - 17 },
            { x: xR + 4, y: 30.2, z: baseZ - 2 },  { x: xL - 4, y: 30.2, z: baseZ - 2 }
        ], cam, 3.0);
        if (roofUnderside) fillPoly2D(ctx, roofUnderside, '#cbd5e1', '#64748b', 1.2);

        const roofFascia = projectPoly3D([
            { x: xL - 4, y: 30.2, z: baseZ - 2 }, { x: xR + 4, y: 30.2, z: baseZ - 2 },
            { x: xR + 4, y: 32.4, z: baseZ - 2 }, { x: xL - 4, y: 32.4, z: baseZ - 2 }
        ], cam, 3.0);
        if (roofFascia) fillPoly2D(ctx, roofFascia, '#f8fafc', '#94a3b8', 1.2);

        // Roof edge floodlight clusters
        for (let lx = xL + 20; lx <= xR - 20; lx += 45) {
            const lp = projectPt({ x: lx, y: 33.4, z: baseZ - 2 }, cam);
            if (!lp || lp.cz > 380) continue;
            const lr = Math.max(2.5, lp.scale * 0.9);
            const lg = ctx.createRadialGradient(lp.sx, lp.sy, 1, lp.sx, lp.sy, lr * 3.2);
            lg.addColorStop(0, 'rgba(255, 255, 240, 0.90)');
            lg.addColorStop(0.4, 'rgba(254, 249, 195, 0.32)');
            lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath(); ctx.arc(lp.sx, lp.sy, lr * 3.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(lp.sx - lr, lp.sy - lr * 0.4, lr * 2, lr * 0.8);
        }

        // 7. Grandstand Front Grade Banner Ribbon (y = 12.2..14.0, clean fascia)
        const bannerPoly = projectPoly3D([
            { x: xL + 2, y: 12.2, z: baseZ - 8.6 }, { x: xR - 2, y: 12.2, z: baseZ - 8.6 },
            { x: xR - 2, y: 14.0, z: baseZ - 8.6 }, { x: xL + 2, y: 14.0, z: baseZ - 8.6 }
        ], cam, 3.0);
        if (bannerPoly) {
            fillPoly2D(ctx, bannerPoly, race.grade === 'KI' ? '#581c87' : (race.grade === 'GI' ? '#991b1b' : '#065f46'), '#fde047', 1.3);
        }
    }

    function drawTurfVision3D(ctx, cam, race, sim) {
        // Stadium LED Turf Vision mounted cleanly BEYOND the outer rail past the finish line!
        // Positioned at x = +194, z = -(tw + 11), facing +z toward the infield camera:
        // GUARANTEED never to pass between the camera and the horses!
        const tw = (window.GD_SIM && window.GD_SIM.getTrackWidth) ? window.GD_SIM.getTrackWidth() : 36;
        const vx = 192;
        const vz = -(tw + 11);
        if (cam.pos.z <= vz + 14) return; // Never render backside!

        const pCenter = projectPt({ x: vx, y: 15, z: vz }, cam);
        if (!pCenter || pCenter.cz > 420 || pCenter.cz < 32) return;

        // Twin steel support pylons
        [vx - 14, vx + 14].forEach((px) => {
            const p0 = projectPt({ x: px, y: 0, z: vz }, cam);
            const p1 = projectPt({ x: px, y: 8.5, z: vz }, cam);
            if (p0 && p1) {
                ctx.strokeStyle = '#475569';
                ctx.lineWidth = Math.max(2.5, p0.scale * 1.1);
                ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
            }
        });

        const board = projectPoly3D([
            { x: vx - 22, y: 8,  z: vz },
            { x: vx + 22, y: 8,  z: vz },
            { x: vx + 22, y: 23, z: vz },
            { x: vx - 22, y: 23, z: vz }
        ], cam, 18.0);
        if (!board) return;
        fillPoly2D(ctx, board, '#090d16', '#94a3b8', 2);

        const screen = projectPoly3D([
            { x: vx - 20, y: 9.2,  z: vz + 0.25 },
            { x: vx + 20, y: 9.2,  z: vz + 0.25 },
            { x: vx + 20, y: 21.8, z: vz + 0.25 },
            { x: vx - 20, y: 21.8, z: vz + 0.25 }
        ], cam, 18.0);
        if (screen) {
            fillPoly2D(ctx, screen, '#081b33', '#38bdf8', 1.2);
            const ptTxt = projectPt({ x: vx, y: 15.6, z: vz + 0.35 }, cam);
            if (ptTxt && ptTxt.scale > 1.5 && ptTxt.scale < 12) {
                ctx.save();
                ctx.beginPath();
                ctx.moveTo(screen[0].sx, screen[0].sy);
                for (let i = 1; i < screen.length; i++) ctx.lineTo(screen[i].sx, screen[i].sy);
                ctx.closePath();
                ctx.clip();
                ctx.fillStyle = '#fde047';
                ctx.font = `900 ${Math.max(8, Math.round(ptTxt.scale * 1.9))}px "Noto Sans JP", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(`${race.grade} ${race.name}`, ptTxt.sx, ptTxt.sy - ptTxt.scale * 1.4);
                ctx.fillStyle = '#a7f3d0';
                ctx.font = `900 ${Math.max(7, Math.round(ptTxt.scale * 1.35))}px monospace`;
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

        // Dynamic N stall dividers + official JRA bracket gate numbers (8〜18頭フルゲート対応!)
        const N = race.horses.length || 8;
        for (let g = 0; g <= N; g++) {
            const lane = 0.02 + (g / N) * 0.96;
            const gp = SIM.sampleTrack(startS, lane, race.course.id);
            const pb = projectPt(gp, cam);
            const pt = projectPt({ x: gp.x, y: gp.y + 4.2, z: gp.z }, cam);
            if (pb && pt) {
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = Math.max(1.2, pb.scale * 0.14);
                ctx.beginPath(); ctx.moveTo(pb.sx, pb.sy); ctx.lineTo(pt.sx, pt.sy); ctx.stroke();
            }
            if (g < N) {
                const h = race.horses[g];
                const gm = SIM.sampleTrack(startS, 0.02 + ((g + 0.5) / N) * 0.96, race.course.id);
                const pm = projectPt({ x: gm.x, y: gm.y + 4.2, z: gm.z }, cam);
                if (pm && pm.scale > 2.0) {
                    const wk = (h && h.waku) || SIM.WAKU_COLORS[g % 8];
                    const sz = Math.max(7, pm.scale * (N >= 14 ? 0.65 : 0.85));
                    ctx.fillStyle = wk.bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1;
                    ctx.fillRect(pm.sx - sz * 0.5, pm.sy - sz * 0.5, sz, sz);
                    ctx.strokeRect(pm.sx - sz * 0.5, pm.sy - sz * 0.5, sz, sz);
                    ctx.fillStyle = wk.fg;
                    ctx.font = `900 ${Math.max(6.5, Math.round(sz * 0.68))}px "Black Ops One", sans-serif`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(String(g + 1), pm.sx, pm.sy);
                }
                if (!gateOpen) {
                    const d1 = SIM.sampleTrack(startS + 1.4, 0.02 + ((g + 0.08) / N) * 0.96, race.course.id);
                    const d2 = SIM.sampleTrack(startS + 1.4, 0.02 + ((g + 0.92) / N) * 0.96, race.course.id);
                    const dPoly = projectPoly3D([
                        { x: d1.x, y: d1.y + 0.4, z: d1.z },
                        { x: d2.x, y: d2.y + 0.4, z: d2.z },
                        { x: d2.x, y: d2.y + 2.4, z: d2.z },
                        { x: d1.x, y: d1.y + 2.4, z: d1.z }
                    ], cam, 1.5);
                    if (dPoly) fillPoly2D(ctx, dPoly, 'rgba(226, 232, 240, 0.55)', '#475569', 1.1);
                }
            }
        }
    }

    // =========================================================================
    // Volumetric 3D-Shaded Thoroughbred, Centaur & 24 Varied-Size KI Species Renderer
    // =========================================================================
    function drawTaperedLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke) {
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        if (len < 0.2) return;
        const ang = Math.atan2(dy, dx);
        ctx.beginPath();
        ctx.arc(x1, y1, r1, ang + Math.PI * 0.5, ang + Math.PI * 1.5, false);
        ctx.arc(x2, y2, r2, ang - Math.PI * 0.5, ang + Math.PI * 0.5, false);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 0.85;
            ctx.stroke();
        }
    }

    // Sculpted, tapered anatomical horse leg (muscular gaskin/forearm -> knee/hock -> cannon -> fetlock -> hoof)
    function drawArticulatedHorseLeg(ctx, hipX, hipY, phase, isHind, coat, isFar, ox, oy) {
        const s1 = Math.sin(phase);
        const c1 = Math.cos(phase);
        const upperLen = isHind ? 15.8 : 14.8;
        const lowerLen = isHind ? 15.2 : 14.8;

        const baseUpperAng = isHind ? (Math.PI * 0.58 + s1 * 0.62) : (Math.PI * 0.46 + s1 * 0.68);
        const kneeBend = isHind
            ? (-0.42 - Math.max(0, -c1) * 0.72)
            : (0.28 + Math.max(0, c1) * 0.95);
        const lowerAng = baseUpperAng + kneeBend;

        const hx = hipX + (ox || 0), hy = hipY + (oy || 0);
        const kx = hx + Math.cos(baseUpperAng) * upperLen;
        const ky = hy + Math.sin(baseUpperAng) * upperLen;
        const fx = kx + Math.cos(lowerAng) * lowerLen;
        const fy = ky + Math.sin(lowerAng) * lowerLen;

        const mainCol = isFar ? coat.shade : coat.body;
        const outline = isFar ? 'rgba(10, 6, 4, 0.55)' : 'rgba(15, 10, 6, 0.72)';

        // 1. Sculpted muscular upper leg (thick at hip/shoulder, tapering to hock/knee)
        const upGrad = ctx.createLinearGradient(hx - 4, hy, kx + 4, ky);
        upGrad.addColorStop(0, isFar ? coat.shade : coat.hi);
        upGrad.addColorStop(0.55, mainCol);
        upGrad.addColorStop(1, coat.shade);
        drawTaperedLimb(ctx, hx, hy, kx, ky, isHind ? 5.6 : 4.4, isHind ? 2.7 : 2.3, upGrad, outline);

        // 2. Knee / Hock joint highlight
        ctx.fillStyle = mainCol;
        ctx.beginPath(); ctx.arc(kx, ky, isHind ? 2.8 : 2.4, 0, Math.PI * 2); ctx.fill();

        // 3. Slender athletic cannon bone
        const midX = kx + (fx - kx) * 0.66;
        const midY = ky + (fy - ky) * 0.66;
        drawTaperedLimb(ctx, kx, ky, midX, midY, isHind ? 2.3 : 2.0, 1.5, mainCol, outline);

        // 4. White racing sock / pastern + fetlock bulge
        const sockCol = isFar ? '#cbd5e1' : coat.sock;
        drawTaperedLimb(ctx, midX, midY, fx, fy, 1.75, 1.45, sockCol, outline);
        ctx.fillStyle = sockCol;
        ctx.beginPath(); ctx.arc(midX + (fx - midX) * 0.45, midY + (fy - midY) * 0.45, 1.85, 0, Math.PI * 2); ctx.fill();

        // 5. Angled glossy black hoof
        ctx.fillStyle = '#141110';
        ctx.beginPath();
        ctx.moveTo(fx - 2.2, fy - 1.2);
        ctx.lineTo(fx + 3.4, fy - 0.6);
        ctx.lineTo(fx + 4.2, fy + 2.0);
        ctx.lineTo(fx - 2.4, fy + 2.0);
        ctx.closePath();
        ctx.fill();
        if (!isFar) {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(fx - 0.4, fy - 0.6, 2.0, 1.0);
        }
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
        // Subtle 3D cloth lighting across jockey torso
        const sh = ctx.createLinearGradient(x, y, x, y + h);
        sh.addColorStop(0, 'rgba(255,255,255,0.28)');
        sh.addColorStop(0.55, 'rgba(255,255,255,0)');
        sh.addColorStop(1, 'rgba(0,0,0,0.34)');
        ctx.fillStyle = sh;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
    }

    // =========================================================================
    // KI Chaos Grand Prix — 24 Hilarious & Varied-Size Species Renderers!
    // =========================================================================
    function drawBipedLeg(ctx, hx, hy, phase, len1, len2, pantCol, shoeCol, w) {
        const s = Math.sin(phase), c = Math.cos(phase);
        const a1 = Math.PI * 0.5 + s * 0.78;
        const a2 = a1 + Math.max(0.12, (0.5 - c * 0.5) * 1.15);
        const kx = hx + Math.cos(a1) * len1, ky = hy + Math.sin(a1) * len1;
        const fx = kx + Math.cos(a2) * len2, fy = ky + Math.sin(a2) * len2;
        const rBase = (w || 5.2) * 0.52;
        drawTaperedLimb(ctx, hx, hy, kx, ky, rBase, rBase * 0.78, pantCol, 'rgba(0,0,0,0.45)');
        drawTaperedLimb(ctx, kx, ky, fx, fy, rBase * 0.76, rBase * 0.56, pantCol, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = shoeCol;
        ctx.beginPath(); ctx.ellipse(fx + 2.4, fy + 0.5, 4.8, 2.7, 0.1, 0, Math.PI * 2); ctx.fill();
    }

    function drawBipedArm(ctx, sx, sy, phase, len1, len2, sleeveCol, handCol, w, poseMode) {
        let ex, ey, hx, hy;
        if (poseMode === 'zombie') {
            const sway = Math.sin(phase) * 3.2;
            ex = sx + 11; ey = sy - 2 + sway * 0.4;
            hx = sx + 22; hy = sy - 3 + sway;
        } else if (poseMode === 'ninja') {
            // Iconic Naruto-run arms swept straight back!
            const flutter = Math.sin(phase * 2) * 2.5;
            ex = sx - 11; ey = sy - 1 + flutter * 0.5;
            hx = sx - 23; hy = sy - 4 + flutter;
        } else {
            const s = Math.sin(phase);
            const a1 = Math.PI * 0.5 + s * 0.85;
            const a2 = a1 - 1.15;
            ex = sx + Math.cos(a1) * len1; ey = sy + Math.sin(a1) * len1;
            hx = ex + Math.cos(a2) * len2; hy = ey + Math.sin(a2) * len2;
        }
        const rBase = (w || 4.0) * 0.5;
        drawTaperedLimb(ctx, sx, sy, ex, ey, rBase, rBase * 0.82, sleeveCol, 'rgba(0,0,0,0.4)');
        drawTaperedLimb(ctx, ex, ey, hx, hy, rBase * 0.8, rBase * 0.65, sleeveCol, 'rgba(0,0,0,0.4)');
        ctx.fillStyle = handCol;
        ctx.beginPath(); ctx.arc(hx, hy, 2.9, 0, Math.PI * 2); ctx.fill();
        return { hx, hy };
    }

    function drawBibBadge(ctx, x, y, w, h, horse) {
        const wk = horse.waku;
        ctx.fillStyle = wk.bg; ctx.strokeStyle = wk.border; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = wk.fg;
        ctx.font = `900 ${Math.max(7.5, Math.round(h * 0.72))}px "Black Ops One", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(horse.gateNum), x, y + 0.5);
    }

    function drawKiSpeciesBody(ctx, sp, phase, runnerState, horse, timeSec) {
        const wk = horse.waku;
        const s = Math.sin(phase);
        const c = Math.cos(phase);

        // 1. 🐕 柴犬 (tiny super-happy zoomies!)
        if (sp === 'shiba') {
            const dCoat = { body: '#e08e45', shade: '#9a541a', hi: '#f7c183', mane: '#e08e45', sock: '#fff7ed' };
            // Curling wagging Shiba tail!
            ctx.strokeStyle = '#e08e45'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.arc(-20, -10 + s * 2, 7.5, Math.PI * 0.4, Math.PI * 1.9); ctx.stroke();
            drawArticulatedHorseLeg(ctx, -15, 7, phase + 1.1, true, dCoat, true, 0, 0);
            drawArticulatedHorseLeg(ctx,  14, 7, phase + 4.1, false, dCoat, true, 0, 0);
            // Fluffy round Shiba body + white belly
            const bg = ctx.createLinearGradient(0, -12, 0, 12);
            bg.addColorStop(0, '#f4a259'); bg.addColorStop(0.65, '#d97724'); bg.addColorStop(1, '#fff7ed');
            ctx.fillStyle = bg; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(0, 0, 22, 11.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawBibBadge(ctx, -2, -1, 14, 10.5, horse);
            drawArticulatedHorseLeg(ctx, -13, 8, phase, true, dCoat, false, 0, 0);
            drawArticulatedHorseLeg(ctx,  16, 8, phase + 3.1, false, dCoat, false, 0, 0);
            // Cute round Shiba head + pointy ears + happy flapping pink tongue!
            ctx.fillStyle = '#e89348'; ctx.beginPath(); ctx.arc(21, -8, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff7ed'; ctx.beginPath(); ctx.ellipse(25, -4, 8.5, 6.2, 0, 0, Math.PI * 2); ctx.fill();
            // Pointy ears
            ctx.fillStyle = '#d97724';
            ctx.beginPath(); ctx.moveTo(15, -17); ctx.lineTo(19, -26); ctx.lineTo(24, -17); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Red collar + gold bell
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(13, -1); ctx.lineTo(21, 5); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(21, 6, 2.6, 0, Math.PI * 2); ctx.fill();
            // Nose, happy squinting eye, pink tongue
            ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(32, -6, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(24, -10, 2.5, Math.PI, 0); ctx.stroke();
            ctx.fillStyle = '#fb7185';
            ctx.beginPath(); ctx.ellipse(30, -1 + Math.abs(s) * 2, 3.6, 2.4, 0.4, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 2. 👶 赤ちゃん (Mach-speed diaper crawling!)
        if (sp === 'baby') {
            const crawl = Math.sin(phase * 1.4);
            // Back arm & leg crawling super fast
            ctx.strokeStyle = '#e5b89b'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-18 - crawl * 10, 26); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(12, 10); ctx.lineTo(16 + crawl * 10, 26); ctx.stroke();
            // Chubby crawling body + bright white diaper!
            ctx.fillStyle = '#fde4d2'; ctx.strokeStyle = '#b88263'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(0, 8, 20, 11, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#94a3b8';
            ctx.beginPath(); ctx.ellipse(-11, 8, 11, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(-10, 4, 5, 2.5); // diaper tape
            drawBibBadge(ctx, 2, 7, 13, 10, horse);
            // Front arm & leg
            ctx.strokeStyle = '#fde4d2'; ctx.lineWidth = 7;
            ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(-14 + crawl * 12, 27); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(13, 11); ctx.lineTo(20 - crawl * 11, 27); ctx.stroke();
            // Giant cute baby head + single swirl hair + pacifier!
            ctx.fillStyle = '#ffebd9'; ctx.strokeStyle = '#c58c6d'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.arc(22, 0, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(244, 63, 94, 0.35)'; ctx.beginPath(); ctx.arc(26, 3, 3.2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(22, -14, 3.8, 0.2, Math.PI * 1.4); ctx.stroke();
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(28, -2, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(28.8, -2.8, 0.9, 0, Math.PI * 2); ctx.fill();
            // Pacifier
            ctx.fillStyle = wk.bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(34.5, 4, 3.2, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            return;
        }

        // 3. 🐧 ペンギン (high-speed belly slide tobogganing!)
        if (sp === 'penguin') {
            const slideBob = Math.sin(phase * 1.6) * 2.2;
            ctx.save();
            ctx.translate(0, 18 + slideBob);
            // Ice/turf spray trails behind belly!
            ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
            for (let k = 0; k < 3; k++) {
                ctx.beginPath(); ctx.arc(-26 - k * 8, 6 - (k % 2) * 4 + s * 2, 4.5 - k, 0, Math.PI * 2); ctx.fill();
            }
            // Orange webbed feet kicking furiously behind!
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.ellipse(-25, 4 + s * 4, 6.5, 3.2, -0.3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(-23, 8 - s * 4, 6.5, 3.2, 0.2, 0, Math.PI * 2); ctx.fill();
            // Sleek horizontal belly-sliding penguin body
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(0, 0, 25, 11.5, -0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Glossy white belly
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.ellipse(2, 4.5, 20, 6.5, -0.05, 0, Math.PI * 2); ctx.fill();
            drawBibBadge(ctx, -3, -2, 14, 10, horse);
            // Flapping black flipper rowing forward!
            ctx.save();
            ctx.translate(6, 0); ctx.rotate(-0.4 + s * 0.7);
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(-6, 4, 11, 3.8, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
            // Determined penguin head + sharp orange beak
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(22, -6, 9.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.ellipse(22, -3, 4.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.moveTo(30, -8); ctx.lineTo(41, -5); ctx.lineTo(30, -2); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(25, -8.5, 2.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(25.8, -8.5, 1.3, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            return;
        }

        // 4. 🐢 ジェット亀 (tortoise with twin fiery jet-pack thrusters on shell!)
        if (sp === 'tortoise') {
            ctx.save();
            ctx.translate(0, 12 + Math.sin(phase * 2) * 1.6);
            // Roaring twin jet flames!
            const fl = 16 + Math.abs(Math.sin(timeSec * 36)) * 14;
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.moveTo(-22, -12); ctx.lineTo(-22 - fl, -15); ctx.lineTo(-22, -18); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-24, -4); ctx.lineTo(-24 - fl * 0.9, -7); ctx.lineTo(-24, -10); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.moveTo(-22, -13.5); ctx.lineTo(-22 - fl * 0.55, -15); ctx.lineTo(-22, -16.5); ctx.closePath(); ctx.fill();
            // Metallic twin boosters strapped to shell
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-24, -19, 17, 7, 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.roundRect(-26, -11, 17, 7, 2); ctx.fill(); ctx.stroke();
            // Fast tiny legs
            ctx.fillStyle = '#65a30d'; ctx.strokeStyle = '#1a2e05';
            ctx.beginPath(); ctx.ellipse(-12 + s * 6, 14, 5.5, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(12 - s * 6, 14, 5.5, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Domed hexagonal tortoise shell!
            const sg = ctx.createRadialGradient(0, -8, 3, 0, -2, 24);
            sg.addColorStop(0, '#4ade80'); sg.addColorStop(0.55, '#15803d'); sg.addColorStop(1, '#14532d');
            ctx.fillStyle = sg; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(0, 10, 21, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.fillRect(-20, 9, 40, 4);
            drawBibBadge(ctx, 2, -2, 14, 11, horse);
            // Determined turtle head wearing aviator goggles!
            ctx.fillStyle = '#84cc16'; ctx.strokeStyle = '#1a2e05';
            ctx.beginPath(); ctx.ellipse(25, 2, 9, 6.8, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(28, 0, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
            return;
        }

        // 5. 🐓 マッチョ鶏 (buff back-alley rooster!)
        if (sp === 'chicken') {
            drawBipedLeg(ctx, -2, 6, phase + Math.PI, 12, 12, '#eab308', '#ca8a04', 4.4);
            // Fluffy white tail feathers
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(-14, -4); ctx.quadraticCurveTo(-30, -22, -28, -4); ctx.quadraticCurveTo(-34, 4, -14, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Muscular chest body!
            const cg = ctx.createRadialGradient(4, -6, 3, 0, -2, 20);
            cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.7, '#e2e8f0'); cg.addColorStop(1, '#94a3b8');
            ctx.fillStyle = cg; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(0, -3, 18, 14, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Flapping muscular wing!
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.ellipse(-2, -3 + s * 4, 10, 6.5, -0.3 + s * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawBibBadge(ctx, 2, -2, 13, 10, horse);
            drawBipedLeg(ctx, 3, 6, phase, 12, 12, '#facc15', '#b45309', 4.6);
            // Fierce Rooster Head + giant red comb + beak + wattle
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.arc(13, -24, 4.5, 0, Math.PI * 2); ctx.arc(18, -26, 5, 0, Math.PI * 2); ctx.arc(23, -23, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#64748b';
            ctx.beginPath(); ctx.arc(17, -15, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath(); ctx.moveTo(25, -18); ctx.lineTo(35, -14); ctx.lineTo(25, -11); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.ellipse(23, -8, 3.2, 5.2, 0.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(21, -16.5, 1.8, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 6. 🚽 暴走トイレ (high-pressure bidet water-jet porcelain toilet!)
        if (sp === 'toilet') {
            ctx.save();
            ctx.translate(0, 4 + Math.sin(phase * 2) * 2.5);
            // High-pressure blue water jet spraying behind!
            const jLen = 22 + Math.abs(Math.sin(timeSec * 30)) * 16;
            const wg = ctx.createLinearGradient(-16, 12, -16 - jLen, 12);
            wg.addColorStop(0, '#e0f2fe'); wg.addColorStop(0.5, '#38bdf8'); wg.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.fillStyle = wg;
            ctx.beginPath(); ctx.moveTo(-16, 8); ctx.lineTo(-16 - jLen, 2); ctx.lineTo(-16 - jLen, 20); ctx.lineTo(-16, 16); ctx.closePath(); ctx.fill();
            // White porcelain pedestal & bowl
            const pg = ctx.createLinearGradient(-16, -24, 22, 22);
            pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.65, '#e2e8f0'); pg.addColorStop(1, '#94a3b8');
            ctx.fillStyle = pg; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
            // Tank
            ctx.beginPath(); ctx.roundRect(-20, -26, 16, 30, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-10, -21, 5, 2.5); // flush lever
            // Bowl & base
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.roundRect(-14, 12, 26, 13, 3); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(22, -2); ctx.quadraticCurveTo(22, 16, 4, 16); ctx.lineTo(-6, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Flapping toilet lid!
            ctx.save();
            ctx.translate(-4, -3);
            ctx.rotate(-0.55 - Math.abs(s) * 0.75);
            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(0, -3, 24, 4.5, 2); ctx.fill(); ctx.stroke();
            ctx.restore();
            // Fierce eyes painted on tank + bib!
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-7, -15, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, -19); ctx.lineTo(-4, -17); ctx.stroke();
            drawBibBadge(ctx, 6, 5, 13, 10, horse);
            ctx.restore();
            return;
        }

        // 7. 🥷 忍者 (full Naruto-run with streaming crimson scarf!)
        if (sp === 'ninja') {
            ctx.save();
            ctx.translate(0, -1);
            drawBipedLeg(ctx, -2, 6, phase + Math.PI, 13, 13, '#0f172a', '#1e293b', 4.8);
            drawBipedArm(ctx, 0, -10, phase, 9.5, 9, '#0f172a', '#1e293b', 3.8, 'ninja');
            // Streaming crimson ninja scarf!
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(4, -18); ctx.quadraticCurveTo(-14, -22 + s * 5, -34, -16 + c * 6); ctx.stroke();
            ctx.save();
            ctx.rotate(0.54); // Extreme aerodynamic Naruto lean!
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-8, -19, 16, 24, 4); ctx.fill(); ctx.stroke();
            drawBibBadge(ctx, 1, -7, 12.5, 9.5, horse);
            // Ninja cowl + fierce gleaming eyes + metal headband!
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(2, -26, 7.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f5cba7'; ctx.fillRect(1, -28.5, 8.2, 3.8);
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(6.5, -26.8, 1.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-5, -31.5, 14, 3);
            ctx.restore();
            drawBipedLeg(ctx, 2, 6, phase, 13, 13, '#1e293b', '#09090b', 5.0);
            drawBipedArm(ctx, 2, -10, phase + 0.5, 9.5, 9, '#1e293b', '#09090b', 4.0, 'ninja');
            ctx.restore();
            return;
        }

        // 8. 👵 爆走バア (turbocharged silver-walker granny drifting with sparks!)
        if (sp === 'granny') {
            ctx.save();
            ctx.translate(0, 1);
            // Fast little legs behind walker
            drawBipedLeg(ctx, -12, 8, phase + Math.PI, 10, 10, '#44403c', '#78350f', 4.6);
            drawBipedLeg(ctx, -8, 8, phase, 10, 10, '#57534e', '#78350f', 4.8);
            // Hunched purple cardigan torso
            ctx.fillStyle = '#7e22ce'; ctx.strokeStyle = '#3b0764'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(-7, -3, 11, 13, 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawBibBadge(ctx, -8, -3, 12, 9.5, horse);
            // Permed gray hair puff + determined face
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#334155';
            ctx.beginPath(); ctx.arc(-4, -19, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f5e1d2'; ctx.beginPath(); ctx.arc(1, -17, 6.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(5, -18, 1.4, 0, Math.PI * 2); ctx.fill();
            // Arm gripping walker handle
            ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(13, -7); ctx.stroke();
            // Silver Walker (シルバーカー) with spinning wheels & yellow sparks!
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(12, -8); ctx.lineTo(24, 24);
            ctx.moveTo(12, -8); ctx.lineTo(5, 24);
            ctx.moveTo(8, 10); ctx.lineTo(20, 10);
            ctx.stroke();
            ctx.fillStyle = '#1e3a8a'; ctx.fillRect(10, -1, 12, 11);
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(5, 25, 4.2, 0, Math.PI * 2); ctx.arc(24, 25, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Wheel friction sparks!
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(0, 26 + s * 2, 2.2, 0, Math.PI * 2); ctx.arc(-5, 23 - s * 2, 1.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            return;
        }

        // 9. 🍣 寿司大将 (sprinting with giant deluxe wooden sushi tub on shoulder!)
        if (sp === 'sushi') {
            ctx.save();
            ctx.translate(0, -1);
            drawBipedLeg(ctx, -2, 6, phase + Math.PI, 12, 12, '#1e293b', '#f8fafc', 5.2);
            drawBipedArm(ctx, 2, -11, phase, 9, 8.5, '#1e3a8a', '#f5cba7', 4.2);
            // Happi coat torso
            ctx.save();
            ctx.rotate(0.24);
            ctx.fillStyle = '#1d4ed8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-9, -19, 18, 25, 4); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -19, 4, 24);
            drawBibBadge(ctx, 1, -6, 13, 10, horse);
            // Head + twisted white headband (ねじり鉢巻)
            ctx.fillStyle = '#f5cba7'; ctx.beginPath(); ctx.arc(2, -26, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(1, -29, 6.8, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.2;
            ctx.fillRect(-6, -31, 16, 3.6); ctx.strokeRect(-6, -31, 16, 3.6);
            ctx.restore();
            drawBipedLeg(ctx, 2, 6, phase, 12, 12, '#0f172a', '#f8fafc', 5.4);
            // Right arm holding giant wooden sushi tub aloft!
            ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(4, -14); ctx.lineTo(14, -22); ctx.stroke();
            // Deluxe Sushi Oke (特上寿司桶) with tuna, egg, salmon nigiri!
            ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(14, -24 + s * 1.4, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626'; ctx.fillRect(4, -29 + s * 1.4, 6, 4.5);  // maguro
            ctx.fillStyle = '#facc15'; ctx.fillRect(11, -29 + s * 1.4, 6, 4.5); // tamago
            ctx.fillStyle = '#fb923c'; ctx.fillRect(18, -29 + s * 1.4, 6, 4.5); // salmon
            ctx.restore();
            return;
        }

        // 10. 👽 UFOグレイ (hovering metallic flying saucer with alien grey inside glass dome!)
        if (sp === 'ufo') {
            const hov = Math.sin(timeSec * 9 + horse.gateNum) * 4.2;
            ctx.save();
            ctx.translate(0, -4 + hov);
            // Soft cyan tractor beam underneath
            const bg = ctx.createLinearGradient(0, 6, 0, 32);
            bg.addColorStop(0, 'rgba(56, 189, 248, 0.45)'); bg.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(10, 6); ctx.lineTo(22, 32); ctx.lineTo(-22, 32); ctx.closePath(); ctx.fill();
            // Alien Grey sitting inside!
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(2, -13, 6.8, 8.2, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.ellipse(5.5, -13.5, 2.8, 3.8, -0.25, 0, Math.PI * 2); ctx.fill();
            // Translucent glass dome
            ctx.fillStyle = 'rgba(186, 230, 253, 0.36)'; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(0, -4, 16, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Metallic saucer hull
            const ug = ctx.createLinearGradient(0, -8, 0, 10);
            ug.addColorStop(0, '#f8fafc'); ug.addColorStop(0.5, '#94a3b8'); ug.addColorStop(1, '#334155');
            ctx.fillStyle = ug; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(0, 1, 28, 8.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Blinking rim lights!
            for (let k = -2; k <= 2; k++) {
                const lit = (Math.floor(timeSec * 12) + k + 5) % 3 === 0;
                ctx.fillStyle = lit ? '#fde047' : '#ef4444';
                ctx.beginPath(); ctx.arc(k * 9.5, 1, 2.4, 0, Math.PI * 2); ctx.fill();
            }
            drawBibBadge(ctx, 0, 2, 13, 9.5, horse);
            ctx.restore();
            return;
        }

        // 11. 🫃 横綱力士 (giant Yokozuna Sumo charging forward with tsuppari & mawashi!)
        if (sp === 'sumo') {
            ctx.save();
            ctx.translate(0, -2);
            drawBipedLeg(ctx, -4, 8, phase + Math.PI, 12, 11, '#d49b72', '#b87d52', 8.2);
            // Back slapping arm
            drawBipedArm(ctx, 4, -12, phase, 11, 10, '#d49b72', '#e8b38b', 6.5);
            // Massive round Sumo belly & chest!
            const sg = ctx.createRadialGradient(4, -8, 4, 0, -2, 26);
            sg.addColorStop(0, '#f7cba8'); sg.addColorStop(0.65, '#d99a6c'); sg.addColorStop(1, '#9c6239');
            ctx.fillStyle = sg; ctx.strokeStyle = '#5c3116'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(0, -3, 21, 20, 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Rich silk Mawashi + white Yokozuna rope (綱)!
            ctx.fillStyle = wk.bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-20, 4, 40, 10, 4); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(-19, 4); ctx.quadraticCurveTo(0, 8, 19, 4); ctx.stroke();
            drawBibBadge(ctx, 3, 9, 14, 10, horse);
            // Head + Chonmage topknot!
            ctx.fillStyle = '#f0ba92'; ctx.strokeStyle = '#7c4a2d'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(4, -24, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#18181b';
            ctx.beginPath(); ctx.arc(3, -29, 9.2, Math.PI, 0); ctx.fill();
            ctx.beginPath(); ctx.ellipse(1, -37, 6.5, 3.2, -0.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(9, -24, 1.7, 0, Math.PI * 2); ctx.fill();
            // Front leg + tsuppari thrust arm
            drawBipedLeg(ctx, 4, 8, phase, 12, 11, '#eab68e', '#c68252', 8.6);
            drawBipedArm(ctx, 2, -11, phase + Math.PI, 11, 10, '#eab68e', '#f7cba8', 6.8);
            ctx.restore();
            return;
        }

        // 12. 🦍 ゴリラ (massive silverback knuckle-galloping!)
        if (sp === 'gorilla') {
            const gCoat = { body: '#27272a', shade: '#09090b', hi: '#52525b', mane: '#18181b', sock: '#18181b' };
            // Far hind leg + long muscular far knuckle-arm
            drawArticulatedHorseLeg(ctx, -16, 8, phase + 0.8, true, gCoat, true, 0, 0);
            drawTaperedLimb(ctx, 12, -8, 18 + Math.sin(phase + 3.0) * 14, 27, 7.5, 5.2, '#18181b', '#09090b');
            // Massive sloped gorilla torso with signature SILVER BACK!
            const gg = ctx.createLinearGradient(-18, -22, 18, 12);
            gg.addColorStop(0, '#cbd5e1'); gg.addColorStop(0.32, '#94a3b8'); gg.addColorStop(0.55, '#27272a'); gg.addColorStop(1, '#09090b');
            ctx.fillStyle = gg; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(0, -4, 25, 17, -0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawBibBadge(ctx, -2, -3, 15, 11.5, horse);
            // Near hind leg + huge muscular near knuckle-arm
            drawArticulatedHorseLeg(ctx, -13, 9, phase, true, gCoat, false, 0, 0);
            drawTaperedLimb(ctx, 15, -7, 20 + s * 15, 28, 8.2, 5.8, '#27272a', '#09090b');
            // Iconic crested gorilla head & fierce brow
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(23, -15, 11, 12.5, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#3f3f46'; ctx.beginPath(); ctx.ellipse(27, -12, 6.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(27, -17, 1.8, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 13. 🤖 昭和ロボ (giant retro super-alloy robot with rocket exhaust!)
        if (sp === 'robot') {
            ctx.save();
            ctx.translate(0, -2);
            // Rocket jet exhaust from back thrusters!
            const rJet = 14 + Math.abs(Math.sin(timeSec * 32)) * 14;
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(-14 - rJet, -6); ctx.lineTo(-14, -2); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-14 - rJet * 0.55, -6.5); ctx.lineTo(-14, -4); ctx.closePath(); ctx.fill();
            // Heavy metallic legs
            drawBipedLeg(ctx, -4, 7, phase + Math.PI, 12, 12, '#1d4ed8', '#dc2626', 8.0);
            // Back arm
            drawBipedArm(ctx, 4, -13, phase, 11, 10, '#cbd5e1', '#dc2626', 6.5);
            // Iconic Retro Super-Robot Chest (blue/silver + red V-plate + yellow stars!)
            const rg = ctx.createLinearGradient(-16, -24, 16, 10);
            rg.addColorStop(0, '#f8fafc'); rg.addColorStop(0.45, '#94a3b8'); rg.addColorStop(1, '#334155');
            ctx.fillStyle = rg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(-14, -22, 28, 30, 4); ctx.fill(); ctx.stroke();
            // Red breastplate
            ctx.fillStyle = '#dc2626'; ctx.fillRect(-12, -18, 24, 11);
            ctx.fillStyle = '#fde047'; ctx.fillRect(-13, 2, 26, 6);
            drawBibBadge(ctx, 2, -11, 14, 10, horse);
            // Retro Robot Head + V-fin Antenna + Glowing Yellow Visor!
            ctx.fillStyle = '#2563eb'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(-8, -36, 18, 14, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.fillRect(1, -32, 9, 4.5);
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(2, -36); ctx.lineTo(-6, -44); ctx.moveTo(2, -36); ctx.lineTo(10, -44); ctx.stroke();
            // Front leg & rocket-punch fist!
            drawBipedLeg(ctx, 4, 7, phase, 12, 12, '#2563eb', '#ef4444', 8.4);
            drawBipedArm(ctx, 0, -12, phase + Math.PI, 11, 10, '#e2e8f0', '#ef4444', 6.8);
            ctx.restore();
            return;
        }

        // 14. 🦓 シマウマ
        if (sp === 'zebra') {
            const zCoat = { body: '#f8fafc', shade: '#cbd5e1', hi: '#ffffff', mane: '#18181b', sock: '#18181b' };
            ctx.fillStyle = '#18181b';
            ctx.beginPath(); ctx.moveTo(-22, -5); ctx.quadraticCurveTo(-36, -6 + s * 4, -40, 4 + s * 4); ctx.lineTo(-22, 0); ctx.closePath(); ctx.fill();
            drawArticulatedHorseLeg(ctx, -17, 4, phase + 1.25, true, zCoat, true, 0, 0);
            drawArticulatedHorseLeg(ctx,  16, 4, phase + 4.35, false, zCoat, true, 0, 0);
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(-23, -5); ctx.quadraticCurveTo(-26, 6, -14, 9); ctx.quadraticCurveTo(0, 10, 15, 8);
            ctx.quadraticCurveTo(25, 5, 23, -4); ctx.quadraticCurveTo(13, -11, 2, -10); ctx.quadraticCurveTo(-12, -12, -23, -5);
            ctx.closePath();
            ctx.fillStyle = '#f8fafc'; ctx.fill(); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.1; ctx.stroke();
            ctx.clip();
            ctx.strokeStyle = '#111827'; ctx.lineWidth = 3.0;
            for (let sx = -22; sx <= 22; sx += 6.2) {
                ctx.beginPath(); ctx.moveTo(sx, -14); ctx.quadraticCurveTo(sx + 2, 0, sx - 2, 13); ctx.stroke();
            }
            ctx.restore();
            drawBibBadge(ctx, -1, -3, 15, 11.5, horse);
            drawArticulatedHorseLeg(ctx, -15, 5, phase, true, zCoat, false, 0, 0);
            drawArticulatedHorseLeg(ctx,  17, 5, phase + 3.1, false, zCoat, false, 0, 0);
            ctx.fillStyle = '#18181b';
            ctx.beginPath(); ctx.moveTo(13, -9); ctx.lineTo(27, -28); ctx.lineTo(31, -24); ctx.lineTo(17, -6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(15, -8); ctx.lineTo(29, -26); ctx.lineTo(40, -19); ctx.lineTo(38, -14); ctx.lineTo(28, -17); ctx.lineTo(22, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(18, -11); ctx.lineTo(26, -6); ctx.moveTo(22, -17); ctx.lineTo(30, -12); ctx.stroke();
            ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(33, -21, 1.5, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 15. 🦒 キリン
        if (sp === 'giraffe') {
            const gCoat = { body: '#eab308', shade: '#a16207', hi: '#fde047', mane: '#78350f', sock: '#fef3c7' };
            drawArticulatedHorseLeg(ctx, -14, 3, phase + 1.25, true, gCoat, true, 0, 0);
            drawArticulatedHorseLeg(ctx,  14, 1, phase + 4.35, false, gCoat, true, 0, 0);
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.ellipse(0, -3, 21, 11, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#92400e';
            [[-11, -4, 4.2], [-3, 1, 3.8], [5, -5, 4.4], [11, 0, 3.4], [-6, -8, 3.0]].forEach(([px, py, pr]) => {
                ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
            });
            drawBibBadge(ctx, -2, -3, 15, 11.5, horse);
            drawArticulatedHorseLeg(ctx, -12, 4, phase, true, gCoat, false, 0, 0);
            drawArticulatedHorseLeg(ctx,  15, 2, phase + 3.1, false, gCoat, false, 0, 0);
            const sway = Math.sin(phase) * 4;
            ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(11, -9); ctx.lineTo(24 + sway, -49); ctx.lineTo(31 + sway, -46); ctx.lineTo(20, 2);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#92400e';
            for (let k = 0; k < 4; k++) {
                const t = 0.2 + k * 0.2;
                ctx.beginPath(); ctx.arc(14 + (12 + sway) * t, -8 - 38 * t, 2.5, 0, Math.PI * 2); ctx.fill();
            }
            const hx = 28 + sway, hy = -48;
            ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(hx + 4, hy + 2, 7.5, 4.2, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(hx, hy - 2); ctx.lineTo(hx - 1, hy - 8); ctx.moveTo(hx + 3, hy - 2); ctx.lineTo(hx + 4, hy - 8); ctx.stroke();
            ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(hx - 1, hy - 8.5, 1.8, 0, Math.PI * 2); ctx.arc(hx + 4, hy - 8.5, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(hx + 4.5, hy + 1, 1.4, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 16. 🐘 ゾウ
        if (sp === 'elephant') {
            const legSwing = Math.sin(phase) * 9;
            const drawEleLeg = (x, off, dark) => {
                ctx.fillStyle = dark ? '#475569' : '#64748b'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.roundRect(x - 5.5 + off * 0.5, 2, 11, 27, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(x - 3.5 + off * 0.5, 26, 2.5, 2.5); ctx.fillRect(x + 1 + off * 0.5, 26, 2.5, 2.5);
            };
            drawEleLeg(-18, -legSwing, true);
            drawEleLeg( 14,  legSwing, true);
            const bg = ctx.createLinearGradient(0, -24, 0, 12);
            bg.addColorStop(0, '#94a3b8'); bg.addColorStop(0.55, '#64748b'); bg.addColorStop(1, '#334155');
            ctx.fillStyle = bg; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(-2, -6, 29, 19, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawBibBadge(ctx, -4, -6, 17, 13, horse);
            drawEleLeg(-14,  legSwing, false);
            drawEleLeg( 17, -legSwing, false);
            ctx.fillStyle = '#7e8b9c'; ctx.beginPath(); ctx.arc(24, -12, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            const earFlap = Math.sin(phase * 1.4) * 3;
            ctx.fillStyle = '#475569';
            ctx.beginPath(); ctx.ellipse(16 - earFlap * 0.5, -13, 9.5, 13.5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(31, -6); ctx.quadraticCurveTo(43, -4, 46, -12); ctx.quadraticCurveTo(38, -9, 31, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
            const trWave = Math.sin(phase) * 5;
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 6.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(35, -10); ctx.quadraticCurveTo(45, -2 + trWave, 42 + trWave, 10); ctx.stroke();
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(28, -15, 1.8, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 17. 🦁 ライオン
        if (sp === 'lion') {
            const lCoat = { body: '#eab308', shade: '#a16207', hi: '#fef08a', mane: '#78350f', sock: '#fde68a' };
            ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(-22, -3); ctx.quadraticCurveTo(-36, -12 + s * 4, -42, -5 + s * 4); ctx.stroke();
            ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(-42, -5 + s * 4, 3.8, 0, Math.PI * 2); ctx.fill();
            drawArticulatedHorseLeg(ctx, -16, 4, phase + 1.0, true, lCoat, true, 0, 0);
            drawArticulatedHorseLeg(ctx,  15, 4, phase + 4.1, false, lCoat, true, 0, 0);
            ctx.fillStyle = '#eab308'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(-1, -1, 24, 10.5, 0.04, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawBibBadge(ctx, -3, -2, 15, 11, horse);
            drawArticulatedHorseLeg(ctx, -14, 5, phase, true, lCoat, false, 0, 0);
            drawArticulatedHorseLeg(ctx,  17, 5, phase + 3.1, false, lCoat, false, 0, 0);
            ctx.fillStyle = '#7c2d12'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(22, -10, 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(26, -10, 8.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(29, -12, 1.7, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.arc(31, -7, 3.2, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 18. 🐦 ダチョウ
        if (sp === 'ostrich') {
            const oCoat = { body: '#e5b89b', shade: '#c29274', hi: '#f5d0b5', mane: '#18181b', sock: '#d6a485' };
            drawArticulatedHorseLeg(ctx, -2, 4, phase + Math.PI, true, oCoat, true, 0, 0);
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(-4, -5, 20, 13, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(-18, -6, 9, 7, 0.2, 0, Math.PI * 2); ctx.fill();
            drawBibBadge(ctx, -2, -5, 15, 11.5, horse);
            drawArticulatedHorseLeg(ctx, 2, 4, phase, true, oCoat, false, 0, 0);
            const nb = Math.sin(phase * 2) * 3;
            ctx.strokeStyle = '#e5b89b'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(12, -8); ctx.quadraticCurveTo(18, -24, 21 + nb, -34); ctx.stroke();
            ctx.fillStyle = '#f5d0b5'; ctx.beginPath(); ctx.arc(22 + nb, -35, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath(); ctx.moveTo(26 + nb, -36); ctx.lineTo(35 + nb, -34); ctx.lineTo(26 + nb, -32); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(23.5 + nb, -36, 1.4, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 19. 🦖 ティラノ
        if (sp === 'trex') {
            const tCoat = { body: '#15803d', shade: '#14532d', hi: '#4ade80', mane: '#14532d', sock: '#166534' };
            drawArticulatedHorseLeg(ctx, -4, 4, phase + Math.PI, true, tCoat, true, 0, 0);
            ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-46, -15 + s * 4); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.ellipse(2, -8, 22, 14, -0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#bef264'; ctx.beginPath(); ctx.ellipse(4, -2, 16, 6, -0.15, 0, Math.PI * 2); ctx.fill();
            drawBibBadge(ctx, -2, -9, 15, 11.5, horse);
            drawArticulatedHorseLeg(ctx, 2, 5, phase, true, tCoat, false, 0, 0);
            ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(23, -3); ctx.lineTo(25, 1); ctx.stroke();
            const jaw = 2 + Math.abs(Math.sin(phase * 1.5)) * 4;
            ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(16, -30, 22, 12, 4); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.roundRect(18, -18 + jaw * 0.4, 18, 6, 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            for (let tx = 21; tx <= 34; tx += 4) { ctx.fillRect(tx, -19, 2, 3); }
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(24, -25, 2.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(24.5, -25, 1.1, 0, Math.PI * 2); ctx.fill();
            return;
        }

        // 20. 👾 クリーチャー
        if (sp === 'creature') {
            const cCoat = { body: '#6d28d9', shade: '#3b0764', hi: '#c084fc', mane: '#a3e635', sock: '#4c1d95' };
            for (let k = 0; k < 3; k++) {
                const tw = Math.sin(phase * 1.5 + k * 2) * 7;
                ctx.strokeStyle = k % 2 === 0 ? '#a855f7' : '#84cc16'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(-16, -4 + k * 4); ctx.quadraticCurveTo(-30, -10 + tw, -42, -2 + tw); ctx.stroke();
            }
            drawArticulatedHorseLeg(ctx, -14, 4, phase + 1.1, true, cCoat, true, 0, 0);
            drawArticulatedHorseLeg(ctx,  14, 4, phase + 4.2, false, cCoat, true, 0, 0);
            ctx.fillStyle = '#4c1d95'; ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(0, -4, 24, 13, 0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#bef264';
            [-14, -5, 4, 13].forEach((sx) => {
                ctx.beginPath(); ctx.moveTo(sx - 3, -15); ctx.lineTo(sx + 1, -24); ctx.lineTo(sx + 4, -15); ctx.closePath(); ctx.fill();
            });
            drawBibBadge(ctx, -2, -4, 15, 11.5, horse);
            drawArticulatedHorseLeg(ctx, -12, 5, phase, true, cCoat, false, 0, 0);
            drawArticulatedHorseLeg(ctx,  16, 5, phase + 3.1, false, cCoat, false, 0, 0);
            ctx.fillStyle = '#3b0764'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(24, -11, 11, 9, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            [[24, -15, 2.4], [29, -11, 2.8], [22, -9, 2.0]].forEach(([ex, ey, er]) => {
                ctx.fillStyle = '#a3e635'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(ex + 0.6, ey, er * 0.45, 0, Math.PI * 2); ctx.fill();
            });
            return;
        }

        // 21. 🧙 仙人
        if (sp === 'hermit') {
            const hov = Math.sin(timeSec * 8 + horse.gateNum) * 4;
            ctx.save();
            ctx.translate(0, -6 + hov);
            const cg = ctx.createRadialGradient(0, 14, 4, 0, 14, 30);
            cg.addColorStop(0, '#fef9c3'); cg.addColorStop(0.6, '#facc15'); cg.addColorStop(1, 'rgba(234,179,8,0.15)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.ellipse(0, 15, 26, 9, 0, 0, Math.PI * 2);
            ctx.ellipse(-16, 17, 15, 7, 0, 0, Math.PI * 2);
            ctx.ellipse(15, 16, 13, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(-8, -14); ctx.lineTo(10, -14); ctx.lineTo(14, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(26, -12); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(27, -12.5, 3.2, 0, Math.PI * 2); ctx.fill();
            drawBibBadge(ctx, 0, -1, 14, 11, horse);
            ctx.fillStyle = '#fde4d2'; ctx.beginPath(); ctx.arc(3, -21, 7.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0, -28, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(8, -18); ctx.quadraticCurveTo(14, -10, -16, -6 + s * 3); ctx.quadraticCurveTo(-4, -15, 4, -16); ctx.closePath(); ctx.fill();
            ctx.fillStyle = wk.bg; ctx.fillRect(-7, -13, 16, 3.5);
            ctx.restore();
            return;
        }

        // 22-24. Bipedal Humanoid Sprinters: runner (ランナー), zombie (ゾンビ), salaryman (サラリーマン)
        ctx.save();
        ctx.translate(0, -2);
        const lean = sp === 'zombie' ? 0.34 : (sp === 'salaryman' ? 0.30 : 0.26);
        const legCol1 = sp === 'salaryman' ? '#1e293b' : (sp === 'zombie' ? '#365314' : '#0f172a');
        const legCol2 = sp === 'salaryman' ? '#334155' : (sp === 'zombie' ? '#4d7c0f' : '#e5b89b');
        const shoeCol = sp === 'salaryman' ? '#09090b' : (sp === 'zombie' ? '#451a03' : '#ef4444');
        const skinCol = sp === 'zombie' ? '#84cc16' : '#f5cba7';
        const topCol  = sp === 'salaryman' ? '#1e293b' : (sp === 'zombie' ? '#475569' : wk.bg);

        drawBipedLeg(ctx, -2, 5, phase + Math.PI, 13, 13, legCol1, shoeCol, 4.8);
        drawBipedArm(ctx, 2, -13, phase, 9.5, 9, topCol, skinCol, 3.8, sp === 'zombie' ? 'zombie' : null);

        ctx.save();
        ctx.rotate(lean);
        ctx.fillStyle = topCol; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.roundRect(-8, -19, 16, 24, 4); ctx.fill(); ctx.stroke();

        if (sp === 'salaryman') {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(-2, -19); ctx.lineTo(5, -19); ctx.lineTo(2, -10); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(2, -16); ctx.quadraticCurveTo(-8, -14 + s * 4, -18, -18 + s * 5); ctx.stroke();
        } else if (sp === 'zombie') {
            ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.arc(3, -8, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        drawBibBadge(ctx, 1, -7, 13, 10, horse);

        ctx.fillStyle = skinCol; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(2, -26, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (sp === 'runner') {
            ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(1, -29, 6.5, Math.PI, 0); ctx.fill();
            ctx.fillStyle = wk.bg; ctx.fillRect(-5.5, -29.5, 14.5, 3);
            ctx.beginPath(); ctx.moveTo(-5.5, -28.5); ctx.lineTo(-15, -30 + s * 3); ctx.lineTo(-14, -27 + s * 3); ctx.closePath(); ctx.fill();
        } else if (sp === 'salaryman') {
            ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(1, -29, 6.8, Math.PI, 0); ctx.fill();
            ctx.fillStyle = 'rgba(186,230,253,0.6)'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1;
            ctx.fillRect(3, -28, 5, 3.2); ctx.strokeRect(3, -28, 5, 3.2);
            ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(-4, -27, 1.8, 0, Math.PI * 2); ctx.fill();
        } else if (sp === 'zombie') {
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(5, -27, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(5.5, -27, 1.0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        drawBipedLeg(ctx, 2, 5, phase, 13, 13, legCol2, shoeCol, 5.0);
        const frontHand = drawBipedArm(ctx, 0, -12, phase + Math.PI, 9.5, 9, topCol, skinCol, 4.0, sp === 'zombie' ? 'zombie' : null);
        if (sp === 'salaryman') {
            ctx.fillStyle = '#451a03'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.roundRect(frontHand.hx - 5, frontHand.hy + 1, 13, 9, 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }

    // Main High-Detail Volumetric Runner Drawing (anti-flat 3D shading + sizeScale support!)
    function drawHorseOrKeita(ctx, sx, sy, pxScale, runnerState, horse, dirSign, foreshorten, timeSec, isSelectedBet, hideOverheadTag, oblique) {
        const buildScale = horse.sizeScale || 1.0;
        const sc = pxScale * 0.084 * buildScale;
        if (sc < 0.05) return;

        const phase = runnerState.stridePhase || 0;
        const speedNorm = Math.min(1.4, (runnerState.speed || 0) / 55);
        const gallopBob = Math.sin(phase * 2) * (1.8 * speedNorm);
        const pitchTilt = Math.cos(phase) * (0.042 * speedNorm);
        const coat = horse.coat;
        const wk = horse.waku;
        const ob = Math.max(0, Math.min(1, oblique || 0));
        // Gentle foreshortening floor (0.76 instead of 0.58) so horses NEVER squish like flat cardboard!
        const xScale = Math.max(0.76, foreshorten || 1.0);

        ctx.save();
        ctx.translate(sx, sy);

        // 1. Multi-layer grounded 3D contact shadow (soft ambient penumbra + darker belly umbra)
        const shW = Math.max(5, 36 * sc * xScale);
        const shH = Math.max(2.5, 8.2 * sc);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath(); ctx.ellipse(2 * sc, 2 * sc, shW * 1.12, shH * 1.25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath(); ctx.ellipse(0, 1, shW * 0.85, shH * 0.78, 0, 0, Math.PI * 2); ctx.fill();

        if (isSelectedBet) {
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
            ctx.lineWidth = Math.max(1.5, 2.5 * sc / buildScale);
            ctx.beginPath();
            ctx.ellipse(0, 1, Math.max(7, shW * 1.18), Math.max(3, shH * 1.2), 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.scale(dirSign * sc * xScale, sc);
        ctx.translate(0, -31 + gallopBob);
        ctx.rotate(pitchTilt);

        const species = horse.species || (horse.isKeita ? 'keita' : 'horse');
        if (species !== 'horse' && species !== 'keita') {
            drawKiSpeciesBody(ctx, species, phase, runnerState, horse, timeSec);
            ctx.restore();
            if (!hideOverheadTag && sc > 0.28) {
                const headLift = species === 'giraffe' ? 88 : (species === 'elephant' || species === 'trex' || species === 'robot' ? 74 : 60);
                const tagY = sy - headLift * sc;
                const r = Math.max(7.5, Math.min(12.5, 11 * (pxScale * 0.084)));
                ctx.save();
                ctx.fillStyle = wk.bg;
                ctx.strokeStyle = isSelectedBet ? '#fde047' : '#0f172a';
                ctx.lineWidth = isSelectedBet ? 2.2 : 1.4;
                ctx.beginPath(); ctx.arc(sx, tagY, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = wk.fg;
                ctx.font = `900 ${Math.round(r * 1.15)}px "Black Ops One", sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(String(horse.gateNum), sx, tagY + 0.5);
                ctx.restore();
            }
            return;
        }

        // Far-side perspective depth offset when camera views at 3/4 angle (eliminates cardboard look!)
        const farOX = 3.4 * ob + 1.4;
        const farOY = -2.2 * ob - 0.8;

        // 2. Layered Flowing Tail (dark under-volume + glossy lit outer strand!)
        const tailWave = Math.sin(phase * 1.4) * 5;
        ctx.fillStyle = '#0f0c0a';
        ctx.beginPath();
        ctx.moveTo(-23, -5);
        ctx.quadraticCurveTo(-40, -10 + tailWave * 0.5, -50, 3 + tailWave);
        ctx.quadraticCurveTo(-36, 6 + tailWave * 0.4, -23, 1);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = coat.mane;
        ctx.beginPath();
        ctx.moveTo(-24, -6);
        ctx.quadraticCurveTo(-39, -12 + tailWave * 0.5, -48, 0 + tailWave);
        ctx.quadraticCurveTo(-35, 2 + tailWave * 0.4, -24, -1);
        ctx.closePath(); ctx.fill();

        // 3. Far-side Sculpted Legs (with true 3/4 stance offset!)
        drawArticulatedHorseLeg(ctx, -18, 4, phase + 1.25, true,  coat, true, farOX, farOY);
        drawArticulatedHorseLeg(ctx,  17, 4, phase + 4.35, false, coat, true, farOX, farOY);

        // 4. Far-side Volumetric Chest & Rump Thickness Layer (3D barrel depth!)
        ctx.fillStyle = coat.shade;
        ctx.beginPath();
        ctx.ellipse(2 + farOX * 0.75, -1.5 + farOY * 0.75, 25.5, 11.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // 5. Sculpted Muscular Equine Barrel, Chest & Hindquarters (Multi-Pass 3D Shading!)
        const traceBarrel = () => {
            ctx.beginPath();
            ctx.moveTo(-25, -5);
            ctx.bezierCurveTo(-29, 4, -22, 10.5, -12, 10); // sculpted rounded haunch (トモ)
            ctx.quadraticCurveTo(1, 11.2, 15, 9);          // athletic tucked belly
            ctx.bezierCurveTo(25, 7, 28, -1, 24, -6);      // broad muscular chest
            ctx.quadraticCurveTo(15, -13, 3, -10.5);       // prominent withers (き甲)
            ctx.quadraticCurveTo(-13, -14.5, -25, -5);     // muscular croup
            ctx.closePath();
        };

        const bodyGrad = ctx.createLinearGradient(0, -15, 0, 12);
        bodyGrad.addColorStop(0, coat.hi);
        bodyGrad.addColorStop(0.32, coat.body);
        bodyGrad.addColorStop(0.76, coat.shade);
        bodyGrad.addColorStop(1, '#140b06');
        traceBarrel();
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Internal volumetric anatomical highlights (clipped cleanly to barrel!)
        ctx.save();
        traceBarrel();
        ctx.clip();

        // Glossy sunlit dorsal rim-light along spine & croup
        ctx.strokeStyle = 'rgba(255, 250, 235, 0.36)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-23, -6.5); ctx.quadraticCurveTo(-11, -13, 3, -9.8); ctx.quadraticCurveTo(14, -11.5, 23, -5.5);
        ctx.stroke();

        // Rounded Hindquarter (トモ) muscle specular dome
        const rumpG = ctx.createRadialGradient(-16, -4, 1.5, -15, -2, 11.5);
        rumpG.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
        rumpG.addColorStop(0.55, 'rgba(255, 255, 255, 0.06)');
        rumpG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rumpG;
        ctx.beginPath(); ctx.ellipse(-15, -2, 11, 8.5, -0.2, 0, Math.PI * 2); ctx.fill();

        // Muscular Shoulder (肩) specular dome
        const shG = ctx.createRadialGradient(17, -3, 1.5, 16, -1, 10.5);
        shG.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
        shG.addColorStop(0.6, 'rgba(255, 255, 255, 0.04)');
        shG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shG;
        ctx.beginPath(); ctx.ellipse(16, -1, 9.5, 8, 0.25, 0, Math.PI * 2); ctx.fill();

        // Subtle turf/dirt bounce light on lower belly cylinder curve
        ctx.strokeStyle = 'rgba(255, 240, 210, 0.16)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-12, 9.5); ctx.quadraticCurveTo(2, 10.6, 15, 8.5); ctx.stroke();

        // Subtle flank & shoulder crease shadows
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-8, -3); ctx.quadraticCurveTo(-11, 3, -9, 9);
        ctx.moveTo(10, -4); ctx.quadraticCurveTo(13, 2, 12, 8);
        ctx.stroke();

        // Dapple Gray Spots (芦毛の連銭模様)
        if (coat.dapple) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
            [[-16, -2, 3.2], [-10, 2, 2.8], [-4, -4, 2.6], [4, 1, 3.0], [12, -2, 2.5]].forEach(([dx, dy, dr]) => {
                ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
            });
        }
        ctx.restore();

        // Crisp dark outline
        traceBarrel();
        ctx.strokeStyle = 'rgba(15, 9, 5, 0.72)';
        ctx.lineWidth = 1.05;
        ctx.stroke();

        // 6. 3D-Padded Racing Saddlecloth & Leather Saddle (ゼッケン＆鞍)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath(); ctx.roundRect(-10.5, -9, 18.5, 14.5, 2.5); ctx.fill();
        ctx.fillStyle = wk.bg;
        ctx.strokeStyle = wk.border;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(-10, -10.5, 17.5, 13.8, 2); ctx.fill(); ctx.stroke();
        // Girth strap wrapping around rounded barrel
        ctx.fillStyle = '#18181b';
        ctx.fillRect(1.5, -10.5, 2.8, 20.5);
        // Contoured dark leather saddle top
        if (!horse.isKeita) {
            ctx.fillStyle = '#271710'; ctx.strokeStyle = '#573624'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.ellipse(-1, -10.8, 9.5, 3.5, 0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = wk.fg;
        ctx.font = '900 10px "Black Ops One", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(horse.gateNum), -2.2, -3.4);

        // 7. Near-side Sculpted Legs
        drawArticulatedHorseLeg(ctx, -16, 5, phase,        true,  coat, false, 0, 0);
        drawArticulatedHorseLeg(ctx,  18, 5, phase + 3.10, false, coat, false, 0, 0);

        if (horse.isKeita) {
            // =================================================================
            // ★ケンタウロス『ギャンブル兄やん』上半身（立体陰影＋富士山T＋眼鏡＋赤グローブ）
            // =================================================================
            const pump = Math.sin(phase);
            ctx.save();
            ctx.translate(16, -7);
            ctx.rotate(runnerState.spurting ? 0.34 : 0.22);

            drawTaperedLimb(ctx, -2, -16, 10 - pump * 7, -10 + pump * 3, 2.6, 2.1, '#d8c0b2', '#8c7264');
            ctx.fillStyle = '#b91c1c';
            ctx.beginPath(); ctx.arc(11 - pump * 7, -10 + pump * 3, 4.4, 0, Math.PI * 2); ctx.fill();

            // Shaded White T-Shirt Torso with Signature Mt. Fuji & Red Sun Graphic
            const tg = ctx.createLinearGradient(-9, -24, 10, -2);
            tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.7, '#e2e8f0'); tg.addColorStop(1, '#94a3b8');
            ctx.fillStyle = tg;
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.roundRect(-9.5, -24, 19, 22.5, 4.5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(3, -15, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1d4ed8';
            ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(-1, -15); ctx.lineTo(2, -15); ctx.lineTo(8, -4); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(-1, -15); ctx.lineTo(2, -15); ctx.lineTo(3.5, -11.5); ctx.lineTo(-2.5, -11.5); ctx.closePath(); ctx.fill();

            ctx.save();
            ctx.translate(1, -25);
            ctx.fillStyle = '#f1ddd1'; ctx.fillRect(-3.5, -3, 7, 5);
            const fg = ctx.createRadialGradient(2, -12, 1.5, 0.5, -10, 10);
            fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.65, '#f8ebe3'); fg.addColorStop(1, '#d4b5a3');
            ctx.fillStyle = fg; ctx.strokeStyle = '#9c7f6f'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.ellipse(0.5, -10, 8.4, 9.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(71, 85, 105, 0.28)';
            ctx.beginPath(); ctx.arc(1.5, -6, 6.5, 0.1, Math.PI - 0.2); ctx.fill();
            ctx.fillStyle = '#18181b';
            ctx.beginPath();
            ctx.moveTo(-8, -11); ctx.quadraticCurveTo(-9, -22, 1, -21);
            ctx.quadraticCurveTo(9, -21, 9, -12); ctx.quadraticCurveTo(3, -16, -8, -11);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = wk.bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 0.8;
            ctx.fillRect(-8, -15.5, 16.5, 3.2); ctx.strokeRect(-8, -15.5, 16.5, 3.2);
            ctx.beginPath();
            ctx.moveTo(-8, -14); ctx.lineTo(-16, -15 + pump * 2.5); ctx.lineTo(-15, -12 + pump * 2.5); ctx.lineTo(-8, -12.5);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.25;
            ctx.fillRect(1.5, -12.5, 6.8, 4.2); ctx.strokeRect(1.5, -12.5, 6.8, 4.2);
            ctx.beginPath(); ctx.moveTo(-6, -10.5); ctx.lineTo(1.5, -10.5); ctx.stroke();
            if (runnerState.spurting) {
                ctx.fillStyle = '#7f1d1d';
                ctx.beginPath(); ctx.ellipse(4.5, -4.5, 3.2, 2.2, 0, 0, Math.PI * 2); ctx.fill();
            }
            if (runnerState.tired) {
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath(); ctx.arc(-4, -10, 1.8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();

            drawTaperedLimb(ctx, -1, -15, 9 + pump * 8, -8 - pump * 4, 2.8, 2.2, '#fdf7f2', '#9c7f6f');
            const glvG = ctx.createRadialGradient(9 + pump * 8, -9 - pump * 4, 1, 10 + pump * 8, -8 - pump * 4, 5.2);
            glvG.addColorStop(0, '#f87171'); glvG.addColorStop(0.55, '#dc2626'); glvG.addColorStop(1, '#7f1d1d');
            ctx.fillStyle = glvG; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.arc(10 + pump * 8, -8 - pump * 4, 4.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        } else {
            // =================================================================
            // ★立体造形サラブレッド（首・顎・手綱・ハミ・メンコ）＆ 立体騎手（モンキー乗り）
            // =================================================================
            const neckReach = runnerState.spurting ? 3.8 : 0;

            // Flowing layered mane
            ctx.fillStyle = coat.mane;
            ctx.beginPath();
            ctx.moveTo(13, -9);
            ctx.quadraticCurveTo(20, -25, 30 + neckReach, -28);
            ctx.lineTo(27 + neckReach, -19);
            ctx.quadraticCurveTo(17, -15, 11, -5);
            ctx.closePath(); ctx.fill();

            // Muscular Arched Equine Neck with 3D Crest Highlight & Throatlatch Shadow
            const neckGrad = ctx.createLinearGradient(13, -24, 34 + neckReach, 4);
            neckGrad.addColorStop(0, coat.hi);
            neckGrad.addColorStop(0.45, coat.body);
            neckGrad.addColorStop(1, coat.shade);
            ctx.fillStyle = neckGrad;
            ctx.strokeStyle = 'rgba(15, 9, 5, 0.68)'; ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(13, -8);
            ctx.quadraticCurveTo(22, -23, 31 + neckReach, -28);
            ctx.lineTo(36 + neckReach, -21);
            ctx.quadraticCurveTo(29, -8, 22, 5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Neck crest sunlight highlight
            ctx.strokeStyle = 'rgba(255, 250, 235, 0.30)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(15, -10); ctx.quadraticCurveTo(22, -21, 30 + neckReach, -26.5);
            ctx.stroke();

            // Sculpted Thoroughbred Head (rounded cheek jowl + tapered muzzle!)
            const hx = 32 + neckReach, hy = -24;
            // Far ear (darker)
            ctx.fillStyle = coat.shade;
            ctx.beginPath();
            ctx.moveTo(hx + 1, hy - 3); ctx.lineTo(hx + 2 - (runnerState.spurting ? 4 : 0), hy - 9); ctx.lineTo(hx + 4, hy - 3);
            ctx.closePath(); ctx.fill();

            const headG = ctx.createLinearGradient(hx - 2, hy - 5, hx + 11, hy + 7);
            if (horse.hasHood) {
                headG.addColorStop(0, horse.silk.main); headG.addColorStop(1, '#111827');
            } else {
                headG.addColorStop(0, coat.hi); headG.addColorStop(0.55, coat.body); headG.addColorStop(1, coat.shade);
            }
            ctx.fillStyle = headG;
            ctx.beginPath();
            ctx.moveTo(hx - 2.5, hy - 4.5);
            ctx.lineTo(hx + 11.5, hy + 1.8);
            ctx.quadraticCurveTo(hx + 12.8, hy + 5.8, hx + 8.5, hy + 6.8);
            ctx.lineTo(hx + 1, hy + 4.8);
            ctx.quadraticCurveTo(hx - 4.5, hy + 3.8, hx - 2.5, hy - 4.5); // sculpted cheek jowl!
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // White Blaze (流星)
            if (horse.blaze && !horse.hasHood) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(hx + 2, hy - 2.2); ctx.lineTo(hx + 11, hy + 2.4); ctx.lineTo(hx + 9.8, hy + 4.2); ctx.lineTo(hx + 1, hy - 0.2);
                ctx.closePath(); ctx.fill();
            }
            // Near ear (lit)
            ctx.fillStyle = horse.hasHood ? horse.silk.sub : coat.body;
            ctx.beginPath();
            ctx.moveTo(hx - 1.5, hy - 3.2);
            ctx.lineTo(hx - (runnerState.spurting ? 5.5 : 1.2), hy - 9.4);
            ctx.lineTo(hx + 2, hy - 3.2);
            ctx.closePath(); ctx.fill(); ctx.stroke();

            // Leather Bridle + Noseband + Gleaming Silver Bit Ring + Reins!
            ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(hx, hy - 3.5); ctx.lineTo(hx + 7.5, hy + 4.2);
            ctx.moveTo(hx + 6.5, hy + 0.5); ctx.lineTo(hx + 8.5, hy + 5.6);
            ctx.moveTo(hx + 8.2, hy + 4.5); ctx.lineTo(13, -15.5);
            ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath(); ctx.arc(hx + 7.8, hy + 4.4, 1.35, 0, Math.PI * 2); ctx.fill();

            // Blinkers / Glossy Eye with catchlight & Nostril
            if (horse.hasBlinkers) {
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 0.7;
                ctx.beginPath(); ctx.arc(hx + 2.5, hy - 0.5, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
                ctx.fillStyle = '#09090b';
                ctx.beginPath(); ctx.arc(hx + 2.8, hy - 0.5, 1.5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(hx + 3.2, hy - 1.0, 0.55, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#1c1917';
            ctx.beginPath(); ctx.ellipse(hx + 9.8, hy + 3.2, 1.1, 0.7, 0.2, 0, Math.PI * 2); ctx.fill();

            // Aerodynamic 3D Monkey-Mount Jockey!
            const jBob = Math.sin(phase) * 1.4;
            ctx.save();
            ctx.translate(1, -11.5 + jBob);
            // Far thigh/boot (darker depth cue)
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-5 + farOX * 0.4, -2.5); ctx.lineTo(4 + farOX * 0.4, 1.5); ctx.stroke();
            // Near white breeches + glossy riding boot + silver stirrup
            drawTaperedLimb(ctx, -6.5, -2, 3.5, 2.2, 2.6, 2.0, '#f8fafc', '#64748b');
            drawTaperedLimb(ctx, 3.5, 2.2, -0.5, 9.5, 2.0, 1.5, '#18181b', '#09090b');
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.0;
            ctx.strokeRect(-2, 8.2, 3.8, 2.4);
            // Patterned & 3D-Shaded Racing Silks Torso
            ctx.save();
            ctx.rotate(0.55);
            drawSilkPattern(ctx, -6.5, -14.5, 13.5, 14.5, horse.silk);
            ctx.restore();
            // Jockey gripping arm holding reins
            drawTaperedLimb(ctx, 4, -9, 12.5, -4, 2.0, 1.5, horse.silk.sub, '#0f172a');
            // Rounded 3D Jockey Helmet with specular highlight + Goggles
            const helG = ctx.createRadialGradient(8, -16, 1, 9, -14, 6);
            helG.addColorStop(0, '#ffffff'); helG.addColorStop(0.28, wk.cap); helG.addColorStop(1, wk.capRim);
            ctx.fillStyle = helG; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.arc(9, -14, 5.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f5d0b5';
            ctx.beginPath(); ctx.arc(11.0, -12.6, 2.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 0.6;
            ctx.fillRect(10.5, -14.8, 4.0, 2.1); ctx.strokeRect(10.5, -14.8, 4.0, 2.1);
            if (runnerState.spurting) {
                const wAng = Math.sin(runnerState.whipPhase || 0) * 0.9;
                ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(6, -8);
                ctx.lineTo(6 - Math.cos(wAng) * 12, -8 - Math.sin(wAng) * 12);
                ctx.stroke();
            }
            ctx.restore();
        }

        ctx.restore();

        // 8. Crisp Floating Broadcast Gate Number Tag above horse (hidden during KI races!)
        if (!hideOverheadTag && sc > 0.34) {
            const tagY = sy - (horse.isKeita ? 76 : 67) * sc;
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
                const lbl = '🐎兄やん';
                ctx.strokeText(lbl, sx, tagY - r - 6);
                ctx.fillStyle = '#86efac';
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

        // Compute top-4 front battle focus so 1st vs 2nd duels stay clearly framed even in stretched fields!
        const dists = runnersState.map((r) => r.dist).sort((a, b) => b - a);
        const leadD = dists[0] || 0;
        const topK = Math.min(4, dists.length);
        let topSum = 0;
        for (let i = 0; i < topK; i++) topSum += dists[i];
        const topAvgD = topSum / Math.max(1, topK);
        const fourthD = dists[Math.min(3, dists.length - 1)] || leadD;
        const frontSpread = Math.max(0, Math.min(26, leadD - fourthD));
        const extraPull = frontSpread * 0.48;
        const focusD = leadD * 0.78 + topAvgD * 0.22;
        const focusS = SIM.distToS(D, focusD);
        const leadS = SIM.distToS(D, leadD);
        const rem = D - leadD;

        const tw = SIM.getTrackWidth ? SIM.getTrackWidth() : 36;
        const wideExtra = Math.max(0, tw - 36); // 0m at 8 horses .. 30m at 18 full gate!
        const fp = SIM.sampleTrack(focusS, 0.48, race.course.id);

        if (isVtr) {
            // Close-up Telephoto Slow-Mo VTR Camera: tracks right alongside/ahead of the leaders across the wire!
            const finP = SIM.sampleTrack(SIM.FINISH_S, 0.40, race.course.id);
            const vtrCamX = Math.min(finP.x + 20, fp.x + 18);
            const vtrCamY = 6.8 + wideExtra * 0.16;
            const vtrCamZ = 42 + wideExtra * 0.56;
            const tgt = { x: Math.min(finP.x + 10, fp.x + 3), y: fp.y + 2.0, z: fp.z };
            return buildCamera({ x: vtrCamX, y: vtrCamY, z: vtrCamZ }, tgt, 38, W, H);
        }

        if (mode === 'aerial') {
            const camPos = {
                x: fp.x - fp.nx * (88 + extraPull * 0.5 + wideExtra * 0.7) - fp.tx * 16,
                y: 58 + wideExtra * 0.55,
                z: fp.z - fp.nz * (88 + extraPull * 0.5 + wideExtra * 0.7) - fp.tz * 16
            };
            return buildCamera(camPos, { x: fp.x, y: fp.y + 1, z: fp.z }, 50, W, H);
        }

        if (mode === 'straight') {
            const finP = SIM.sampleTrack(SIM.FINISH_S, 0.35, race.course.id);
            const stCamX = Math.min(finP.x + 24, fp.x + 32);
            const camPos = { x: stCamX, y: 10.4 + wideExtra * 0.22, z: 48 + wideExtra * 0.62 };
            return buildCamera(camPos, { x: fp.x + 2, y: fp.y + 1.8, z: fp.z }, 41, W, H);
        }

        if (mode === 'side') {
            const distSide = 64 + extraPull + wideExtra * 0.78;
            const camPos = {
                x: fp.x - fp.nx * distSide + fp.tx * 6,
                y: 17.5 + extraPull * 0.14 + wideExtra * 0.36,
                z: fp.z - fp.nz * distSide + fp.tz * 6
            };
            return buildCamera(camPos, { x: fp.x + fp.tx * 3, y: fp.y + 1.8, z: fp.z + fp.tz * 3 }, 48, W, H);
        }

        // AUTO TV DIRECTOR: Elevated wide-track JRA broadcast angles!
        if (elapsed < 2.4) {
            const sp = SIM.sampleTrack(SIM.distToS(D, 14), 0.48, race.course.id);
            const dStart = 50 + wideExtra * 0.85;
            const camPos = {
                x: sp.x - sp.nx * dStart + sp.tx * 20,
                y: 13.5 + wideExtra * 0.32,
                z: sp.z - sp.nz * dStart + sp.tz * 20
            };
            return buildCamera(camPos, { x: fp.x + fp.tx * 4, y: fp.y + 2.0, z: fp.z + fp.tz * 4 }, 48, W, H);
        }

        if (rem <= 330) {
            // 4. Final Home Stretch Rail-Cam / Tower Pan: tracks smoothly ahead of leaders (NEVER 250m away!)
            const finP = SIM.sampleTrack(SIM.FINISH_S, 0.42, race.course.id);
            const blend = Math.max(0, Math.min(1, (330 - rem) / 290));
            const leadCamX = fp.x + (30 * (1 - blend) + 18 * blend);
            const camX = Math.min(finP.x + 22, leadCamX);
            const camY = (15.2 + wideExtra * 0.30) * (1 - blend) + (8.4 + wideExtra * 0.20) * blend;
            const camZ = (56 + extraPull * 0.4 + wideExtra * 0.68) * (1 - blend) + (44 + wideExtra * 0.56) * blend;
            return buildCamera(
                { x: camX, y: camY, z: camZ },
                { x: Math.min(finP.x + 14, fp.x + 4), y: fp.y + 2.0, z: fp.z },
                44 - blend * 4,
                W, H
            );
        }

        if (rem <= 590) {
            const p4 = SIM.sampleTrack(leadS + 26, 0.5, race.course.id);
            const d4 = 58 + extraPull * 0.65 + wideExtra * 0.78;
            const camPos = {
                x: p4.x - p4.nx * d4,
                y: 15.8 + wideExtra * 0.32,
                z: p4.z - p4.nz * d4
            };
            return buildCamera(camPos, { x: fp.x + fp.tx * 4, y: fp.y + 2.0, z: fp.z + fp.tz * 4 }, 48, W, H);
        }

        // 2. Backstretch / 1st-3rd Corner Elevated Crane Tracking Camera (shows full track width clearly!)
        const dBack = 66 + extraPull + wideExtra * 0.80;
        const camPos = {
            x: fp.x - fp.nx * dBack + fp.tx * 8,
            y: 18.8 + extraPull * 0.14 + wideExtra * 0.36,
            z: fp.z - fp.nz * dBack + fp.tz * 8
        };
        return buildCamera(camPos, { x: fp.x + fp.tx * 3, y: fp.y + 2.0, z: fp.z + fp.tz * 3 }, 48, W, H);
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

            // Screen heading, gentle foreshortening & 3/4 oblique depth factor (anti-flat!)
            const screenRightDot = tp.tx * cam.right.x + tp.tz * cam.right.z;
            const dirSign = screenRightDot >= -0.05 ? 1 : -1;
            const absDot = Math.abs(screenRightDot);
            const foreshorten = Math.max(0.76, Math.min(1.0, absDot * 0.35 + 0.68));
            const oblique = Math.max(0, Math.min(1, 1.0 - absDot));

            drawList.push({
                kind: 'horse',
                cz: proj.cz,
                sx: proj.sx,
                sy: proj.sy,
                scale: proj.scale,
                rs, horse, dirSign, foreshorten, oblique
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
                const alpha = Math.max(0, item.pt.life / item.pt.maxLife);
                if (item.pt.soft) {
                    ctx.globalAlpha = alpha * 0.85;
                    ctx.fillStyle = item.pt.col;
                    ctx.beginPath(); ctx.ellipse(item.sx, item.sy, r * 1.25, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.globalAlpha = 1;
                } else {
                    ctx.fillStyle = item.pt.col;
                    ctx.globalAlpha = alpha;
                    ctx.beginPath(); ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2); ctx.fill();
                    ctx.globalAlpha = 1;
                }
            } else {
                drawHorseOrKeita(
                    ctx, item.sx, item.sy, item.scale,
                    item.rs, item.horse, item.dirSign, item.foreshorten,
                    timeSec, betGates.has(item.horse.gateNum),
                    !!race.isKI,
                    item.oblique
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

        // 7. Broadcast Slow-Motion VTR Overlay (Cinematic Vignette & TV Scanlines; Badge is DOM #tv-vtr-pill)
        if (isVtr) {
            ctx.save();
            const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.28, W * 0.5, H * 0.5, W * 0.65);
            vig.addColorStop(0, 'rgba(0,0,0,0)');
            vig.addColorStop(1, 'rgba(0,0,0,0.40)');
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, W, H);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
            for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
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

        // Photo strip frame (adapts cleanly to any viewport aspect ratio, never hidden under top HUD)
        const padX = Math.max(12, W * 0.04);
        const topPad = Math.max(16, H * 0.12);
        const botPad = Math.max(14, H * 0.08);
        const padY = topPad;
        const fw = W - padX * 2;
        const fh = Math.max(160, H - topPad - botPad);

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
        const wireX = padX + fw * 0.64;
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
            const bSc = r.horse.sizeScale || 1.0;
            const clampedRowScale = Math.min(13.5, rowH * 0.185) / (bSc > 1.25 ? (1 + (bSc - 1.25) * 0.65) : 1.0);
            const adjHorseX = wireX - (noseOffsetPx * Math.min(1.22, Math.max(0.72, bSc))) - behindPx;
            drawHorseOrKeita(ctx, adjHorseX, ry, clampedRowScale, fakeState, r.horse, 1, 1, 1.0, betGates && betGates.has(r.gateNum), !!race.isKI, 0.18);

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

        // Dynamic N runners calmly walking around the paddock ring (depth-sorted by y!)
        const pN = Math.max(1, race.horses.length);
        const pScaleMul = pN >= 14 ? 0.78 : (pN >= 10 ? 0.88 : 1.0);
        const items = race.horses.map((h, i) => {
            const ang = (i / pN) * Math.PI * 2 + timeSec * 0.22;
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
            drawHorseOrKeita(ctx, hx, hy, 8.8 * depthScale * pScaleMul, walkState, h, dir, 0.94, timeSec, betGates && betGates.has(h.gateNum));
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

        const tw = SIM.getTrackWidth ? SIM.getTrackWidth() : 36;
        const pad = 10;
        const mw = w - pad * 2, mh = h - pad * 2;
        const halfX = 330 + tw;
        const minZ = -tw - 8;
        const spanZ = 290 + tw * 2;
        const mapPt = (wx, wz) => ({
            px: x + pad + ((wx + halfX) / (halfX * 2)) * mw,
            py: y + pad + (((285 + tw) - wz) / spanZ) * mh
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
