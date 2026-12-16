'use strict';

// =========================================================================
// Phase 1+ Sculpted 3D Battle Renderer (Pure Three.js r147 UMD / file:// safe)
// Zero external .glb models, zero Sphere/Capsule doll parts, 512x512 PBR maps
// =========================================================================
const renderer3D = (() => {
    const MAX_RIBBON_VERTS = 24;
    const POOL_RINGS = 14;
    const POOL_SPARKS = 72;
    const POOL_DUST = 28;

    let ready = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let canvasEl = null;

    // Stage & lighting references
    let stageAlleyGroup = null;
    let stageGymGroup = null;
    let hemiLight = null;
    let keyLight = null;
    let fillLight = null;
    let rimLeftLight = null;
    let rimRightLight = null;
    let backWarmLight = null;
    let neonLeftMat = null;
    let neonRightMat = null;
    let dustPoints = null;
    let dustPositions = null;

    // Shared sculpted geometries & cached 3-map PBR textures
    const sharedGeo = {};
    const pbrCache = {};
    let floorColorTex = null;
    let floorRoughnessTex = null;
    let wallBrickTex = null;
    let buildingWindowsTex = null;
    let shadowDiscTex = null;

    // Fighter rigs mapped by slot ('p1', 'p2')
    const rigs = { p1: null, p2: null };

    // Pooled 3D effects
    const ringPool = [];
    const sparkPool = [];
    const dustPool = [];

    // Dynamic cinema camera state
    const camState = {
        x: 0,
        y: 1.30,
        z: 4.5,
        lookX: 0,
        lookY: 0.94,
        lookZ: 0,
        dramaTimer: 0,
        dramaMax: 1,
        dramaOrbitX: 0,
        dramaZoom: 0,
        dramaFocusX: 0,
        dramaFocusY: 1.05
    };

    function hasThree() {
        return typeof THREE !== 'undefined' && typeof THREE.WebGLRenderer === 'function';
    }

    function toWorldX(x2d) {
        return ((Number.isFinite(x2d) ? x2d : 450) - 450) / 88;
    }

    function toWorldY(y2d) {
        const gY = (typeof GROUND_Y !== 'undefined') ? GROUND_Y : 456;
        return Math.max(0, (gY - (Number.isFinite(y2d) ? y2d : gY)) / 92);
    }

    function clamp(v, lo, hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    function smoothstep(edge0, edge1, x) {
        const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
        return t * t * (3 - 2 * t);
    }

    function gaussian(x, mu, sigma) {
        const d = (x - mu) / (sigma || 1);
        return Math.exp(-0.5 * d * d);
    }

    function adjustHex(hexStr, delta) {
        const clean = (hexStr || '#c88b62').replace('#', '');
        const num = parseInt(clean, 16) || 0xc88b62;
        const r = clamp(((num >> 16) & 255) + delta, 0, 255);
        const g = clamp(((num >> 8) & 255) + Math.round(delta * 0.85), 0, 255);
        const b = clamp((num & 255) + Math.round(delta * 0.72), 0, 255);
        return `rgb(${r},${g},${b})`;
    }

    function createCanvasTex(canvas, isColor = false, repeatX = 1, repeatY = 1) {
        const tex = new THREE.CanvasTexture(canvas);
        if (repeatX !== 1 || repeatY !== 1) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(repeatX, repeatY);
        }
        if (isColor) {
            tex.encoding = THREE.sRGBEncoding;
        }
        tex.needsUpdate = true;
        return tex;
    }

    function makeCanvas(w, h) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return [c, c.getContext('2d')];
    }

    // ---------------------------------------------------------------------
    // 1. Procedural 512x512 PBR Texture Factory (Color + Bump + Roughness)
    // ---------------------------------------------------------------------
    function makeShadowDiscTexture() {
        const [c, g] = makeCanvas(128, 128);
        const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
        grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return createCanvasTex(c, false);
    }

    function makeAsphaltColorTexture() {
        const [c, g] = makeCanvas(256, 256);
        g.fillStyle = '#0f141e';
        g.fillRect(0, 0, 256, 256);
        const puddles = [
            [68, 92, 56, 28], [186, 152, 64, 30], [116, 206, 48, 22], [190, 56, 44, 20]
        ];
        for (let i = 0; i < puddles.length; i++) {
            const [px, py, rx, ry] = puddles[i];
            const gr = g.createRadialGradient(px, py, 4, px, py, rx);
            gr.addColorStop(0, '#05080f');
            gr.addColorStop(0.75, '#0a0e18');
            gr.addColorStop(1, 'rgba(15,20,30,0)');
            g.fillStyle = gr;
            g.beginPath();
            g.ellipse(px, py, rx, ry, 0.25, 0, Math.PI * 2);
            g.fill();
        }
        g.fillStyle = 'rgba(100, 116, 139, 0.13)';
        g.fillRect(120, 12, 16, 68);
        g.fillRect(120, 140, 16, 68);
        for (let i = 0; i < 850; i++) {
            const gx = (i * 73) % 256;
            const gy = (i * 139) % 256;
            g.fillStyle = (i % 3 === 0) ? 'rgba(56, 68, 92, 0.22)' : 'rgba(5, 7, 13, 0.34)';
            g.fillRect(gx, gy, 2, 2);
        }
        return createCanvasTex(c, true, 5, 6);
    }

    function makeAsphaltRoughnessTexture() {
        const [c, g] = makeCanvas(256, 256);
        g.fillStyle = '#c8c8c8';
        g.fillRect(0, 0, 256, 256);
        const puddles = [
            [68, 92, 54, 28], [186, 152, 62, 30], [116, 206, 48, 22], [190, 56, 44, 20]
        ];
        for (let i = 0; i < puddles.length; i++) {
            const [px, py, rx, ry] = puddles[i];
            const gr = g.createRadialGradient(px, py, 4, px, py, rx);
            gr.addColorStop(0, '#262626');
            gr.addColorStop(0.7, '#545454');
            gr.addColorStop(1, 'rgba(200,200,200,0)');
            g.fillStyle = gr;
            g.beginPath();
            g.ellipse(px, py, rx, ry, 0.25, 0, Math.PI * 2);
            g.fill();
        }
        for (let i = 0; i < 650; i++) {
            const gx = (i * 73) % 256;
            const gy = (i * 139) % 256;
            g.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.12)' : 'rgba(25,25,25,0.18)';
            g.fillRect(gx, gy, 2, 2);
        }
        return createCanvasTex(c, false, 3, 4);
    }

    function makeBrickTexture() {
        const [c, g] = makeCanvas(256, 256);
        g.fillStyle = '#202430';
        g.fillRect(0, 0, 256, 256);
        const rows = 16;
        const cols = 8;
        const bw = 256 / cols;
        const bh = 256 / rows;
        for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (bw * 0.5);
            for (let col = -1; col <= cols; col++) {
                const shade = 30 + ((r * 13 + col * 7) % 18);
                g.fillStyle = `rgb(${shade + 10}, ${shade + 4}, ${shade + 7})`;
                g.fillRect(col * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
            }
        }
        g.fillStyle = 'rgba(244, 63, 94, 0.22)';
        g.beginPath(); g.ellipse(88, 212, 54, 18, -0.15, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(34, 211, 238, 0.20)';
        g.beginPath(); g.ellipse(178, 198, 46, 16, 0.2, 0, Math.PI * 2); g.fill();
        return createCanvasTex(c, true, 3, 2);
    }

    function makeBuildingWindowsTexture() {
        const [c, g] = makeCanvas(128, 256);
        g.fillStyle = '#080c16';
        g.fillRect(0, 0, 128, 256);
        for (let y = 14; y < 242; y += 22) {
            for (let x = 12; x < 114; x += 22) {
                const seed = x * 7 + y * 13;
                if (seed % 5 === 0) continue;
                g.fillStyle = (seed % 4 === 0) ? '#38bdf8' : '#fde68a';
                g.fillRect(x, y, 12, 13);
            }
        }
        return createCanvasTex(c, true);
    }

    function makeNeonSignTexture(text, bgHex, borderHex, textHex) {
        const [c, g] = makeCanvas(256, 128);
        g.fillStyle = bgHex;
        g.fillRect(0, 0, 256, 128);
        g.strokeStyle = borderHex;
        g.lineWidth = 8;
        g.strokeRect(8, 8, 240, 112);
        g.fillStyle = textHex;
        g.font = '900 54px "Black Ops One", "Noto Sans JP", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, 128, 66);
        return createCanvasTex(c, true);
    }

    // --- 256x256 Stylized Fiber / Buzzcut Hair PBR Triad (sRGB Color + Bump + Roughness) ---
    function getHairPBR(hairHex, hairStyle) {
        const key = `hair_${hairHex}_${hairStyle || 'short'}`;
        if (pbrCache[key]) return pbrCache[key];

        const [cc, gc] = makeCanvas(256, 256);
        const [cb, gb] = makeCanvas(256, 256);
        const [cr, gr] = makeCanvas(256, 256);

        gc.fillStyle = hairHex || '#10131a';
        gc.fillRect(0, 0, 256, 256);
        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, 256, 256);
        gr.fillStyle = hairStyle === 'buzzcut' ? '#dcdcdc' : '#bcbcbc';
        gr.fillRect(0, 0, 256, 256);

        if (hairStyle === 'buzzcut') {
            for (let i = 0; i < 1600; i++) {
                const bx = (i * 157) % 256;
                const by = (i * 97) % 256;
                gc.fillStyle = (i % 3 === 0) ? adjustHex(hairHex, 10) : adjustHex(hairHex, -10);
                gc.fillRect(bx, by, 1.5, 1.5);
                gb.fillStyle = (i % 2 === 0) ? '#a6a6a6' : '#5c5c5c';
                gb.fillRect(bx, by, 1.5, 1.5);
            }
        } else {
            for (let x = 0; x < 256; x += 4) {
                const hi = (x % 8 === 0);
                gc.fillStyle = hi ? adjustHex(hairHex, 14) : adjustHex(hairHex, -12);
                gc.fillRect(x, 0, 2, 256);
                gb.fillStyle = hi ? '#9a9a9a' : '#646464';
                gb.fillRect(x, 0, 2, 256);
            }
        }

        const pbr = {
            map: createCanvasTex(cc, true),
            bumpMap: createCanvasTex(cb, false),
            roughnessMap: createCanvasTex(cr, false)
        };
        pbrCache[key] = pbr;
        return pbr;
    }

    // --- 512x512 Character Skull Base PBR Triad (Skin + Crown/Temple Hair only, NO cylindrical face features) ---
    function getFacePBR(profile) {
        const key = `skull_${profile.id}_${profile.skinHex}_${profile.hairHex}_${profile.hairStyle}_${!!profile.hasStubble}`;
        if (pbrCache[key]) return pbrCache[key];

        const [cc, gc] = makeCanvas(512, 512); // Color
        const [cb, gb] = makeCanvas(512, 512); // Bump
        const [cr, gr] = makeCanvas(512, 512); // Roughness

        gc.fillStyle = profile.skinHex;
        gc.fillRect(0, 0, 512, 512);
        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, 512, 512);
        gr.fillStyle = '#b6b6b6'; // ~0.71 natural matte skin
        gr.fillRect(0, 0, 512, 512);

        // Under-jaw & occipital shading
        const jawGrad = gc.createLinearGradient(0, 280, 0, 512);
        jawGrad.addColorStop(0, 'rgba(0,0,0,0)');
        jawGrad.addColorStop(0.70, 'rgba(38,14,7,0.16)');
        jawGrad.addColorStop(1, 'rgba(18,7,3,0.34)');
        gc.fillStyle = jawGrad;
        gc.fillRect(0, 0, 512, 512);

        // Subtle pore micro-grain
        for (let i = 0; i < 800; i++) {
            const gx = (i * 193) % 512;
            const gy = 120 + ((i * 271) % 360);
            gb.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
            gb.fillRect(gx, gy, 2, 2);
        }

        // Scalp / sideburns / nape base (kept strictly outside front face arc x=144..368, y>=104)
        if (profile.hairStyle === 'buzzcut') {
            gc.fillStyle = profile.hairHex;
            gc.fillRect(0, 0, 512, 102);
            gc.beginPath();
            gc.moveTo(0, 92);
            gc.lineTo(146, 92);
            gc.quadraticCurveTo(158, 185, 140, 325);
            gc.lineTo(0, 340);
            gc.closePath();
            gc.fill();

            gc.beginPath();
            gc.moveTo(512, 92);
            gc.lineTo(366, 92);
            gc.quadraticCurveTo(354, 185, 372, 325);
            gc.lineTo(512, 340);
            gc.closePath();
            gc.fill();

            gr.fillStyle = '#e2e2e2';
            gr.fillRect(0, 0, 512, 102);
        } else {
            gc.fillStyle = profile.hairHex;
            gc.fillRect(0, 0, 512, 106);
            gc.fillRect(0, 0, 142, 330);
            gc.fillRect(370, 0, 142, 330);
            gr.fillStyle = '#d6d6d6';
            gr.fillRect(0, 0, 512, 104);
        }

        // Soft lateral jaw stubble wash for B-PAN outside front face plate
        if (profile.hasStubble) {
            gc.fillStyle = 'rgba(20, 22, 28, 0.18)';
            gc.fillRect(0, 330, 152, 130);
            gc.fillRect(360, 330, 152, 130);
        }

        const pbr = {
            map: createCanvasTex(cc, true),
            bumpMap: createCanvasTex(cb, false),
            roughnessMap: createCanvasTex(cr, false)
        };
        pbrCache[key] = pbr;
        return pbr;
    }

    // --- 512x512 Sifu / Virtua Fighter Hardboiled Front FacePlate PBR Triad ---
    // Exact UV lock with buildFrontArcBandGeometry(0.05, 0.82, 0.85, 0.0007):
    //   canvasX(theta) = ((theta + 0.85) / 1.70) * 512 -> center = 256, eyes(±0.31) = 163 / 349
    //   canvasY(h)     = (1 - (h - 0.05) / 0.77) * 512 -> brows(0.63) = 126, eyes(0.565) = 170, mouth(0.275) = 362
    function getFrontFacePlatePBR(profile) {
        const key = `hb_face_${profile.id}_${profile.skinHex}_${profile.eyeHex}_${profile.hairHex}_${profile.browHex || ''}_${profile.hairStyle}_${profile.maskStyle || ''}_${!!profile.hasStubble}`;
        if (pbrCache[key]) return pbrCache[key];

        const [cc, gc] = makeCanvas(512, 512); // Color
        const [cb, gb] = makeCanvas(512, 512); // Bump
        const [cr, gr] = makeCanvas(512, 512); // Roughness
        const [ca, ga] = makeCanvas(512, 512); // Smooth feather AlphaMap

        gc.fillStyle = profile.skinHex;
        gc.fillRect(0, 0, 512, 512);
        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, 512, 512);
        gr.fillStyle = '#b4b4b4';
        gr.fillRect(0, 0, 512, 512);

        // Smooth feather radial AlphaMap (zero sharp patch borders)
        ga.fillStyle = '#000000';
        ga.fillRect(0, 0, 512, 512);
        const alphaGrad = ga.createRadialGradient(256, 250, 148, 256, 252, 244);
        alphaGrad.addColorStop(0, '#ffffff');
        alphaGrad.addColorStop(0.64, '#ffffff');
        alphaGrad.addColorStop(0.86, '#909090');
        alphaGrad.addColorStop(1, '#000000');
        ga.fillStyle = alphaGrad;
        ga.fillRect(0, 0, 512, 512);

        // Chiseled Planar Forehead & Zygomatic Highlights (clean hardboiled planes, NO round cheek blobs)
        const foreheadPlane = gc.createLinearGradient(0, 26, 0, 128);
        foreheadPlane.addColorStop(0, adjustHex(profile.skinHex, 10));
        foreheadPlane.addColorStop(0.55, adjustHex(profile.skinHex, 16));
        foreheadPlane.addColorStop(1, 'rgba(0,0,0,0)');
        gc.fillStyle = foreheadPlane;
        gc.fillRect(90, 24, 332, 108);

        [-1, 1].forEach((side) => {
            // Subtle temple/jaw edge chiseled shadow for strong silhouette
            const edgeShade = gc.createLinearGradient(256 + side * 95, 0, 256 + side * 235, 0);
            edgeShade.addColorStop(0, 'rgba(28, 11, 6, 0)');
            edgeShade.addColorStop(1, 'rgba(28, 11, 6, 0.24)');
            gc.fillStyle = edgeShade;
            gc.fillRect(side < 0 ? 0 : 256, 70, 256, 390);

            // Clean angular malar plane catchlight + gentle hollow along lower jaw edge
            const malar = gc.createLinearGradient(256 + side * 74, 210, 256 + side * 142, 285);
            malar.addColorStop(0, adjustHex(profile.skinHex, 12));
            malar.addColorStop(1, 'rgba(0,0,0,0)');
            gc.fillStyle = malar;
            gc.beginPath();
            gc.moveTo(256 + side * 66, 214);
            gc.lineTo(256 + side * 155, 224);
            gc.lineTo(256 + side * 145, 290);
            gc.lineTo(256 + side * 78, 264);
            gc.closePath();
            gc.fill();
        });

        // Under-chin & neck transition shadow (y=415..512)
        const chinUnder = gc.createLinearGradient(0, 412, 0, 512);
        chinUnder.addColorStop(0, 'rgba(26, 10, 5, 0)');
        chinUnder.addColorStop(1, 'rgba(26, 10, 5, 0.36)');
        gc.fillStyle = chinUnder;
        gc.fillRect(0, 412, 512, 100);

        // Specular T-zone highlights in RoughnessMap
        const sheen = (x, y, rx, ry, alpha) => {
            const rg = gr.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
            rg.addColorStop(0, `rgba(116,116,116,${alpha})`);
            rg.addColorStop(1, 'rgba(180,180,180,0)');
            gr.fillStyle = rg;
            gr.beginPath(); gr.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); gr.fill();
        };
        sheen(256, 78, 80, 30, 0.72);
        sheen(256, 214, 12, 54, 0.78);
        sheen(136, 232, 34, 20, 0.60);
        sheen(376, 232, 34, 20, 0.60);

        // Subtle skin micro-grain on BumpMap
        for (let i = 0; i < 800; i++) {
            const px = (i * 199) % 512;
            const py = 24 + ((i * 283) % 460);
            gb.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
            gb.fillRect(px, py, 2, 2);
        }

        // B-PAN crisp buzzcut M-hairline along top edge (h ~ 0.77..0.82 -> y = 0..32)
        if (profile.hairStyle === 'buzzcut') {
            gc.fillStyle = profile.hairHex;
            gc.beginPath();
            gc.moveTo(0, 0);
            gc.lineTo(512, 0);
            gc.lineTo(512, 68);
            gc.quadraticCurveTo(444, 42, 386, 24);
            gc.quadraticCurveTo(316, 12, 256, 22);
            gc.quadraticCurveTo(196, 12, 126, 24);
            gc.quadraticCurveTo(68, 42, 0, 68);
            gc.closePath();
            gc.fill();
            gr.fillStyle = '#e0e0e0';
            gr.fillRect(0, 0, 512, 28);
        }

        // Natural Short 5-o'clock Stubble Shadow (B-PAN: clean charcoal wash + fine micro-stipple, NO bumpy 2x2 dots)
        if (profile.hasStubble) {
            const stubbleGrad = gc.createRadialGradient(256, 386, 28, 256, 392, 166);
            stubbleGrad.addColorStop(0, 'rgba(20, 22, 28, 0.25)');
            stubbleGrad.addColorStop(0.75, 'rgba(20, 22, 28, 0.16)');
            stubbleGrad.addColorStop(1, 'rgba(20, 22, 28, 0)');
            gc.fillStyle = stubbleGrad;
            gc.beginPath();
            gc.ellipse(256, 392, 164, 92, 0, 0, Math.PI * 2);
            gc.fill();

            // Subtle upper-lip mustache shadow strip
            gc.fillStyle = 'rgba(20, 22, 28, 0.20)';
            gc.beginPath();
            gc.ellipse(256, 326, 56, 15, 0, 0, Math.PI * 2);
            gc.fill();

            for (let i = 0; i < 950; i++) {
                const mode = i % 4;
                const sx = mode === 0 ? (196 + ((i * 47) % 120)) : (96 + ((i * 137) % 320));
                const sy = mode === 0 ? (312 + ((i * 23) % 28)) : (330 + ((i * 89) % 134));
                const inMouthCore = Math.abs(sx - 256) < 52 && Math.abs(sy - 362) < 16;
                const dxN = (sx - 256) / 162;
                const dyN = (sy - 392) / 92;
                if (!inMouthCore && dxN * dxN + dyN * dyN <= 1.0) {
                    gc.fillStyle = (i % 2 === 0) ? 'rgba(16, 18, 24, 0.24)' : 'rgba(28, 30, 36, 0.16)';
                    gc.fillRect(sx, sy, 1.2, 1.2);
                }
            }
            gr.fillStyle = 'rgba(218, 218, 218, 0.55)';
            gr.beginPath(); gr.ellipse(256, 392, 160, 90, 0, 0, Math.PI * 2); gr.fill();
        }

        if (profile.maskStyle === 'visor') {
            gc.fillStyle = 'rgba(10, 12, 20, 0.72)';
            gc.fillRect(88, 128, 336, 68);
        } else if (profile.maskStyle === 'skull') {
            [-1, 1].forEach((side) => {
                const ex = 256 + side * 93;
                const ey = 170;
                gc.fillStyle = '#07080d';
                gc.beginPath(); gc.ellipse(ex, ey, 36, 26, side * -0.06, 0, Math.PI * 2); gc.fill();
                gc.fillStyle = profile.eyeHex || '#f43f5e';
                gc.beginPath(); gc.arc(ex, ey, 11, 0, Math.PI * 2); gc.fill();
            });
            gc.fillStyle = '#090b10';
            gc.beginPath();
            gc.moveTo(256, 214); gc.lineTo(270, 272); gc.lineTo(256, 267); gc.lineTo(242, 272);
            gc.closePath();
            gc.fill();
        } else {
            // Deep Hardboiled Brow-Bone Shadow Shelf (Sifu / Virtua Fighter recessed gaze shadow)
            [-1, 1].forEach((side) => {
                const ex = 256 + side * 93;
                const ey = 166;
                const browSock = gc.createRadialGradient(ex, ey - 8, 6, ex, ey - 4, 52);
                browSock.addColorStop(0, 'rgba(26, 11, 7, 0.54)');
                browSock.addColorStop(0.58, 'rgba(26, 11, 7, 0.28)');
                browSock.addColorStop(1, 'rgba(26, 11, 7, 0)');
                gc.fillStyle = browSock;
                gc.beginPath(); gc.ellipse(ex, ey - 4, 48, 25, side * -0.08, 0, Math.PI * 2); gc.fill();
            });

            // Sharp Masculine Tapered Eyebrows (clean blade shape, y=114..136)
            const browCol = profile.browHex || (profile.hairHex === '#f8fafc' ? '#334155' : profile.hairHex) || '#101014';
            [-1, 1].forEach((side) => {
                const innerX = 256 + side * 42;  // 214 / 298
                const peakX = 256 + side * 124;  // 132 / 380
                const tailX = 256 + side * 150;  // 106 / 406
                gc.fillStyle = browCol;
                gc.beginPath();
                gc.moveTo(innerX, 134);
                gc.lineTo(peakX, 117);
                gc.lineTo(tailX, 125);
                gc.lineTo(tailX, 130);
                gc.lineTo(peakX, 125);
                gc.lineTo(innerX, 142);
                gc.closePath();
                gc.fill();

                gb.fillStyle = '#b4b4b4';
                gb.beginPath();
                gb.moveTo(innerX, 134); gb.lineTo(peakX, 117); gb.lineTo(tailX, 125);
                gb.lineTo(peakX, 125); gb.lineTo(innerX, 142);
                gb.closePath();
                gb.fill();
            });
            gr.fillStyle = '#d4d4d4';
            gr.fillRect(104, 112, 114, 34);
            gr.fillRect(294, 112, 114, 34);

            // Narrowed Hardboiled Eyes (切れ長・鋭い眼光, small muted sclera ry=5.8)
            const isFeminine = (profile.hairStyle === 'nurse' || profile.hairStyle === 'long');
            const eyeRx = 23;
            const eyeRy = isFeminine ? 7.2 : 5.6;
            [-1, 1].forEach((side) => {
                const ex = 256 + side * 93;
                const ey = 170;

                // Muted warm sclera (never stark white doll stare)
                gc.fillStyle = '#d4cfc8';
                gc.beginPath(); gc.ellipse(ex, ey, eyeRx, eyeRy, side * -0.07, 0, Math.PI * 2); gc.fill();

                gc.save();
                gc.beginPath(); gc.ellipse(ex, ey, eyeRx, eyeRy, side * -0.07, 0, Math.PI * 2); gc.clip();

                // Overhanging upper lid shadow across top half of sclera
                const lidAO = gc.createLinearGradient(ex, ey - eyeRy, ex, ey + 2);
                lidAO.addColorStop(0, 'rgba(22, 10, 8, 0.56)');
                lidAO.addColorStop(1, 'rgba(22, 10, 8, 0.08)');
                gc.fillStyle = lidAO;
                gc.fillRect(ex - eyeRx, ey - eyeRy, eyeRx * 2, eyeRy * 2);

                // Dark focused iris & pupil
                const irisR = 7.4;
                gc.fillStyle = adjustHex(profile.eyeHex || '#3a2214', -26);
                gc.beginPath(); gc.arc(ex, ey, irisR, 0, Math.PI * 2); gc.fill();
                gc.fillStyle = profile.eyeHex || '#472c1c';
                gc.beginPath(); gc.arc(ex, ey, irisR - 1.5, 0, Math.PI * 2); gc.fill();

                gc.fillStyle = '#060709';
                gc.beginPath(); gc.arc(ex, ey, 3.6, 0, Math.PI * 2); gc.fill();

                // Subtle pinpoint catchlight (natural life, no anime sparkle)
                gc.fillStyle = 'rgba(255, 252, 245, 0.85)';
                gc.beginPath(); gc.arc(ex + 2.2, ey - 1.4, 1.35, 0, Math.PI * 2); gc.fill();
                gc.restore();

                // Crisp angular upper lash/eyelid line extending slightly into sleek outer corner
                gc.strokeStyle = '#0c0809';
                gc.lineWidth = 3.8;
                gc.lineCap = 'round';
                gc.beginPath();
                gc.moveTo(ex - side * (eyeRx - 1), ey + 1.4);
                gc.quadraticCurveTo(ex, ey - eyeRy - 2.6, ex + side * (eyeRx + 4), ey - 2.0);
                gc.stroke();

                // Subtle lower rim shadow
                gc.strokeStyle = 'rgba(34, 13, 8, 0.42)';
                gc.lineWidth = 1.5;
                gc.beginPath();
                gc.moveTo(ex - eyeRx + 3, ey + 2.2);
                gc.quadraticCurveTo(ex, ey + eyeRy + 1.8, ex + eyeRx - 2, ey + 1.6);
                gc.stroke();

                gr.fillStyle = '#242424';
                gr.beginPath(); gr.ellipse(ex, ey, eyeRx, eyeRy, 0, 0, Math.PI * 2); gr.fill();
                gb.strokeStyle = '#525252';
                gb.lineWidth = 2.5;
                gb.beginPath(); gb.ellipse(ex, ey, eyeRx, eyeRy, 0, 0, Math.PI * 2); gb.stroke();
            });
        }

        // Low Integrated Triangular Nose Shading (subtle ridge + gentle slopes, NO big dark circles)
        if (profile.maskStyle !== 'skull') {
            const bridgeHi = gc.createLinearGradient(0, 160, 0, 272);
            bridgeHi.addColorStop(0, 'rgba(0,0,0,0)');
            bridgeHi.addColorStop(0.35, adjustHex(profile.skinHex, 18));
            bridgeHi.addColorStop(0.85, adjustHex(profile.skinHex, 20));
            bridgeHi.addColorStop(1, 'rgba(0,0,0,0)');
            gc.fillStyle = bridgeHi;
            gc.fillRect(251, 162, 10, 110);

            // Soft flanking slopes of triangular nasal ridge
            gc.fillStyle = 'rgba(38, 15, 9, 0.22)';
            gc.beginPath();
            gc.moveTo(247, 164); gc.lineTo(234, 174); gc.lineTo(233, 274); gc.lineTo(249, 272);
            gc.closePath();
            gc.fill();
            gc.beginPath();
            gc.moveTo(265, 164); gc.lineTo(278, 174); gc.lineTo(279, 274); gc.lineTo(263, 272);
            gc.closePath();
            gc.fill();

            // Under-nose V shadow + small understated nostril slits
            gc.fillStyle = 'rgba(34, 13, 8, 0.34)';
            gc.beginPath();
            gc.moveTo(238, 276); gc.quadraticCurveTo(256, 290, 274, 276);
            gc.quadraticCurveTo(256, 282, 238, 276);
            gc.fill();

            gc.fillStyle = 'rgba(32, 11, 7, 0.68)';
            gc.beginPath();
            gc.ellipse(244, 278, 4.2, 1.8, 0.24, 0, Math.PI * 2);
            gc.ellipse(268, 278, 4.2, 1.8, -0.24, 0, Math.PI * 2);
            gc.fill();
        }

        // Subtle Philtrum + Taut Straight Hardboiled Mouth (引き締まった一文字の口元, NO puffy lips)
        gc.fillStyle = 'rgba(38, 15, 9, 0.16)';
        gc.fillRect(251, 294, 10, 42);

        gc.strokeStyle = 'rgba(38, 15, 9, 0.20)';
        gc.lineWidth = 2.0;
        gc.beginPath();
        gc.moveTo(228, 292); gc.quadraticCurveTo(212, 332, 200, 368);
        gc.moveTo(284, 292); gc.quadraticCurveTo(300, 332, 312, 368);
        gc.stroke();

        // Subtle upper lip shadow plane (skin-integrated, never painted lipstick)
        gc.fillStyle = 'rgba(44, 17, 11, 0.22)';
        gc.beginPath();
        gc.moveTo(214, 361);
        gc.quadraticCurveTo(238, 353, 256, 356);
        gc.quadraticCurveTo(274, 353, 298, 361);
        gc.closePath();
        gc.fill();

        // Firm horizontal mouth parting seam with assertive corners
        gc.strokeStyle = '#28100a';
        gc.lineWidth = 3.0;
        gc.lineCap = 'round';
        gc.beginPath();
        gc.moveTo(212, 362);
        gc.quadraticCurveTo(236, 360, 256, 360.5);
        gc.quadraticCurveTo(276, 360, 300, 362);
        gc.stroke();

        gc.fillStyle = 'rgba(32, 11, 7, 0.65)';
        gc.beginPath();
        gc.arc(211, 362.5, 2.0, 0, Math.PI * 2);
        gc.arc(301, 362.5, 2.0, 0, Math.PI * 2);
        gc.fill();

        // Subtle lower-lip rim light & labiomental shadow cleft
        gc.fillStyle = 'rgba(255, 232, 212, 0.16)';
        gc.fillRect(232, 363, 48, 5);
        gc.strokeStyle = 'rgba(32, 12, 7, 0.36)';
        gc.lineWidth = 3.0;
        gc.beginPath();
        gc.moveTo(236, 384);
        gc.quadraticCurveTo(256, 390, 276, 384);
        gc.stroke();

        gb.strokeStyle = '#565656';
        gb.lineWidth = 3;
        gb.beginPath(); gb.moveTo(212, 361); gb.lineTo(300, 361); gb.stroke();

        const pbr = {
            map: createCanvasTex(cc, true),
            bumpMap: createCanvasTex(cb, false),
            roughnessMap: createCanvasTex(cr, false),
            alphaMap: createCanvasTex(ca, false)
        };
        pbrCache[key] = pbr;
        return pbr;
    }

    // --- 512x512 Muscular Skin PBR Triad (Chest/Abs/Collarbone + Arm/Leg Striations & Veins) ---
    function getMuscleSkinPBR(skinHex, part) {
        const key = `skin_${skinHex}_${part}`;
        if (pbrCache[key]) return pbrCache[key];

        const [cc, gc] = makeCanvas(512, 512);
        const [cb, gb] = makeCanvas(512, 512);
        const [cr, gr] = makeCanvas(512, 512);

        gc.fillStyle = skinHex;
        gc.fillRect(0, 0, 512, 512);
        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, 512, 512);
        gr.fillStyle = '#aeaeae'; // natural matte skin (~0.68)
        gr.fillRect(0, 0, 512, 512);

        const drawMuscleGroove = (x1, y1, cx, cy, x2, y2, width, shadeAlpha, bumpCol) => {
            gc.strokeStyle = `rgba(38, 15, 8, ${shadeAlpha})`;
            gc.lineWidth = width;
            gc.lineCap = 'round';
            gc.beginPath(); gc.moveTo(x1, y1); gc.quadraticCurveTo(cx, cy, x2, y2); gc.stroke();
            gb.strokeStyle = bumpCol || '#525252';
            gb.lineWidth = width;
            gb.lineCap = 'round';
            gb.beginPath(); gb.moveTo(x1, y1); gb.quadraticCurveTo(cx, cy, x2, y2); gb.stroke();
        };

        const highlightMuscle = (x, y, rx, ry, delta, rShade) => {
            const g1 = gc.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
            g1.addColorStop(0, adjustHex(skinHex, delta));
            g1.addColorStop(1, 'rgba(0,0,0,0)');
            gc.fillStyle = g1;
            gc.beginPath(); gc.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); gc.fill();

            const gb1 = gb.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
            gb1.addColorStop(0, 'rgba(218,218,218,0.65)');
            gb1.addColorStop(1, 'rgba(128,128,128,0)');
            gb.fillStyle = gb1;
            gb.beginPath(); gb.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); gb.fill();

            if (rShade) {
                const gr1 = gr.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
                gr1.addColorStop(0, rShade);
                gr1.addColorStop(1, 'rgba(174,174,174,0)');
                gr.fillStyle = gr1;
                gr.beginPath(); gb.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
                gr.beginPath(); gr.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); gr.fill();
            }
        };

        if (part === 'torso') {
            // Chest pectorals & sternum valley (u=0.5 -> x=256, upper torso v=0.15..0.9 -> y=50..440)
            highlightMuscle(212, 165, 38, 42, 20, 'rgba(126,126,126,0.7)');
            highlightMuscle(300, 165, 38, 42, 20, 'rgba(126,126,126,0.7)');
            // Clavicle bones
            drawMuscleGroove(252, 74, 212, 66, 174, 80, 6, 0.28, '#a8a8a8');
            drawMuscleGroove(260, 74, 300, 66, 338, 80, 6, 0.28, '#a8a8a8');
            // Sternal cleft & lower pectoral shadow folds
            drawMuscleGroove(256, 86, 256, 150, 256, 224, 7, 0.34, '#444444');
            drawMuscleGroove(256, 206, 214, 218, 172, 190, 9, 0.42, '#424242');
            drawMuscleGroove(256, 206, 298, 218, 340, 190, 9, 0.42, '#424242');
            // Serratus anterior ribs on sides
            for (let s = 0; s < 3; s++) {
                drawMuscleGroove(155, 255 + s * 34, 175, 272 + s * 34, 192, 286 + s * 34, 5, 0.22, '#5c5c5c');
                drawMuscleGroove(357, 255 + s * 34, 337, 272 + s * 34, 320, 286 + s * 34, 5, 0.22, '#5c5c5c');
            }
            // Spine back groove
            drawMuscleGroove(4, 110, 4, 260, 4, 420, 10, 0.34, '#484848');
            drawMuscleGroove(508, 110, 508, 260, 508, 420, 10, 0.34, '#484848');
        } else if (part === 'abs') {
            // 6-pack abdominal blocks & linea alba
            drawMuscleGroove(256, 40, 256, 250, 256, 470, 9, 0.36, '#444444');
            for (let row = 0; row < 3; row++) {
                const ay = 110 + row * 112;
                highlightMuscle(224, ay, 25, 42, 18, 'rgba(132,132,132,0.6)');
                highlightMuscle(288, ay, 25, 42, 18, 'rgba(132,132,132,0.6)');
                drawMuscleGroove(192, ay + 48, 224, ay + 54, 256, ay + 50, 7, 0.35, '#464646');
                drawMuscleGroove(256, ay + 50, 288, ay + 54, 320, ay + 48, 7, 0.35, '#464646');
            }
            // Oblique V-lines
            drawMuscleGroove(175, 220, 188, 355, 214, 470, 8, 0.30, '#4c4c4c');
            drawMuscleGroove(337, 220, 324, 355, 298, 470, 8, 0.30, '#4c4c4c');
        } else {
            // Muscular arm/forearm striations & subtle forearm veins
            highlightMuscle(256, 195, 56, 120, 16, 'rgba(128,128,128,0.6)');
            highlightMuscle(185, 210, 36, 110, 12, null);
            highlightMuscle(327, 210, 36, 110, 12, null);
            drawMuscleGroove(205, 85, 200, 220, 216, 390, 5, 0.24, '#565656');
            drawMuscleGroove(307, 85, 312, 220, 296, 390, 5, 0.24, '#565656');
            // Subtle subcutaneous veins on bump & faint blue-violet tint
            gc.strokeStyle = 'rgba(65, 85, 118, 0.20)';
            gc.lineWidth = 2.6;
            gc.beginPath();
            gc.moveTo(246, 140); gc.bezierCurveTo(234, 220, 270, 300, 252, 415);
            gc.moveTo(256, 260); gc.quadraticCurveTo(278, 310, 286, 385);
            gc.stroke();
            gb.strokeStyle = '#9a9a9a';
            gb.lineWidth = 2.4;
            gb.beginPath();
            gb.moveTo(246, 140); gb.bezierCurveTo(234, 220, 270, 300, 252, 415);
            gb.stroke();
        }

        // Skin micro-pore noise
        for (let i = 0; i < 700; i++) {
            const nx = (i * 149) % 512;
            const ny = (i * 233) % 512;
            gb.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
            gb.fillRect(nx, ny, 2, 2);
        }

        const pbr = {
            map: createCanvasTex(cc, true),
            bumpMap: createCanvasTex(cb, false),
            roughnessMap: createCanvasTex(cr, false)
        };
        pbrCache[key] = pbr;
        return pbr;
    }

    // --- 512x512 Indigo Denim PBR Triad (Twill Weave, Vintage Wash, Contrast Stitching & Folds) ---
    function getDenimPBR(kind) {
        const key = `denim_${kind}`;
        if (pbrCache[key]) return pbrCache[key];

        const [cc, gc] = makeCanvas(512, 512);
        const [cb, gb] = makeCanvas(512, 512);
        const [cr, gr] = makeCanvas(512, 512);

        const isJacket = (kind === 'jacket');
        gc.fillStyle = isJacket ? '#1a3f70' : '#122440';
        gc.fillRect(0, 0, 512, 512);
        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, 512, 512);
        gr.fillStyle = '#d8d8d8'; // ~0.85 matte denim
        gr.fillRect(0, 0, 512, 512);

        // Vintage washed fade patches (sunlit front thigh / chest highlights)
        const w1 = gc.createRadialGradient(256, 230, 20, 256, 230, 170);
        w1.addColorStop(0, isJacket ? 'rgba(92, 148, 214, 0.34)' : 'rgba(66, 114, 176, 0.32)');
        w1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        gc.fillStyle = w1;
        gc.fillRect(0, 0, 512, 512);

        // Diagonal indigo twill weave lines (45 deg) across color + bump
        gc.strokeStyle = 'rgba(205, 224, 248, 0.08)';
        gc.lineWidth = 1.2;
        gb.strokeStyle = 'rgba(210, 210, 210, 0.22)';
        gb.lineWidth = 1.2;
        for (let k = -512; k < 1024; k += 6) {
            gc.beginPath(); gc.moveTo(k, 0); gc.lineTo(k + 512, 512); gc.stroke();
            gb.beginPath(); gb.moveTo(k, 0); gb.lineTo(k + 512, 512); gb.stroke();
        }
        // Subtle vertical slub threads
        for (let x = 0; x < 512; x += 9) {
            gc.fillStyle = (x % 18 === 0) ? 'rgba(8, 16, 32, 0.14)' : 'rgba(120, 165, 220, 0.06)';
            gc.fillRect(x, 0, 2, 512);
        }

        // Articulated joint wrinkle creases & denim honeycomb folds
        for (let f = 0; f < 6; f++) {
            const fy = 180 + f * 32;
            const curve = (f % 2 === 0 ? 12 : -10);
            gc.strokeStyle = 'rgba(8, 14, 28, 0.36)';
            gc.lineWidth = 4;
            gc.beginPath(); gc.moveTo(90, fy); gc.quadraticCurveTo(256, fy + curve, 422, fy); gc.stroke();
            gc.strokeStyle = 'rgba(110, 160, 220, 0.16)';
            gc.lineWidth = 2;
            gc.beginPath(); gc.moveTo(90, fy - 4); gc.quadraticCurveTo(256, fy + curve - 4, 422, fy - 4); gc.stroke();
            gb.strokeStyle = '#3c3c3c';
            gb.lineWidth = 4.5;
            gb.beginPath(); gb.moveTo(90, fy); gb.quadraticCurveTo(256, fy + curve, 422, fy); gb.stroke();
            gb.strokeStyle = '#b4b4b4';
            gb.lineWidth = 2.5;
            gb.beginPath(); gb.moveTo(90, fy - 4); gb.quadraticCurveTo(256, fy + curve - 4, 422, fy - 4); gb.stroke();
        }

        // Classic amber-gold double-needle denim seams (left/right outseams & hem)
        gc.strokeStyle = '#d97706';
        gc.lineWidth = 2.2;
        gc.setLineDash([7, 4]);
        [128, 384].forEach((sx) => {
            gc.beginPath(); gc.moveTo(sx, 0); gc.lineTo(sx, 512); gc.stroke();
            gc.beginPath(); gc.moveTo(sx + 5, 0); gc.lineTo(sx + 5, 512); gc.stroke();
            gb.strokeStyle = '#c0c0c0';
            gb.lineWidth = 2;
            gb.beginPath(); gb.moveTo(sx, 0); gb.lineTo(sx, 512); gb.stroke();
        });
        gc.beginPath(); gc.moveTo(0, 488); gc.lineTo(512, 488); gc.stroke();
        gc.setLineDash([]);

        const pbr = {
            map: createCanvasTex(cc, true),
            bumpMap: createCanvasTex(cb, false),
            roughnessMap: createCanvasTex(cr, false)
        };
        pbrCache[key] = pbr;
        return pbr;
    }

    // --- 512x512 Cotton Jersey / Athletic Track Cloth PBR Triad ---
    function getCottonClothPBR(kind) {
        const key = `cloth_${kind}`;
        if (pbrCache[key]) return pbrCache[key];

        const [cc, gc] = makeCanvas(512, 512);
        const [cb, gb] = makeCanvas(512, 512);
        const [cr, gr] = makeCanvas(512, 512);

        // Bright neutral base so Three.js material.color tints cleanly
        gc.fillStyle = '#e8ecf2';
        gc.fillRect(0, 0, 512, 512);
        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, 512, 512);
        gr.fillStyle = '#e2e2e2'; // ~0.89 matte cotton fabric
        gr.fillRect(0, 0, 512, 512);

        // Fine knitted fabric micro-grid weave
        gc.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        gc.lineWidth = 1;
        gb.strokeStyle = 'rgba(200, 200, 200, 0.16)';
        gb.lineWidth = 1;
        for (let i = 0; i < 512; i += 4) {
            gc.beginPath(); gc.moveTo(i, 0); gc.lineTo(i, 512); gc.stroke();
            gb.beginPath(); gb.moveTo(0, i); gb.lineTo(512, i); gb.stroke();
        }

        // Chest / shoulder / knee drape folds & cloth tension creases
        const creases = kind === 'track_pants'
            ? [[110, 140, 256, 175, 402, 138], [105, 220, 256, 205, 407, 224], [115, 290, 256, 316, 397, 290], [120, 385, 256, 372, 392, 390]]
            : [[140, 150, 256, 195, 372, 150], [160, 255, 256, 285, 352, 255], [150, 360, 256, 342, 362, 360], [175, 430, 256, 452, 337, 430]];
        for (let i = 0; i < creases.length; i++) {
            const [x1, y1, cx, cy, x2, y2] = creases[i];
            gc.strokeStyle = 'rgba(0, 0, 0, 0.24)';
            gc.lineWidth = 6;
            gc.lineCap = 'round';
            gc.beginPath(); gc.moveTo(x1, y1); gc.quadraticCurveTo(cx, cy, x2, y2); gc.stroke();
            gc.strokeStyle = 'rgba(255, 255, 255, 0.18)';
            gc.lineWidth = 3;
            gc.beginPath(); gc.moveTo(x1, y1 - 5); gc.quadraticCurveTo(cx, cy - 5, x2, y2 - 5); gc.stroke();

            gb.strokeStyle = '#404040';
            gb.lineWidth = 6;
            gb.beginPath(); gb.moveTo(x1, y1); gb.quadraticCurveTo(cx, cy, x2, y2); gb.stroke();
            gb.strokeStyle = '#bbbbbb';
            gb.lineWidth = 3;
            gb.beginPath(); gb.moveTo(x1, y1 - 5); gb.quadraticCurveTo(cx, cy - 5, x2, y2 - 5); gb.stroke();
        }

        // Subtle side athletic piping seam on training pants
        if (kind === 'track_pants') {
            gc.fillStyle = 'rgba(255, 255, 255, 0.16)';
            gc.fillRect(122, 0, 8, 512);
            gc.fillRect(382, 0, 8, 512);
        }

        const pbr = {
            map: createCanvasTex(cc, true),
            bumpMap: createCanvasTex(cb, false),
            roughnessMap: createCanvasTex(cr, false)
        };
        pbrCache[key] = pbr;
        return pbr;
    }

    // --- 512x512 Pebbled Leather PBR Triad (Boxing Gloves / Lace Boots / Belts) ---
    function getLeatherPBR(kind) {
        const key = `leather_${kind}`;
        if (pbrCache[key]) return pbrCache[key];

        const [cc, gc] = makeCanvas(512, 512);
        const [cb, gb] = makeCanvas(512, 512);
        const [cr, gr] = makeCanvas(512, 512);

        const baseCol = kind === 'red_glove' ? '#b91c1c'
            : (kind === 'brown_boot' ? '#452414' : (kind === 'neutral_glove' ? '#e5e7eb' : '#181a22'));
        const hiCol = kind === 'red_glove' ? '#ef4444'
            : (kind === 'brown_boot' ? '#703d22' : (kind === 'neutral_glove' ? '#ffffff' : '#2e3340'));

        gc.fillStyle = baseCol;
        gc.fillRect(0, 0, 512, 512);
        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, 512, 512);
        gr.fillStyle = kind === 'red_glove' ? '#6e6e6e' : '#8a8a8a'; // satin leather ~0.43-0.54
        gr.fillRect(0, 0, 512, 512);

        // Knuckle/toe box burnish highlight
        const sheen = gc.createRadialGradient(256, 220, 15, 256, 220, 175);
        sheen.addColorStop(0, hiCol);
        sheen.addColorStop(1, 'rgba(0,0,0,0)');
        gc.fillStyle = sheen;
        gc.fillRect(0, 0, 512, 512);

        // Glossy polish crest on roughness map
        const rSheen = gr.createRadialGradient(256, 220, 15, 256, 220, 160);
        rSheen.addColorStop(0, 'rgba(65,65,65,0.8)');
        rSheen.addColorStop(1, 'rgba(138,138,138,0)');
        gr.fillStyle = rSheen;
        gr.fillRect(0, 0, 512, 512);

        // Organic pebble leather grain (シボ感)
        for (let i = 0; i < 1200; i++) {
            const lx = (i * 137) % 512;
            const ly = (i * 251) % 512;
            const r = 2.0 + (i % 3);
            gc.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
            gc.beginPath(); gc.arc(lx, ly, r, 0, Math.PI * 2); gc.fill();
            gb.fillStyle = (i % 2 === 0) ? '#9c9c9c' : '#646464';
            gb.beginPath(); gb.arc(lx, ly, r, 0, Math.PI * 2); gb.fill();
        }

        // Leather panel stitching & laces/brand patch
        gc.strokeStyle = kind === 'brown_boot' ? '#c28b59' : 'rgba(248, 250, 252, 0.45)';
        gc.lineWidth = 2.4;
        gc.setLineDash([7, 5]);
        gc.strokeRect(110, 95, 292, 320);
        gc.setLineDash([]);

        if (kind === 'red_glove') {
            // Subtle white brand patch near cuff back-hand
            gc.fillStyle = '#f8fafc';
            gc.fillRect(216, 72, 80, 32);
            gc.fillStyle = '#0f172a';
            gc.fillRect(224, 80, 64, 16);
        } else if (kind === 'brown_boot') {
            // Crossed boot laces down front tongue (u=0.5 -> x=256, upper shaft)
            gc.strokeStyle = '#d6b48a';
            gc.lineWidth = 3.2;
            for (let l = 0; l < 5; l++) {
                const ly = 135 + l * 36;
                gc.beginPath();
                gc.moveTo(234, ly); gc.lineTo(278, ly + 22);
                gc.moveTo(278, ly); gc.lineTo(234, ly + 22);
                gc.stroke();
            }
        }

        const pbr = {
            map: createCanvasTex(cc, true),
            bumpMap: createCanvasTex(cb, false),
            roughnessMap: createCanvasTex(cr, false)
        };
        pbrCache[key] = pbr;
        return pbr;
    }

    // ---------------------------------------------------------------------
    // 2. Parametric Loft / Open-Shell / Hair-Strand Sculpting Engine
    //    (Zero SphereGeometry, zero CapsuleGeometry, zero doll seams)
    // ---------------------------------------------------------------------
    function createLoftGeometry(slices, radialSegs, deformFn) {
        const rows = slices.length;
        const cols = radialSegs + 1;
        const vertCount = rows * cols;
        const positions = new Float32Array(vertCount * 3);
        const uvs = new Float32Array(vertCount * 2);
        const indices = [];

        for (let i = 0; i < rows; i++) {
            const s = slices[i];
            const v = i / Math.max(1, rows - 1);
            const yBase = s.y;
            for (let j = 0; j <= radialSegs; j++) {
                const u = j / radialSegs;
                const theta = (u - 0.5) * Math.PI * 2; // u=0.5 -> theta=0 (+Z front)
                let rx = s.rx;
                let rz = s.rz;
                let cx = s.cx || 0;
                let cz = s.cz || 0;
                let y = yBase;
                let radialScale = 1.0;

                if (deformFn) {
                    const res = deformFn(s, i, v, theta, u);
                    if (res) {
                        if (res.rx !== undefined) rx = res.rx;
                        if (res.rz !== undefined) rz = res.rz;
                        if (res.cx !== undefined) cx = res.cx;
                        if (res.cz !== undefined) cz = res.cz;
                        if (res.y !== undefined) y = res.y;
                        if (res.rScale !== undefined) radialScale = res.rScale;
                    }
                }

                const px = cx + Math.sin(theta) * rx * radialScale;
                const pz = cz + Math.cos(theta) * rz * radialScale;
                const idx = i * cols + j;
                positions[idx * 3] = px;
                positions[idx * 3 + 1] = y;
                positions[idx * 3 + 2] = pz;
                uvs[idx * 2] = u;
                uvs[idx * 2 + 1] = v;
            }
        }

        for (let i = 0; i < rows - 1; i++) {
            for (let j = 0; j < radialSegs; j++) {
                const a = i * cols + j;
                const b = a + 1;
                const c = (i + 1) * cols + j;
                const d = c + 1;
                // Bottom-to-top, left-to-right(+X) counter-clockwise winding -> outward normals
                indices.push(a, b, d);
                indices.push(a, d, c);
            }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();

        // Smooth seam normals across j=0 and j=radialSegs so -Z spine seam is invisible
        const normAttr = geo.attributes && geo.attributes.normal;
        if (normAttr && normAttr.array) {
            const na = normAttr.array;
            for (let i = 0; i < rows; i++) {
                const i0 = (i * cols) * 3;
                const i1 = (i * cols + radialSegs) * 3;
                const nx = na[i0] + na[i1];
                const ny = na[i0 + 1] + na[i1 + 1];
                const nz = na[i0 + 2] + na[i1 + 2];
                const len = Math.hypot(nx, ny, nz) || 1;
                na[i0] = na[i1] = nx / len;
                na[i0 + 1] = na[i1 + 1] = ny / len;
                na[i0 + 2] = na[i1 + 2] = nz / len;
            }
            normAttr.needsUpdate = true;
        }
        return geo;
    }

    // Thick-walled 3D open-front jacket/haori shell (outer + inner lining + placket caps)
    function createOpenShellGeometry(slices, arcSegs, wallThick = 0.015) {
        const rows = slices.length;
        const cols = arcSegs + 1;
        const layerSize = rows * cols;
        const positions = [];
        const uvs = [];
        const indices = [];

        // Layer 0: Outer surface; Layer 1: Inner lining
        for (let layer = 0; layer < 2; layer++) {
            const off = layer === 0 ? 0 : -wallThick;
            for (let i = 0; i < rows; i++) {
                const s = slices[i];
                const v = i / Math.max(1, rows - 1);
                const openA = s.open || 0.42;
                const rx = Math.max(0.02, s.rx + off);
                const rz = Math.max(0.02, s.rz + off);
                for (let j = 0; j <= arcSegs; j++) {
                    const u = j / arcSegs;
                    const theta = openA + u * (Math.PI * 2 - openA * 2);
                    const px = Math.sin(theta) * rx;
                    const pz = (s.cz || 0) + Math.cos(theta) * rz;
                    positions.push(px, s.y, pz);
                    uvs.push(u, v);
                }
            }
        }

        // Outer wall faces outward; inner wall faces inward
        for (let i = 0; i < rows - 1; i++) {
            for (let j = 0; j < arcSegs; j++) {
                const a = i * cols + j;
                const b = a + 1;
                const c = (i + 1) * cols + j;
                const d = c + 1;
                indices.push(a, b, d, a, d, c);

                const ia = layerSize + a;
                const ib = layerSize + b;
                const ic = layerSize + c;
                const id = layerSize + d;
                indices.push(ia, id, ib, ia, ic, id);
            }
        }

        // Front vertical placket caps (j=0 and j=arcSegs)
        for (let i = 0; i < rows - 1; i++) {
            // Left placket edge (j=0)
            const o0 = i * cols;
            const o1 = (i + 1) * cols;
            const n0 = layerSize + o0;
            const n1 = layerSize + o1;
            indices.push(o0, o1, n1, o0, n1, n0);

            // Right placket edge (j=arcSegs)
            const ro0 = i * cols + arcSegs;
            const ro1 = (i + 1) * cols + arcSegs;
            const rn0 = layerSize + ro0;
            const rn1 = layerSize + ro1;
            indices.push(ro0, rn1, ro1, ro0, rn0, rn1);
        }

        // Bottom hem cap (i=0) & Top collar edge cap (i=rows-1)
        for (let j = 0; j < arcSegs; j++) {
            const b0 = j;
            const b1 = j + 1;
            const bi0 = layerSize + b0;
            const bi1 = layerSize + b1;
            indices.push(b0, bi1, b1, b0, bi0, bi1);

            const tOff = (rows - 1) * cols;
            const t0 = tOff + j;
            const t1 = tOff + j + 1;
            const ti0 = layerSize + t0;
            const ti1 = layerSize + t1;
            indices.push(t0, t1, ti1, t0, ti1, ti0);
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
    }

    // Tapered, arched 3D hair lock mesh along a spline
    function createHairStrandGeometry(opts) {
        const len = opts.len || 0.16;
        const wBase = opts.wBase || 0.036;
        const wTip = opts.wTip || 0.004;
        const thick = opts.thick || 0.020;
        const archY = opts.archY || 0.025;
        const curveZ = opts.curveZ || 0.02;
        const sweepX = opts.sweepX || 0;
        const segs = 7;

        const slices = [];
        for (let i = 0; i <= segs; i++) {
            const t = i / segs; // 0 = root, 1 = tip
            const taper = Math.sin((1 - t * 0.85) * Math.PI * 0.5);
            const y = -t * len + Math.sin(t * Math.PI) * archY;
            const cx = Math.pow(t, 1.35) * sweepX;
            const cz = Math.sin(t * Math.PI * 0.85) * curveZ;
            const rx = Math.max(0.002, (wBase * (1 - t) + wTip * t) * taper);
            const rz = Math.max(0.002, thick * (1 - t * 0.78));
            slices.push({ y, rx, rz, cx, cz });
        }
        // Invert slice order to keep bottom-to-top outward winding cleanly
        slices.reverse();
        return createLoftGeometry(slices, 8, (s, idx, v, theta) => {
            // Subtle central ridge along hair strand for crisp highlights
            const ridge = 1.0 + 0.14 * Math.pow(Math.abs(Math.cos(theta)), 3);
            return { rScale: ridge };
        });
    }

    // Compact Hardboiled Craniofacial Surface Lock (y = 0..0.208, front = +Z at theta = 0)
    // Includes integrated low triangular nasal ridge (no separate block nose mesh)
    const HEAD_H = 0.208;
    function evalHeadPoint(h, theta) {
        const y = h * HEAD_H;
        if (h <= 0.005 || h >= 0.995) {
            return { x: 0, y, z: 0, nx: Math.sin(theta), nz: Math.cos(theta), rx: 0.003, rz: 0.003, cz: 0 };
        }
        const dome = Math.sin(Math.pow(h, 0.68) * Math.PI);
        const jawTaper = smoothstep(0.0, 0.34, h) * (1 - 0.10 * smoothstep(0.66, 1.0, h));
        const rxBase = 0.032 + 0.050 * jawTaper * Math.pow(dome, 0.42);
        const rzBase = 0.038 + 0.059 * Math.pow(dome, 0.45);
        const cz = 0.007 * smoothstep(0.05, 0.34, h) * (1 - smoothstep(0.56, 0.90, h))
            - 0.006 * smoothstep(0.54, 1.0, h);

        const absT = Math.abs(theta);
        const chinFront = gaussian(h, 0.11, 0.065) * gaussian(theta, 0, 0.32);
        const jawAngle = gaussian(h, 0.24, 0.09) * gaussian(absT, 0.92, 0.26);
        const cheekPlane = gaussian(h, 0.32, 0.11) * gaussian(absT, 0.62, 0.24);
        const eyePlane = gaussian(h, 0.565, 0.046) * gaussian(absT, 0.31, 0.18);
        const browShelf = gaussian(h, 0.635, 0.046) * gaussian(theta, 0, 0.50);
        const templePlane = gaussian(h, 0.64, 0.13) * gaussian(absT, 1.35, 0.26);
        const occiput = gaussian(h, 0.56, 0.20) * smoothstep(1.85, 3.14, absT);

        const rMod = clamp(
            1.0 + 0.052 * chinFront + 0.036 * jawAngle - 0.016 * cheekPlane
            - 0.020 * eyePlane + 0.034 * browShelf - 0.022 * templePlane + 0.045 * occiput,
            0.92, 1.12
        );
        const rx = rxBase * rMod;
        const rz = rzBase * rMod;

        // Integrated low triangular nasal ridge sloping seamlessly down from brow bridge to nose tip
        const triRidge = Math.pow(Math.max(0, 1.0 - absT / 0.135), 1.15);
        const noseProfile = smoothstep(0.35, 0.41, h) * (1.0 - smoothstep(0.57, 0.63, h))
            * (0.72 + 0.28 * gaussian(h, 0.425, 0.045));
        const dzNose = 0.0102 * triRidge * noseProfile;

        const nx = Math.sin(theta);
        const nz = Math.cos(theta);
        return { x: nx * rx, y, z: cz + nz * rz + dzNose, nx, nz, rx, rz, cz };
    }

    function buildSculptedHeadGeometry() {
        const heightSegs = 36;
        const radialSegs = 56;
        const rows = heightSegs + 1;
        const cols = radialSegs + 1;
        const positions = new Float32Array(rows * cols * 3);
        const uvs = new Float32Array(rows * cols * 2);
        const indices = [];

        for (let i = 0; i < rows; i++) {
            const v = i / heightSegs;
            for (let j = 0; j <= radialSegs; j++) {
                const u = j / radialSegs;
                const theta = (u - 0.5) * Math.PI * 2;
                const pt = evalHeadPoint(v, theta);
                const idx = i * cols + j;
                positions[idx * 3] = pt.x;
                positions[idx * 3 + 1] = pt.y;
                positions[idx * 3 + 2] = pt.z;
                uvs[idx * 2] = u;
                uvs[idx * 2 + 1] = v;
            }
        }
        for (let i = 0; i < heightSegs; i++) {
            for (let j = 0; j < radialSegs; j++) {
                const a = i * cols + j;
                const b = a + 1;
                const c = (i + 1) * cols + j;
                const d = c + 1;
                indices.push(a, b, d, a, d, c);
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const normAttr = geo.attributes && geo.attributes.normal;
        if (normAttr && normAttr.array) {
            const na = normAttr.array;
            for (let i = 0; i < rows; i++) {
                const i0 = (i * cols) * 3;
                const i1 = (i * cols + radialSegs) * 3;
                const nx = na[i0] + na[i1], ny = na[i0 + 1] + na[i1 + 1], nz = na[i0 + 2] + na[i1 + 2];
                const len = Math.hypot(nx, ny, nz) || 1;
                na[i0] = na[i1] = nx / len;
                na[i0 + 1] = na[i1 + 1] = ny / len;
                na[i0 + 2] = na[i1 + 2] = nz / len;
            }
            normAttr.needsUpdate = true;
        }
        return geo;
    }

    // Curved Front-Only UV Patch sharing exact evalHeadPoint nasal ridge & contours (+Z centered)
    function buildFrontArcBandGeometry(hMin, hMax, thetaHalf, radialOut) {
        const rows = 32;
        const cols = 40;
        const positions = new Float32Array((rows + 1) * (cols + 1) * 3);
        const uvs = new Float32Array((rows + 1) * (cols + 1) * 2);
        const indices = [];
        for (let i = 0; i <= rows; i++) {
            const v = i / rows;
            const h = hMin + v * (hMax - hMin);
            for (let j = 0; j <= cols; j++) {
                const u = j / cols;
                const theta = (u - 0.5) * 2 * thetaHalf;
                const pt = evalHeadPoint(h, theta);
                const idx = i * (cols + 1) + j;
                positions[idx * 3] = pt.x + pt.nx * radialOut;
                positions[idx * 3 + 1] = pt.y;
                positions[idx * 3 + 2] = pt.z + pt.nz * radialOut;
                uvs[idx * 2] = u;
                uvs[idx * 2 + 1] = v;
            }
        }
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                const a = i * (cols + 1) + j;
                const b = a + 1;
                const c = (i + 1) * (cols + 1) + j;
                const d = c + 1;
                indices.push(a, b, d, a, d, c);
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
    }

    // Compact Sleek Ear Helix
    function buildEarGeometry() {
        const slices = [
            { y: -0.020, rx: 0.006, rz: 0.008 },
            { y: -0.010, rx: 0.010, rz: 0.013 },
            { y: 0.004, rx: 0.011, rz: 0.015 },
            { y: 0.017, rx: 0.010, rz: 0.015 },
            { y: 0.025, rx: 0.007, rz: 0.010 },
            { y: 0.028, rx: 0.002, rz: 0.002 }
        ];
        return createLoftGeometry(slices, 10);
    }

    // Surface-Conforming Cranial Hair Cap / Skin-Tight Buzzcut Shell (sampled directly from evalHeadPoint)
    function buildCranialHairCapGeometry(offset = 0.0016, frontCutH = 0.76, wallThick = 0.0022) {
        const rows = 16;
        const arcSegs = 24;
        const cols = arcSegs + 1;
        const layerSize = (rows + 1) * cols;
        const positions = [];
        const uvs = [];
        const indices = [];

        for (let layer = 0; layer < 2; layer++) {
            const extraOut = layer === 0 ? offset : (offset - wallThick);
            for (let i = 0; i <= rows; i++) {
                const v = i / rows;
                const h = 0.40 + v * 0.596;
                const openA = i === rows ? 0.02 : (h < frontCutH ? 1.38 : 0.62 * (1 - smoothstep(frontCutH, 0.96, h)));
                for (let j = 0; j <= arcSegs; j++) {
                    const u = j / arcSegs;
                    const theta = openA + u * (Math.PI * 2 - openA * 2);
                    const pt = evalHeadPoint(h, theta);
                    const radBoost = extraOut * (h > 0.94 ? 0.45 : 1.0);
                    const yBoost = h > 0.85 ? extraOut * 0.65 * smoothstep(0.85, 0.996, h) : 0;
                    positions.push(pt.x + pt.nx * radBoost, pt.y + yBoost, pt.z + pt.nz * radBoost);
                    uvs.push(u, v);
                }
            }
        }
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < arcSegs; j++) {
                const a = i * cols + j, b = a + 1, c = (i + 1) * cols + j, d = c + 1;
                indices.push(a, b, d, a, d, c);
                const ia = layerSize + a, ib = layerSize + b, ic = layerSize + c, id = layerSize + d;
                indices.push(ia, id, ib, ia, ic, id);
            }
        }
        for (let i = 0; i < rows; i++) {
            const o0 = i * cols, o1 = (i + 1) * cols, n0 = layerSize + o0, n1 = layerSize + o1;
            indices.push(o0, o1, n1, o0, n1, n0);
            const ro0 = i * cols + arcSegs, ro1 = (i + 1) * cols + arcSegs, rn0 = layerSize + ro0, rn1 = layerSize + ro1;
            indices.push(ro0, rn1, ro1, ro0, rn0, rn1);
        }
        for (let j = 0; j < arcSegs; j++) {
            const b0 = j, b1 = j + 1, bi0 = layerSize + b0, bi1 = layerSize + b1;
            indices.push(b0, bi1, b1, b0, bi0, bi1);
            const tOff = rows * cols, t0 = tOff + j, t1 = tOff + j + 1, ti0 = layerSize + t0, ti1 = layerSize + t1;
            indices.push(t0, t1, ti1, t0, ti1, ti0);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
    }

    // Skull-Hugging Tapered 3D Hair Lock built directly along evalHeadPoint(h, theta) (Zero Floating Helmet!)
    function buildSurfaceHairLockGeometry(h0, t0, h1, t1, widthRad, crestOut = 0.008) {
        const lenSegs = 10;
        const profSegs = 8; // closed 8-vertex cross-section loop per slice
        const slices = [];
        for (let i = 0; i <= lenSegs; i++) {
            // Build from bottom tip (i=0 -> t=1) up to crown root (i=lenSegs -> t=0) for clean +Y upward slices
            const t = 1 - i / lenSegs;
            const h = h0 + (h1 - h0) * t;
            const thetaCenter = t0 + (t1 - t0) * t;
            const wFactor = Math.max(0.12, (0.72 + 0.28 * Math.sin(t * Math.PI)) * (1 - 0.86 * Math.pow(t, 1.8)));
            const thickCurve = Math.max(0.0012, crestOut * (0.28 + 0.72 * Math.sin(clamp(t, 0.05, 0.96) * Math.PI)) * (1 - 0.72 * t * t));
            slices.push({ h, thetaCenter, wHalf: widthRad * wFactor, thickCurve, v: i / lenSegs });
        }
        const rows = slices.length;
        const cols = profSegs + 1;
        const positions = new Float32Array(rows * cols * 3);
        const uvs = new Float32Array(rows * cols * 2);
        const indices = [];

        for (let i = 0; i < rows; i++) {
            const s = slices[i];
            for (let j = 0; j <= profSegs; j++) {
                const u = j / profSegs;
                const ang = (u - 0.5) * Math.PI * 2; // 0 -> outer ridge (+N), ±PI -> skull underside
                const theta = s.thetaCenter + Math.sin(ang) * s.wHalf;
                const pt = evalHeadPoint(s.h, theta);
                const ridgeOut = Math.cos(ang) >= 0
                    ? (0.0018 + s.thickCurve * Math.pow(Math.cos(ang), 0.75))
                    : 0.0004;
                const idx = i * cols + j;
                positions[idx * 3] = pt.x + pt.nx * ridgeOut;
                positions[idx * 3 + 1] = pt.y + (s.h > 0.82 ? ridgeOut * 0.35 : 0);
                positions[idx * 3 + 2] = pt.z + pt.nz * ridgeOut;
                uvs[idx * 2] = u;
                uvs[idx * 2 + 1] = s.v;
            }
        }
        for (let i = 0; i < rows - 1; i++) {
            for (let j = 0; j < profSegs; j++) {
                const a = i * cols + j, b = a + 1, c = (i + 1) * cols + j, d = c + 1;
                indices.push(a, b, d, a, d, c);
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
    }

    function buildSharedGeometries() {
        // Compact Hardboiled Head, Front UV Faceplate, Compact Ears, Hair Caps & Muscular Neck
        sharedGeo.head = buildSculptedHeadGeometry();
        sharedGeo.facePlate = buildFrontArcBandGeometry(0.05, 0.82, 0.85, 0.0007);
        sharedGeo.ear = buildEarGeometry();
        sharedGeo.buzzcutShell = buildCranialHairCapGeometry(0.0016, 0.765, 0.0020);
        sharedGeo.hairCap = buildCranialHairCapGeometry(0.0032, 0.785, 0.0034);
        sharedGeo.ryujiForeLockL1 = buildSurfaceHairLockGeometry(0.86, 0.06, 0.48, 0.90, 0.20, 0.0085);
        sharedGeo.ryujiForeLockR1 = buildSurfaceHairLockGeometry(0.86, -0.06, 0.48, -0.90, 0.20, 0.0085);
        sharedGeo.ryujiForeLockL2 = buildSurfaceHairLockGeometry(0.88, 0.22, 0.44, 1.14, 0.22, 0.0095);
        sharedGeo.ryujiForeLockR2 = buildSurfaceHairLockGeometry(0.88, -0.22, 0.44, -1.14, 0.22, 0.0095);

        sharedGeo.neck = createLoftGeometry([
            { y: -0.050, rx: 0.084, rz: 0.070 },
            { y: -0.012, rx: 0.066, rz: 0.058 },
            { y: 0.030, rx: 0.056, rz: 0.052 },
            { y: 0.068, rx: 0.051, rz: 0.049 },
            { y: 0.094, rx: 0.047, rz: 0.046 }
        ], 16, (s, i, v, theta) => {
            const absT = Math.abs(theta);
            const scm = gaussian(absT, 0.46, 0.22) * (1 - v * 0.4);
            const trap = gaussian(absT, 1.65, 0.45) * (1 - smoothstep(0.0, 0.75, v));
            return { rScale: 1.0 + 0.08 * scm + 0.13 * trap };
        });

        // Sculpted Pelvis / Hip Trousers Block
        sharedGeo.pelvis = createLoftGeometry([
            { y: -0.115, rx: 0.010, rz: 0.008 },
            { y: -0.075, rx: 0.145, rz: 0.105 },
            { y: -0.015, rx: 0.158, rz: 0.118 },
            { y: 0.055, rx: 0.152, rz: 0.112 },
            { y: 0.115, rx: 0.140, rz: 0.104 },
            { y: 0.135, rx: 0.020, rz: 0.016 }
        ], 20, (s, i, v, theta) => {
            // Glute fullness in back (-Z) & sculpted hip crest
            const glute = gaussian(v, 0.45, 0.22) * smoothstep(1.8, 3.14, Math.abs(theta));
            return { rScale: 1.0 + 0.09 * glute };
        });

        // Sculpted Muscular Waist / Abs (deeply overlaps pelvis & chest)
        sharedGeo.spine = createLoftGeometry([
            { y: -0.048, rx: 0.020, rz: 0.016 },
            { y: -0.020, rx: 0.138, rz: 0.100 },
            { y: 0.065, rx: 0.140, rz: 0.104 },
            { y: 0.145, rx: 0.148, rz: 0.110 },
            { y: 0.225, rx: 0.156, rz: 0.116 },
            { y: 0.258, rx: 0.020, rz: 0.016 }
        ], 22, (s, i, v, theta) => {
            if (v <= 0.05 || v >= 0.95) return null;
            const absT = Math.abs(theta);
            // 6-pack rectus abdominis blocks + central linea alba + side obliques
            const abCol = gaussian(absT, 0.24, 0.15) * smoothstep(0.15, 0.88, v);
            const abSeg = 0.5 + 0.5 * Math.cos((v - 0.52) * Math.PI * 5.2);
            const alba = gaussian(theta, 0, 0.08) * smoothstep(0.15, 0.85, v);
            const oblique = gaussian(absT, 1.15, 0.30) * gaussian(v, 0.35, 0.25);
            return { rScale: 1.0 + 0.075 * abCol * abSeg - 0.045 * alba + 0.065 * oblique };
        });

        // Broad V-Taper Pectorals & Latissimus Dorsi Chest
        sharedGeo.chest = createLoftGeometry([
            { y: -0.035, rx: 0.020, rz: 0.016 },
            { y: 0.005, rx: 0.150, rz: 0.112 },
            { y: 0.095, rx: 0.184, rz: 0.125 },
            { y: 0.185, rx: 0.218, rz: 0.136 },
            { y: 0.245, rx: 0.226, rz: 0.130 },
            { y: 0.285, rx: 0.165, rz: 0.106 },
            { y: 0.312, rx: 0.088, rz: 0.074 },
            { y: 0.330, rx: 0.015, rz: 0.012 }
        ], 24, (s, i, v, theta) => {
            if (v <= 0.05 || v >= 0.92) return null;
            const absT = Math.abs(theta);
            // Sculpted pectoralis shelves in front (+Z) separated by sternal valley
            const pecShelf = gaussian(v, 0.58, 0.20) * gaussian(absT, 0.45, 0.28);
            const sternalValley = gaussian(v, 0.58, 0.18) * gaussian(theta, 0, 0.11);
            // Back lat spread + spinal furrow (-Z)
            const lats = gaussian(v, 0.62, 0.22) * gaussian(absT, 2.05, 0.42);
            const spineGroove = gaussian(v, 0.55, 0.28) * smoothstep(2.75, 3.14, absT);
            return { rScale: 1.0 + 0.12 * pecShelf - 0.08 * sternalValley + 0.08 * lats - 0.055 * spineGroove };
        });

        // Seamless Arm Segments (UpperArm: deltoid cap -> bicep -> elbow dome at y=-0.255..-0.29)
        sharedGeo.upperArm = createLoftGeometry([
            { y: -0.296, rx: 0.012, rz: 0.012 },
            { y: -0.280, rx: 0.039, rz: 0.041 },
            { y: -0.255, rx: 0.051, rz: 0.053 },
            { y: -0.180, rx: 0.061, rz: 0.068 },
            { y: -0.105, rx: 0.066, rz: 0.075 },
            { y: -0.025, rx: 0.074, rz: 0.078 },
            { y: 0.025, rx: 0.072, rz: 0.072 },
            { y: 0.056, rx: 0.048, rz: 0.048 },
            { y: 0.072, rx: 0.008, rz: 0.008 }
        ], 16, (s, i, v, theta) => {
            if (v <= 0.05 || v >= 0.94) return null;
            // Lateral deltoid swell & front bicep peak
            const delt = gaussian(v, 0.78, 0.15) * gaussian(Math.abs(theta), 1.4, 0.65);
            const bicep = gaussian(v, 0.48, 0.18) * gaussian(theta, 0, 0.55);
            return { rScale: 1.0 + 0.09 * delt + 0.08 * bicep };
        });

        // Forearm (matches elbow socket rx=0.051 at pivot y=0 -> muscular flexors -> oval wrist y=-0.245)
        sharedGeo.forearm = createLoftGeometry([
            { y: -0.264, rx: 0.010, rz: 0.008 },
            { y: -0.240, rx: 0.041, rz: 0.033 },
            { y: -0.175, rx: 0.047, rz: 0.040 },
            { y: -0.085, rx: 0.059, rz: 0.054 },
            { y: -0.025, rx: 0.055, rz: 0.054 },
            { y: 0.004, rx: 0.051, rz: 0.053 },
            { y: 0.032, rx: 0.039, rz: 0.041 },
            { y: 0.048, rx: 0.010, rz: 0.010 }
        ], 16, (s, i, v, theta) => {
            // Olecranon elbow ridge & brachioradialis crest
            const flex = gaussian(v, 0.65, 0.18) * gaussian(theta, 0, 0.6);
            return { rScale: 1.0 + 0.07 * flex };
        });

        // Bare Sculpted Fist (wrist cuff overlap + broad metacarpal knuckles + folded fingers)
        sharedGeo.fist = createLoftGeometry([
            { y: -0.092, rx: 0.008, rz: 0.012 },
            { y: -0.074, rx: 0.044, rz: 0.052 },
            { y: -0.042, rx: 0.050, rz: 0.058 },
            { y: -0.010, rx: 0.044, rz: 0.046 },
            { y: 0.018, rx: 0.039, rz: 0.034 },
            { y: 0.034, rx: 0.010, rz: 0.008 }
        ], 14, (s, i, v, theta) => {
            // Squared knuckle block on front/outer face (+Z)
            const knuckle = gaussian(v, 0.42, 0.22) * gaussian(theta, 0, 0.65);
            return { rScale: 1.0 + 0.14 * knuckle };
        });

        // Heavy Sculpted 14oz Boxing Glove (deep wrist overlap + broad padded crown + thumb ridge)
        sharedGeo.boxingGlove = createLoftGeometry([
            { y: -0.145, rx: 0.012, rz: 0.014 },
            { y: -0.122, rx: 0.070, rz: 0.086 },
            { y: -0.082, rx: 0.086, rz: 0.104 },
            { y: -0.042, rx: 0.084, rz: 0.098 },
            { y: -0.008, rx: 0.068, rz: 0.074 },
            { y: 0.020, rx: 0.056, rz: 0.052 },
            { y: 0.038, rx: 0.012, rz: 0.010 }
        ], 18, (s, i, v, theta) => {
            if (v <= 0.05 || v >= 0.94) return null;
            // Side thumb bulge + flat punch-face pad
            const thumb = gaussian(v, 0.45, 0.24) * gaussian(theta, 1.35, 0.45);
            const padCrown = gaussian(v, 0.38, 0.24) * gaussian(theta, 0, 0.72);
            return { rScale: 1.0 + 0.16 * thumb + 0.08 * padCrown };
        });

        // Raised Wrist Strap Cuff for Boxing Gloves
        sharedGeo.gloveStrap = createLoftGeometry([
            { y: -0.022, rx: 0.059, rz: 0.055 },
            { y: 0.005, rx: 0.061, rz: 0.057 },
            { y: 0.032, rx: 0.058, rz: 0.054 },
            { y: 0.040, rx: 0.040, rz: 0.036 }
        ], 14);

        // Seamless Leg Segments (Thigh: hip dome y=+0.076 -> quad/hamstring swell -> knee dome y=-0.415..-0.45)
        sharedGeo.thigh = createLoftGeometry([
            { y: -0.454, rx: 0.014, rz: 0.014 },
            { y: -0.436, rx: 0.052, rz: 0.055 },
            { y: -0.415, rx: 0.066, rz: 0.070 },
            { y: -0.320, rx: 0.079, rz: 0.086 },
            { y: -0.195, rx: 0.095, rz: 0.105 },
            { y: -0.065, rx: 0.102, rz: 0.112 },
            { y: 0.015, rx: 0.096, rz: 0.102 },
            { y: 0.060, rx: 0.068, rz: 0.072 },
            { y: 0.082, rx: 0.014, rz: 0.014 }
        ], 18, (s, i, v, theta) => {
            if (v <= 0.05 || v >= 0.94) return null;
            // Vastus quad sweep (+Z) & hamstring (-Z)
            const quad = gaussian(v, 0.56, 0.20) * gaussian(theta, 0, 0.72);
            const ham = gaussian(v, 0.58, 0.22) * smoothstep(2.0, 3.14, Math.abs(theta));
            return { rScale: 1.0 + 0.09 * quad + 0.07 * ham };
        });

        // Shin / Trouser Lower Leg (matches knee socket rx=0.066 at pivot y=0 -> gastrocnemius calf -> ankle y=-0.405)
        sharedGeo.shin = createLoftGeometry([
            { y: -0.422, rx: 0.012, rz: 0.012 },
            { y: -0.398, rx: 0.050, rz: 0.054 },
            { y: -0.310, rx: 0.056, rz: 0.062 },
            { y: -0.155, rx: 0.068, rz: 0.078 },
            { y: -0.055, rx: 0.065, rz: 0.072 },
            { y: -0.002, rx: 0.066, rz: 0.070 },
            { y: 0.034, rx: 0.052, rz: 0.055 },
            { y: 0.054, rx: 0.014, rz: 0.014 }
        ], 18, (s, i, v, theta) => {
            if (v <= 0.05 || v >= 0.94) return null;
            const calf = gaussian(v, 0.65, 0.16) * smoothstep(1.9, 3.14, Math.abs(theta));
            const patella = gaussian(v, 0.88, 0.10) * gaussian(theta, 0, 0.50);
            return { rScale: 1.0 + 0.12 * calf + 0.06 * patella };
        });

        // Sculpted Lace-Up Leather Boot (Ryuji & Heavy Fighters; boot bottom at y = -0.054)
        sharedGeo.laceBoot = createLoftGeometry([
            { y: -0.056, rx: 0.012, rz: 0.016, cz: 0.048 },
            { y: -0.048, rx: 0.058, rz: 0.126, cz: 0.052 },
            { y: -0.025, rx: 0.056, rz: 0.124, cz: 0.048 },
            { y: 0.008, rx: 0.052, rz: 0.102, cz: 0.032 },
            { y: 0.038, rx: 0.050, rz: 0.068, cz: 0.008 },
            { y: 0.074, rx: 0.052, rz: 0.062, cz: 0.0 },
            { y: 0.088, rx: 0.012, rz: 0.012, cz: 0.0 }
        ], 16, (s, i, v, theta) => {
            // Flat grounded sole rim & raised lace tongue ridge (+Z)
            const tongue = smoothstep(0.45, 0.92, v) * gaussian(theta, 0, 0.35);
            return { rScale: 1.0 + 0.09 * tongue };
        });

        // Sculpted High-Top Boxing Sneaker (B-PAN & Athletic Fighters; sole bottom at y = -0.054)
        sharedGeo.boxingShoe = createLoftGeometry([
            { y: -0.056, rx: 0.012, rz: 0.016, cz: 0.046 },
            { y: -0.048, rx: 0.054, rz: 0.122, cz: 0.050 },
            { y: -0.026, rx: 0.052, rz: 0.118, cz: 0.046 },
            { y: 0.004, rx: 0.048, rz: 0.096, cz: 0.028 },
            { y: 0.042, rx: 0.049, rz: 0.056, cz: 0.002 },
            { y: 0.070, rx: 0.051, rz: 0.054, cz: 0.0 },
            { y: 0.082, rx: 0.012, rz: 0.012, cz: 0.0 }
        ], 16);

        // Jeans / Track-Pant Ankle Cuff Overlap Band (bridges shin cleanly into boot shaft)
        sharedGeo.pantsCuff = createLoftGeometry([
            { y: -0.398, rx: 0.060, rz: 0.065 },
            { y: -0.375, rx: 0.063, rz: 0.068 },
            { y: -0.340, rx: 0.062, rz: 0.067 },
            { y: -0.328, rx: 0.042, rz: 0.045 }
        ], 14);

        // Ryuji's Thick-Walled Open Blue Denim Jacket (cleanly clears pectoral muscles with zero z-fighting)
        sharedGeo.ryujiJacket = createOpenShellGeometry([
            { y: -0.165, rx: 0.168, rz: 0.128, open: 0.62 },
            { y: -0.075, rx: 0.168, rz: 0.132, open: 0.58 },
            { y: 0.025, rx: 0.194, rz: 0.146, open: 0.56 },
            { y: 0.125, rx: 0.238, rz: 0.164, open: 0.54 },
            { y: 0.215, rx: 0.266, rz: 0.168, open: 0.54 },
            { y: 0.275, rx: 0.212, rz: 0.138, open: 0.56 },
            { y: 0.302, rx: 0.114, rz: 0.098, open: 0.60 }
        ], 22, 0.010);

        // Folded Denim Jacket Collar
        sharedGeo.denimCollar = createOpenShellGeometry([
            { y: 0.248, rx: 0.128, rz: 0.116, open: 0.58 },
            { y: 0.285, rx: 0.124, rz: 0.114, open: 0.60 },
            { y: 0.320, rx: 0.104, rz: 0.098, open: 0.64 }
        ], 18, 0.010);

        // Rolled Denim Jacket Wrist Cuff
        sharedGeo.jacketCuff = createLoftGeometry([
            { y: -0.242, rx: 0.048, rz: 0.041 },
            { y: -0.220, rx: 0.050, rz: 0.043 },
            { y: -0.195, rx: 0.049, rz: 0.042 },
            { y: -0.185, rx: 0.036, rz: 0.030 }
        ], 14);

        // B-PAN's Fitted Short-Sleeve T-Shirt Sleeve (overlaps deltoid shoulder -> bare muscular bicep)
        sharedGeo.shortSleeve = createLoftGeometry([
            { y: -0.142, rx: 0.073, rz: 0.080 },
            { y: -0.112, rx: 0.075, rz: 0.082 },
            { y: -0.035, rx: 0.082, rz: 0.086 },
            { y: 0.025, rx: 0.080, rz: 0.080 },
            { y: 0.058, rx: 0.056, rz: 0.056 },
            { y: 0.075, rx: 0.014, rz: 0.014 }
        ], 16, (s, i, v, theta) => {
            if (v <= 0.05 || v >= 0.94) return null;
            const delt = gaussian(v, 0.72, 0.18) * gaussian(Math.abs(theta), 1.4, 0.65);
            return { rScale: 1.0 + 0.08 * delt };
        });

        // Crew-Neck T-Shirt Ribbed Collar & T-Shirt Bottom Waistband Hem Overlap
        sharedGeo.crewCollar = createLoftGeometry([
            { y: 0.275, rx: 0.086, rz: 0.080 },
            { y: 0.305, rx: 0.082, rz: 0.076 },
            { y: 0.326, rx: 0.070, rz: 0.066 },
            { y: 0.334, rx: 0.055, rz: 0.052 }
        ], 16);

        sharedGeo.shirtHem = createLoftGeometry([
            { y: -0.030, rx: 0.150, rz: 0.114 },
            { y: 0.005, rx: 0.149, rz: 0.113 },
            { y: 0.035, rx: 0.146, rz: 0.110 },
            { y: 0.048, rx: 0.120, rz: 0.090 }
        ], 18);

        // Waist Belt Overlap
        sharedGeo.belt = createLoftGeometry([
            { y: 0.045, rx: 0.152, rz: 0.114 },
            { y: 0.068, rx: 0.154, rz: 0.116 },
            { y: 0.092, rx: 0.152, rz: 0.114 },
            { y: 0.098, rx: 0.130, rz: 0.095 }
        ], 18);

        // Sleek Nape & Side Hair Lock Variants (flush against skull & neck, zero helmet flare)
        sharedGeo.hairSideLock = createHairStrandGeometry({ len: 0.105, wBase: 0.022, wTip: 0.004, thick: 0.011, archY: 0.008, curveZ: 0.006, sweepX: 0.008 });
        sharedGeo.hairBackLock = createHairStrandGeometry({ len: 0.138, wBase: 0.030, wTip: 0.005, thick: 0.012, archY: 0.004, curveZ: -0.014, sweepX: 0.006 });
        sharedGeo.hairTopSpike = createHairStrandGeometry({ len: 0.092, wBase: 0.022, wTip: 0.004, thick: 0.011, archY: 0.012, curveZ: 0.008, sweepX: 0.006 });

        // Front-arc visor band facing +Z cleanly via buildFrontArcBandGeometry
        sharedGeo.visorFrame = buildFrontArcBandGeometry(0.495, 0.630, 0.65, 0.0055);
        sharedGeo.visorGlow = buildFrontArcBandGeometry(0.530, 0.595, 0.54, 0.0072);

        sharedGeo.horn = new THREE.ConeGeometry(0.036, 0.24, 7);
        sharedGeo.katanaBlade = new THREE.BoxGeometry(0.018, 0.045, 0.86);
        sharedGeo.katanaHilt = new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8);
        sharedGeo.katanaTsuba = new THREE.CylinderGeometry(0.048, 0.048, 0.014, 10);
        sharedGeo.staff = new THREE.CylinderGeometry(0.022, 0.022, 1.52, 8);
        sharedGeo.invulnRing = new THREE.TorusGeometry(0.74, 0.032, 8, 28);
        sharedGeo.shadowDisc = new THREE.CircleGeometry(0.62, 24);
        sharedGeo.ring = new THREE.TorusGeometry(0.5, 0.045, 8, 28);
        // Sculpted Octahedral/Lofted Polyhedra for FX Sparks & Dust (Zero SphereGeometry!)
        sharedGeo.spark = createLoftGeometry([
            { y: -0.06, rx: 0.002, rz: 0.002 },
            { y: 0.0, rx: 0.050, rz: 0.050 },
            { y: 0.06, rx: 0.002, rz: 0.002 }
        ], 6);
        sharedGeo.dust = createLoftGeometry([
            { y: -0.10, rx: 0.004, rz: 0.004 },
            { y: -0.03, rx: 0.135, rz: 0.125 },
            { y: 0.04, rx: 0.125, rz: 0.115 },
            { y: 0.11, rx: 0.004, rz: 0.004 }
        ], 8);
    }

    // ---------------------------------------------------------------------
    // 3. Tekken-Style 3D Back-Alley Stage + Gym Stage & Cinema Lighting
    // ---------------------------------------------------------------------
    function buildStage() {
        floorColorTex = makeAsphaltColorTexture();
        floorRoughnessTex = makeAsphaltRoughnessTexture();
        wallBrickTex = makeBrickTexture();
        buildingWindowsTex = makeBuildingWindowsTexture();
        shadowDiscTex = makeShadowDiscTexture();

        scene.background = new THREE.Color(0x060913);
        scene.fog = new THREE.FogExp2(0x070b17, 0.028);

        // Cinema Three-Point + Strong Dual Rim Backlighting
        hemiLight = new THREE.HemisphereLight(0x4a638f, 0x070a14, 0.44);
        scene.add(hemiLight);

        // Warm Overhead Streetlamp Key Light
        keyLight = new THREE.DirectionalLight(0xffe2bd, 1.62);
        keyLight.position.set(2.3, 6.4, 5.0);
        scene.add(keyLight);

        // Subtle Cool Front Fill Light (keeps pecs, faces & denim readable cleanly)
        fillLight = new THREE.DirectionalLight(0x93c5fd, 0.38);
        fillLight.position.set(-1.8, 1.9, 5.2);
        scene.add(fillLight);

        // Strong Amber-Rose Left Rim Light & Cool Cyan Right Rim Light
        rimLeftLight = new THREE.PointLight(0xfb7185, 3.6, 20);
        rimLeftLight.position.set(-4.3, 2.8, -2.2);
        scene.add(rimLeftLight);

        rimRightLight = new THREE.PointLight(0x38bdf8, 3.6, 20);
        rimRightLight.position.set(4.3, 2.8, -2.2);
        scene.add(rimRightLight);

        backWarmLight = new THREE.PointLight(0xfbbf24, 1.85, 16);
        backWarmLight.position.set(0, 4.5, -3.4);
        scene.add(backWarmLight);

        stageAlleyGroup = new THREE.Group();

        // Wet Asphalt Fighting Floor
        const roadMat = new THREE.MeshStandardMaterial({
            color: 0xb8c4d8,
            map: floorColorTex,
            roughness: 0.56,
            roughnessMap: floorRoughnessTex,
            metalness: 0.36
        });
        const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), roadMat);
        road.rotation.x = -Math.PI / 2;
        road.position.set(0, 0, 1.5);
        stageAlleyGroup.add(road);

        // Glowing Neon Puddle Reflections
        const pinkPuddle = new THREE.Mesh(
            new THREE.CircleGeometry(1.55, 20),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        pinkPuddle.rotation.x = -Math.PI / 2;
        pinkPuddle.position.set(-2.6, 0.008, -0.4);
        stageAlleyGroup.add(pinkPuddle);

        const cyanPuddle = new THREE.Mesh(
            new THREE.CircleGeometry(1.55, 20),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        cyanPuddle.rotation.x = -Math.PI / 2;
        cyanPuddle.position.set(2.6, 0.008, -0.4);
        stageAlleyGroup.add(cyanPuddle);

        // Brick Alley Walls & City Skyline
        const brickMat = new THREE.MeshStandardMaterial({
            map: wallBrickTex,
            roughness: 0.88,
            metalness: 0.08
        });
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.2, 22), brickMat);
        leftWall.position.set(-6.3, 3.6, -1.5);
        stageAlleyGroup.add(leftWall);

        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.2, 22), brickMat);
        rightWall.position.set(6.3, 3.6, -1.5);
        stageAlleyGroup.add(rightWall);

        const backLeftWing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.8, 2.8), brickMat);
        backLeftWing.position.set(-3.8, 3.4, -7.2);
        stageAlleyGroup.add(backLeftWing);

        const backRightWing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.8, 2.8), brickMat);
        backRightWing.position.set(3.8, 3.4, -7.2);
        stageAlleyGroup.add(backRightWing);

        const skylineMat = new THREE.MeshStandardMaterial({
            map: buildingWindowsTex,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: buildingWindowsTex,
            emissiveIntensity: 0.65,
            roughness: 0.6
        });
        [
            [-1.7, 3.6, -15.5, 2.2, 7.6],
            [0.2, 4.6, -17.8, 2.8, 9.6],
            [2.0, 3.3, -14.8, 2.1, 7.0]
        ].forEach(([bx, by, bz, bw, bh]) => {
            const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 2.0), skylineMat);
            bldg.position.set(bx, by, bz);
            stageAlleyGroup.add(bldg);
        });

        // Metallic Ducts & AC Units
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.34 });
        const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.42 });
        const ductL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 10.5), metalMat);
        ductL.position.set(-4.52, 3.6, -3.5);
        stageAlleyGroup.add(ductL);
        const ductR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 10.5), metalMat);
        ductR.position.set(4.52, 3.6, -3.5);
        stageAlleyGroup.add(ductR);

        [-2.8, -0.4].forEach((az) => {
            const acL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.92), metalMat);
            acL.position.set(-4.45, 1.35, az);
            stageAlleyGroup.add(acL);
            const fanL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), darkMetalMat);
            fanL.rotation.z = Math.PI / 2;
            fanL.position.set(-4.15, 1.35, az);
            stageAlleyGroup.add(fanL);

            const acR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.92), metalMat);
            acR.position.set(4.45, 1.35, az);
            stageAlleyGroup.add(acR);
            const fanR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), darkMetalMat);
            fanR.rotation.z = Math.PI / 2;
            fanR.position.set(4.15, 1.35, az);
            stageAlleyGroup.add(fanR);
        });

        // Iron Railing
        const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 9.4, 8), darkMetalMat);
        topRail.rotation.z = Math.PI / 2;
        topRail.position.set(0, 1.02, -2.75);
        stageAlleyGroup.add(topRail);
        const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 9.4, 8), darkMetalMat);
        midRail.rotation.z = Math.PI / 2;
        midRail.position.set(0, 0.56, -2.75);
        stageAlleyGroup.add(midRail);
        for (let px = -4.2; px <= 4.21; px += 1.05) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.08, 8), darkMetalMat);
            post.position.set(px, 0.54, -2.75);
            stageAlleyGroup.add(post);
        }

        // Streetlamps (Cylinder globes, no SphereGeometry)
        const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        [-2.2, 2.2].forEach((lx) => {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 4.4, 8), darkMetalMat);
            pole.position.set(lx, 2.2, -5.6);
            stageAlleyGroup.add(pole);
            const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.24, 8), lampGlowMat);
            bulb.position.set(lx, 4.42, -5.4);
            stageAlleyGroup.add(bulb);
        });

        // Flickering 3D Neon Signs: 酒 BAR & 闘 24H
        const barTex = makeNeonSignTexture('酒 BAR', '#1f0814', '#f43f5e', '#fb7185');
        neonLeftMat = new THREE.MeshStandardMaterial({
            map: barTex, emissive: new THREE.Color(0xf43f5e), emissiveMap: barTex, emissiveIntensity: 1.4, roughness: 0.3
        });
        const signL = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.88, 0.14), neonLeftMat);
        signL.position.set(-4.58, 2.18, -2.35);
        signL.rotation.y = Math.PI / 2 - 0.30;
        stageAlleyGroup.add(signL);

        const openTex = makeNeonSignTexture('闘 24H', '#071921', '#22d3ee', '#67e8f9');
        neonRightMat = new THREE.MeshStandardMaterial({
            map: openTex, emissive: new THREE.Color(0x22d3ee), emissiveMap: openTex, emissiveIntensity: 1.4, roughness: 0.3
        });
        const signR = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.88, 0.14), neonRightMat);
        signR.position.set(4.58, 2.18, -2.35);
        signR.rotation.y = -Math.PI / 2 + 0.30;
        stageAlleyGroup.add(signR);

        // Overhead wires
        [-3.1, -4.3].forEach((wz, idx) => {
            const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 10, 5), darkMetalMat);
            wire.rotation.z = Math.PI / 2 + (idx === 0 ? 0.04 : -0.05);
            wire.position.set(0, 4.85 + idx * 0.35, wz);
            stageAlleyGroup.add(wire);
        });

        scene.add(stageAlleyGroup);

        // Alternate Gym Ring Stage
        stageGymGroup = new THREE.Group();
        const gymFloor = new THREE.Mesh(
            new THREE.PlaneGeometry(24, 18),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.15 })
        );
        gymFloor.rotation.x = -Math.PI / 2;
        gymFloor.position.set(0, 0, -2);
        stageGymGroup.add(gymFloor);
        const ropeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.2 });
        [0.55, 0.95, 1.35].forEach(ry => {
            const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 10, 8), ropeMat);
            rope.rotation.z = Math.PI / 2;
            rope.position.set(0, ry, -2.6);
            stageGymGroup.add(rope);
        });
        stageGymGroup.visible = false;
        scene.add(stageGymGroup);

        // Floating Atmospheric Dust Motes (1 draw call)
        const moteCount = 48;
        dustPositions = new Float32Array(moteCount * 3);
        for (let i = 0; i < moteCount; i++) {
            dustPositions[i * 3] = ((i * 197) % 100) / 10 - 5.0;
            dustPositions[i * 3 + 1] = 0.25 + ((i * 131) % 34) / 10;
            dustPositions[i * 3 + 2] = -3.8 + ((i * 89) % 45) / 10;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
        const dustMat = new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.036, transparent: true, opacity: 0.30 });
        dustPoints = new THREE.Points(dustGeo, dustMat);
        scene.add(dustPoints);
    }

    // ---------------------------------------------------------------------
    // 4. Character 3D Visual Profiles (Hero Showcase Builds + 29 Fallbacks)
    // ---------------------------------------------------------------------
    const PRIORITY_PROFILES = {
        ryuji: {
            id: 'ryuji',
            scale: 1.0,
            skinHex: '#c6885e',
            chestHex: 0xc6885e,
            chestType: 'bare_muscle',
            jacketHex: 0x1e467a,
            jacketType: 'denim',
            pantsHex: 0x142847,
            pantsType: 'denim_jeans',
            shoeHex: 0x452414,
            shoeType: 'lace_boot',
            handHex: 0xc6885e,
            handType: 'fist',
            hairHex: '#10131a',
            browHex: '#090a0f',
            eyeHex: '#1c120c',
            hairStyle: 'ryuji',
            hasStubble: false,
            weapon: 'none',
            maskStyle: 'human'
        },
        takeshi: {
            id: 'takeshi',
            scale: 1.03,
            skinHex: '#b87b52',
            chestHex: 0x16181e,
            chestType: 'tshirt',
            sleeveStyle: 'short_tee',
            jacketHex: null,
            pantsHex: 0x1f232b,
            pantsType: 'track_pants',
            shoeHex: 0x111318,
            shoeType: 'boxing_shoe',
            handHex: 0xdc2626,
            handType: 'glove',
            hairHex: '#111318',
            browHex: '#090a0d',
            eyeHex: '#18100c',
            hairStyle: 'buzzcut',
            hasStubble: true,
            weapon: 'none',
            maskStyle: 'human'
        },
        musashi: {
            id: 'musashi',
            scale: 1.0,
            skinHex: '#e2c5ab',
            chestHex: 0x0f172a,
            chestType: 'cloth',
            jacketHex: 0x1e293b,
            jacketType: 'cloth',
            trimHex: 0xf43f5e,
            obiHex: 0xeab308,
            pantsHex: 0x090d18,
            pantsType: 'cloth',
            shoeHex: 0x451a03,
            shoeType: 'lace_boot',
            handHex: 0x0f172a,
            handType: 'fist',
            hairHex: '#0f172a',
            browHex: '#0f172a',
            eyeHex: '#22d3ee',
            hairStyle: 'samurai',
            hasStubble: false,
            weapon: 'dual_katana',
            maskStyle: 'visor'
        },
        sayuri: {
            id: 'sayuri',
            scale: 0.94,
            skinHex: '#f4d1b8',
            chestHex: 0xf8fafc,
            chestType: 'cloth',
            jacketHex: null,
            trimHex: 0xf43f5e,
            pantsHex: 0xf472b6,
            pantsType: 'cloth',
            shoeHex: 0xf1f5f9,
            shoeType: 'boxing_shoe',
            handHex: 0xf4d1b8,
            handType: 'fist',
            hairHex: '#271a14',
            browHex: '#271a14',
            eyeHex: '#0f172a',
            hairStyle: 'nurse',
            hasStubble: false,
            weapon: 'iv_stand',
            maskStyle: 'human'
        }
    };

    function getChar3DProfile(id) {
        if (PRIORITY_PROFILES[id]) return PRIORITY_PROFILES[id];
        const arch = (typeof getCharacterArchetype === 'function') ? getCharacterArchetype(id) : 'striker';
        const theme = (typeof CHAR_MOTION_THEME !== 'undefined' && CHAR_MOTION_THEME[id])
            ? CHAR_MOTION_THEME[id]
            : { color: '#38bdf8', subColor: '#e2e8f0' };

        const hexNum = (h, fallback) => {
            if (!h || typeof h !== 'string') return fallback;
            return parseInt(h.replace('#', ''), 16) || fallback;
        };
        const giantIds = ['maou', 'dragon', 'venus', 'abyss', 'helios'];
        const isGiant = giantIds.includes(id);
        let scale = isGiant ? 1.32 : (id === 'baby' ? 0.80 : (arch === 'boss' ? 1.12 : 1.0));

        let skinHex = '#d4956a';
        let hairHex = '#18181b';
        let eyeHex = theme.color || '#18181b';
        let maskStyle = 'human';
        let weapon = 'none';
        let hairStyle = 'short';

        if (id === 'dragon' || id === 'maou') {
            skinHex = id === 'dragon' ? '#991b1b' : '#7f1d1d';
            hairStyle = 'horned';
            eyeHex = '#fde047';
        } else if (id === 'father') {
            skinHex = '#e2e8f0';
            hairStyle = 'short';
            eyeHex = '#ef4444';
        } else if (id === 'drskull') {
            skinHex = '#e2e8f0';
            maskStyle = 'skull';
            eyeHex = '#f43f5e';
        } else if (id === 'pulserobo' || id === 'vending' || id === 'roentgen' || id === 'traffic') {
            skinHex = '#94a3b8';
            maskStyle = 'visor';
            hairStyle = 'helmet';
        } else if (id === 'hanako' || id === 'phantom') {
            skinHex = '#e2e8f0';
            hairStyle = 'long';
            eyeHex = '#f43f5e';
        } else if (id === 'baby' || id === 'bacteria') {
            skinHex = '#84cc16';
            hairHex = '#3f6212';
            eyeHex = '#fde047';
        } else if (id === 'ume') {
            skinHex = '#e7c6aa';
            hairHex = '#cbd5e1';
            scale = 0.91;
        }

        if (arch === 'weapon') {
            weapon = id === 'gallo' ? 'spear' : (id === 'chronos' ? 'golden_blade' : 'pole');
        } else if (id === 'maou' || id === 'father') {
            weapon = 'boss_club';
        }

        return {
            id,
            scale,
            skinHex,
            chestHex: hexNum(theme.color, 0x334155),
            chestType: arch === 'boss' ? 'leather' : 'cloth',
            sleeveStyle: (id === 'gigapump' || id === 'keita' || id === 'dragon') ? 'short_tee' : null,
            jacketHex: (id === 'phantom' || id === 'father' || id === 'incho') ? 0x111827 : null,
            jacketType: 'cloth',
            pantsHex: 0x1e293b,
            pantsType: 'cloth',
            shoeHex: hexNum(theme.subColor, 0x0f172a),
            shoeType: arch === 'boss' ? 'lace_boot' : 'boxing_shoe',
            handHex: id === 'keita' ? 0xdc2626 : hexNum(skinHex, 0xd4956a),
            handType: (id === 'keita') ? 'glove' : 'fist',
            hairHex,
            browHex: '#09090b',
            eyeHex,
            hairStyle,
            hasStubble: false,
            weapon,
            maskStyle
        };
    }

    // ---------------------------------------------------------------------
    // 5. Sculpted Seamless 7.5-Head-Tall Fighter Rig Builder
    // ---------------------------------------------------------------------
    function makePBRMat(color, kind, extra = {}) {
        const cfg = { color };
        if (kind === 'metal') {
            cfg.roughness = 0.22;
            cfg.metalness = 0.88;
        } else if (extra.roughnessMap) {
            // Roughness map carries exact physical roughness values
            cfg.roughness = 1.0;
            cfg.metalness = (kind === 'leather' || kind === 'denim' || kind === 'denim_jeans') ? 0.08 : 0.02;
        } else if (kind === 'leather') {
            cfg.roughness = 0.34;
            cfg.metalness = 0.14;
        } else if (kind === 'skin' || kind === 'bare_muscle') {
            cfg.roughness = 0.68;
            cfg.metalness = 0.03;
        } else {
            cfg.roughness = 0.86;
            cfg.metalness = 0.03;
        }
        return new THREE.MeshStandardMaterial(Object.assign(cfg, extra));
    }

    function createSlashRibbonMesh() {
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(MAX_RIBBON_VERTS * 3);
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.MeshBasicMaterial({
            color: 0xf8fafc,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        mesh.visible = false;
        return mesh;
    }

    function buildFighterRig(charId) {
        if (!sharedGeo.chest) buildSharedGeometries();
        if (!shadowDiscTex) shadowDiscTex = makeShadowDiscTexture();
        const profile = getChar3DProfile(charId);
        const root = new THREE.Group();
        const bodyScaleGroup = new THREE.Group();
        bodyScaleGroup.scale.setScalar(profile.scale);
        root.add(bodyScaleGroup);

        // Ground contact soft shadow disc
        const shadowMat = new THREE.MeshBasicMaterial({
            map: shadowDiscTex, transparent: true, opacity: 0.74, depthWrite: false
        });
        const shadowDisc = new THREE.Mesh(sharedGeo.shadowDisc, shadowMat);
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.y = 0.014;
        bodyScaleGroup.add(shadowDisc);

        const glowMats = [];
        const regMat = (m) => { glowMats.push(m); return m; };

        // Cached 3-map PBR Texture Sets
        const facePBR = getFacePBR(profile);
        const torsoSkinPBR = getMuscleSkinPBR(profile.skinHex, 'torso');
        const absSkinPBR = getMuscleSkinPBR(profile.skinHex, 'abs');
        const limbSkinPBR = getMuscleSkinPBR(profile.skinHex, 'limb');
        const denimJacketPBR = getDenimPBR('jacket');
        const denimJeansPBR = getDenimPBR('jeans');
        const clothTopPBR = getCottonClothPBR('top');
        const clothPantsPBR = getCottonClothPBR('track_pants');
        const darkLeatherPBR = getLeatherPBR('dark_leather');
        const redGlovePBR = getLeatherPBR(profile.id === 'takeshi' ? 'red_glove' : 'neutral_glove');
        const bootPBR = getLeatherPBR(profile.shoeType === 'lace_boot' ? 'brown_boot' : 'dark_leather');

        // Sculpted PBR Materials (map + bumpMap + roughnessMap)
        const headSkinMat = regMat(makePBRMat(0xffffff, 'skin', {
            map: facePBR.map, bumpMap: facePBR.bumpMap, bumpScale: 0.006, roughnessMap: facePBR.roughnessMap
        }));
        const skinNeckMat = regMat(makePBRMat(0xffffff, 'skin', {
            map: limbSkinPBR.map, bumpMap: limbSkinPBR.bumpMap, bumpScale: 0.008, roughnessMap: limbSkinPBR.roughnessMap
        }));
        const skinTorsoMat = regMat(makePBRMat(0xffffff, 'skin', {
            map: torsoSkinPBR.map, bumpMap: torsoSkinPBR.bumpMap, bumpScale: 0.014, roughnessMap: torsoSkinPBR.roughnessMap
        }));
        const skinAbsMat = regMat(makePBRMat(0xffffff, 'skin', {
            map: absSkinPBR.map, bumpMap: absSkinPBR.bumpMap, bumpScale: 0.014, roughnessMap: absSkinPBR.roughnessMap
        }));
        const skinLimbMat = regMat(makePBRMat(0xffffff, 'skin', {
            map: limbSkinPBR.map, bumpMap: limbSkinPBR.bumpMap, bumpScale: 0.012, roughnessMap: limbSkinPBR.roughnessMap
        }));

        const isRyujiBareChest = (profile.chestType === 'bare_muscle');
        const spineMat = isRyujiBareChest ? skinAbsMat : regMat(makePBRMat(profile.chestHex, 'cloth', {
            map: clothTopPBR.map, bumpMap: clothTopPBR.bumpMap, bumpScale: 0.016, roughnessMap: clothTopPBR.roughnessMap
        }));
        const chestMat = isRyujiBareChest ? skinTorsoMat : spineMat;

        const denimJacketMat = (profile.jacketType === 'denim')
            ? regMat(makePBRMat(0xffffff, 'denim', {
                map: denimJacketPBR.map, bumpMap: denimJacketPBR.bumpMap, bumpScale: 0.020, roughnessMap: denimJacketPBR.roughnessMap
            }))
            : (profile.jacketHex ? regMat(makePBRMat(profile.jacketHex, profile.jacketType || 'cloth', {
                map: clothTopPBR.map, bumpMap: clothTopPBR.bumpMap, bumpScale: 0.015, roughnessMap: clothTopPBR.roughnessMap
            })) : null);

        const pantsMat = (profile.pantsType === 'denim_jeans')
            ? regMat(makePBRMat(0xffffff, 'denim_jeans', {
                map: denimJeansPBR.map, bumpMap: denimJeansPBR.bumpMap, bumpScale: 0.018, roughnessMap: denimJeansPBR.roughnessMap
            }))
            : regMat(makePBRMat(profile.pantsHex, 'cloth', {
                map: clothPantsPBR.map, bumpMap: clothPantsPBR.bumpMap, bumpScale: 0.015, roughnessMap: clothPantsPBR.roughnessMap
            }));

        const shoeMat = (profile.shoeType === 'lace_boot')
            ? regMat(makePBRMat(0xffffff, 'leather', {
                map: bootPBR.map, bumpMap: bootPBR.bumpMap, bumpScale: 0.015, roughnessMap: bootPBR.roughnessMap
            }))
            : regMat(makePBRMat(profile.shoeHex, 'leather', {
                map: darkLeatherPBR.map, bumpMap: darkLeatherPBR.bumpMap, bumpScale: 0.012, roughnessMap: darkLeatherPBR.roughnessMap
            }));

        const gloveMat = (profile.handType === 'glove')
            ? regMat(makePBRMat(profile.id === 'takeshi' ? 0xffffff : profile.handHex, 'leather', {
                map: redGlovePBR.map, bumpMap: redGlovePBR.bumpMap, bumpScale: 0.015, roughnessMap: redGlovePBR.roughnessMap
            }))
            : skinLimbMat;

        const beltMat = regMat(makePBRMat(0xffffff, 'leather', {
            map: darkLeatherPBR.map, bumpMap: darkLeatherPBR.bumpMap, bumpScale: 0.014, roughnessMap: darkLeatherPBR.roughnessMap
        }));
        const hairPBR = getHairPBR(profile.hairHex, profile.hairStyle);
        const hairMat = regMat(makePBRMat(0xffffff, 'cloth', {
            map: hairPBR.map, bumpMap: hairPBR.bumpMap, bumpScale: 0.008, roughnessMap: hairPBR.roughnessMap
        }));
        const metalMat = regMat(makePBRMat(0xcbd5e1, 'metal'));
        const brassMat = regMat(makePBRMat(0xd97706, 'metal'));
        const goldMat = regMat(makePBRMat(0xfbbf24, 'metal'));

        const hasFullSleeveJacket = !!denimJacketMat && profile.sleeveStyle !== 'short_tee';
        const armSleeveMat = hasFullSleeveJacket ? denimJacketMat : skinLimbMat;

        // -----------------------------------------------------------------
        // Hierarchical Bone Skeleton (Deep Overlapping Concentric Joints)
        // -----------------------------------------------------------------
        const hips = new THREE.Group();
        hips.position.set(0, 0.94, 0);
        bodyScaleGroup.add(hips);

        const pelvisMesh = new THREE.Mesh(sharedGeo.pelvis, pantsMat);
        hips.add(pelvisMesh);

        // Waist Belt & Brass Buckle overlapping pelvis-waist transition
        const belt = new THREE.Mesh(sharedGeo.belt, beltMat);
        hips.add(belt);
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.022), goldMat);
        buckle.position.set(0, 0.068, 0.114);
        hips.add(buckle);

        // Spine (Sculpted Abs & Obliques or Fitted Black Tee Torso)
        const spine = new THREE.Group();
        spine.position.set(0, 0.075, 0);
        hips.add(spine);
        const spineMesh = new THREE.Mesh(sharedGeo.spine, spineMat);
        spine.add(spineMesh);

        if (!isRyujiBareChest) {
            // Fitted T-shirt bottom hem ring overlapping belt cleanly
            const hem = new THREE.Mesh(sharedGeo.shirtHem, spineMat);
            spine.add(hem);
        }

        // Chest (Broad Lats & Pectorals)
        const chest = new THREE.Group();
        chest.position.set(0, 0.19, 0);
        spine.add(chest);
        const chestMesh = new THREE.Mesh(sharedGeo.chest, chestMat);
        chest.add(chestMesh);

        // Hero Garment 3D Detail Overlays (Zero z-fighting, solid thickness)
        if (profile.id === 'ryuji' && denimJacketMat) {
            // Thick-walled 3D Open Blue Denim Jacket leaving front pecs/abs bare
            const jacketShell = new THREE.Mesh(sharedGeo.ryujiJacket, denimJacketMat);
            chest.add(jacketShell);
            const collar = new THREE.Mesh(sharedGeo.denimCollar, denimJacketMat);
            chest.add(collar);

            // Front placket edges, stitched chest flap pockets & flat brass buttons seated on widened jacket wall
            [-1, 1].forEach((side) => {
                const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.064, 0.014), denimJacketMat);
                pocket.position.set(side * 0.144, 0.138, 0.138);
                pocket.rotation.y = side * 0.48;
                chest.add(pocket);
                const flap = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.018, 0.018), denimJacketMat);
                flap.position.set(side * 0.145, 0.166, 0.140);
                flap.rotation.y = side * 0.48;
                chest.add(flap);
                const pBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.008, 8), brassMat);
                pBtn.rotation.x = Math.PI / 2;
                pBtn.position.set(side * 0.148, 0.161, 0.149);
                chest.add(pBtn);

                [0.21, 0.09, -0.03, -0.13].forEach((by) => {
                    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 8), brassMat);
                    btn.rotation.x = Math.PI / 2;
                    btn.position.set(side * 0.092, by, 0.138);
                    chest.add(btn);
                });
            });
        } else if (profile.id === 'takeshi') {
            // B-PAN Ribbed Crew-Neck T-Shirt Collar Trim
            const crew = new THREE.Mesh(sharedGeo.crewCollar, spineMat);
            chest.add(crew);
        } else if (profile.id === 'musashi') {
            [-1, 1].forEach((side) => {
                const trim = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.34, 0.24), regMat(makePBRMat(0xf43f5e, 'cloth')));
                trim.position.set(side * 0.058, 0.14, 0.035);
                trim.rotation.z = side * 0.22;
                chest.add(trim);
            });
        } else if (denimJacketMat && profile.id !== 'ryuji') {
            const coatShell = new THREE.Mesh(sharedGeo.ryujiJacket, denimJacketMat);
            chest.add(coatShell);
        }

        // Muscular Neck & Compact Hardboiled Head (Sculpted Ridge + VF/Sifu Front FacePlate + Skull-Hugging Hair)
        const neck = new THREE.Group();
        neck.position.set(0, 0.288, 0);
        chest.add(neck);
        const neckMesh = new THREE.Mesh(sharedGeo.neck, skinNeckMat);
        neck.add(neckMesh);

        const head = new THREE.Group();
        head.position.set(0, 0.048, 0);
        neck.add(head);

        // Chiseled Skull + Integrated Low Triangular Nasal Ridge (+Z natively)
        const headMesh = new THREE.Mesh(sharedGeo.head, headSkinMat);
        head.add(headMesh);

        // Drift-proof Front-Only UV Faceplate matching evalHeadPoint contour identically
        const facePlatePBR = getFrontFacePlatePBR(profile);
        const facePlateMat = regMat(makePBRMat(0xffffff, 'skin', {
            map: facePlatePBR.map,
            bumpMap: facePlatePBR.bumpMap,
            bumpScale: 0.006,
            roughnessMap: facePlatePBR.roughnessMap,
            alphaMap: facePlatePBR.alphaMap,
            transparent: true,
            alphaTest: 0.01,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1
        }));
        facePlateMat.userData = { keepTransparent: true };
        const facePlateMesh = new THREE.Mesh(sharedGeo.facePlate, facePlateMat);
        head.add(facePlateMesh);

        // Sleek Sculpted Ears matching skin tone
        [-1, 1].forEach((side) => {
            const ear = new THREE.Mesh(sharedGeo.ear, skinNeckMat);
            ear.position.set(side * 0.079, 0.104, -0.010);
            ear.rotation.y = side * 0.15;
            head.add(ear);
        });

        // Cyber / Sunglass Visor (retained for visor fighters)
        if (profile.maskStyle === 'visor') {
            const visorFrameMat = makePBRMat(0x090d16, 'metal');
            const visorFrame = new THREE.Mesh(sharedGeo.visorFrame, visorFrameMat);
            const visorGlow = new THREE.Mesh(sharedGeo.visorGlow, new THREE.MeshStandardMaterial({
                color: profile.eyeHex, emissive: new THREE.Color(profile.eyeHex), emissiveIntensity: 1.1, roughness: 0.2, metalness: 0.3
            }));
            head.add(visorFrame, visorGlow);
        }

        // Skull-Hugging Hair & Headgear (Zero Floating Helmet!)
        if (profile.hairStyle === 'buzzcut') {
            const buzzShell = new THREE.Mesh(sharedGeo.buzzcutShell, hairMat);
            head.add(buzzShell);
        } else {
            const hairSkull = new THREE.Mesh(sharedGeo.hairCap, hairMat);
            head.add(hairSkull);

            if (profile.hairStyle === 'ryuji') {
                // Surface-conforming center-parted curtain locks hugging forehead/temples clear of brows & eyes
                head.add(
                    new THREE.Mesh(sharedGeo.ryujiForeLockL1, hairMat),
                    new THREE.Mesh(sharedGeo.ryujiForeLockR1, hairMat),
                    new THREE.Mesh(sharedGeo.ryujiForeLockL2, hairMat),
                    new THREE.Mesh(sharedGeo.ryujiForeLockR2, hairMat)
                );
                // Sideburns hugging temple/ear line
                [-1, 1].forEach((side) => {
                    const sLock = new THREE.Mesh(sharedGeo.hairSideLock, hairMat);
                    sLock.position.set(side * 0.075, 0.106, -0.020);
                    sLock.rotation.set(0.08, side * 1.28, side * 0.10);
                    head.add(sLock);
                });
                // Sleek nape locks hugging back of cranium & neck
                for (let b = -2; b <= 2; b++) {
                    const bk = new THREE.Mesh(sharedGeo.hairBackLock, hairMat);
                    const ang = b * 0.34;
                    bk.position.set(Math.sin(ang) * 0.066, 0.118 - Math.abs(b) * 0.005, -Math.cos(ang) * 0.078);
                    bk.rotation.set(-0.22, ang, b * -0.04);
                    head.add(bk);
                }
            } else if (profile.hairStyle === 'samurai') {
                const topknot = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.10, 8), hairMat);
                topknot.position.set(0, 0.214, -0.026);
                topknot.rotation.x = -0.45;
                head.add(topknot);
            } else if (profile.hairStyle === 'nurse') {
                const cap = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.056, 0.064), regMat(makePBRMat(0xffffff, 'cloth')));
                cap.position.set(0, 0.220, 0.008);
                head.add(cap);
                const cross = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.072), regMat(makePBRMat(0xf43f5e, 'cloth')));
                cross.position.set(0, 0.220, 0.010);
                head.add(cross);
            } else if (profile.hairStyle === 'horned') {
                [-1, 1].forEach((side) => {
                    const horn = new THREE.Mesh(sharedGeo.horn, goldMat);
                    horn.position.set(side * 0.078, 0.210, 0.01);
                    horn.rotation.z = side * -0.45;
                    horn.rotation.x = 0.2;
                    head.add(horn);
                });
            } else if (profile.hairStyle === 'long') {
                for (let b = -2; b <= 2; b++) {
                    const bk = new THREE.Mesh(sharedGeo.hairBackLock, hairMat);
                    bk.position.set(b * 0.032, 0.125, -0.076);
                    bk.rotation.set(-0.18, b * 0.22, 0);
                    bk.scale.set(1.05, 1.15, 0.95);
                    head.add(bk);
                }
            }
        }

        // Seamless Concentric Arms (shoulder -> upperArm -> forearm -> hand)
        const buildArm = (side, isLeft) => {
            const shoulder = new THREE.Group();
            shoulder.position.set(side * 0.205, 0.238, -0.005);
            chest.add(shoulder);

            const upperArm = new THREE.Group();
            shoulder.add(upperArm);
            const uaMesh = new THREE.Mesh(sharedGeo.upperArm, armSleeveMat);
            upperArm.add(uaMesh);

            // B-PAN Short-Sleeve T-Shirt Overlap over upper bicep
            if (profile.sleeveStyle === 'short_tee') {
                const sleeveMesh = new THREE.Mesh(sharedGeo.shortSleeve, chestMat);
                upperArm.add(sleeveMesh);
            }

            const forearm = new THREE.Group();
            forearm.position.set(0, -0.255, 0);
            upperArm.add(forearm);
            const faMesh = new THREE.Mesh(sharedGeo.forearm, armSleeveMat);
            forearm.add(faMesh);

            // Ryuji Denim Jacket Rolled Sleeve Cuff at wrist
            if (hasFullSleeveJacket && profile.jacketType === 'denim') {
                const cuff = new THREE.Mesh(sharedGeo.jacketCuff, denimJacketMat);
                forearm.add(cuff);
            }

            const hand = new THREE.Group();
            hand.position.set(0, -0.242, 0);
            forearm.add(hand);

            if (profile.handType === 'glove') {
                const glove = new THREE.Mesh(sharedGeo.boxingGlove, gloveMat);
                if (!isLeft) glove.scale.x = -1; // Mirror thumb cleanly to inner side!
                hand.add(glove);
                const strap = new THREE.Mesh(sharedGeo.gloveStrap, regMat(makePBRMat(0x111318, 'leather', {
                    map: darkLeatherPBR.map, bumpMap: darkLeatherPBR.bumpMap, bumpScale: 0.014, roughnessMap: darkLeatherPBR.roughnessMap
                })));
                hand.add(strap);
            } else {
                const fst = new THREE.Mesh(sharedGeo.fist, gloveMat);
                hand.add(fst);
            }

            // Weapon mounts for Weapon / Boss characters
            if (profile.weapon === 'dual_katana') {
                const kat = new THREE.Group();
                kat.position.set(0, -0.05, 0.03);
                kat.rotation.x = Math.PI * 0.44;
                const hilt = new THREE.Mesh(sharedGeo.katanaHilt, regMat(makePBRMat(0x111827, 'cloth')));
                const tsuba = new THREE.Mesh(sharedGeo.katanaTsuba, goldMat);
                tsuba.position.y = 0.12;
                const bladeMat = regMat(makePBRMat(isLeft ? 0x22d3ee : 0xf43f5e, 'metal', {
                    emissive: new THREE.Color(isLeft ? 0x0891b2 : 0xbe123c), emissiveIntensity: 0.55
                }));
                const blade = new THREE.Mesh(sharedGeo.katanaBlade, bladeMat);
                blade.rotation.x = Math.PI / 2;
                blade.position.y = 0.54;
                kat.add(hilt, tsuba, blade);
                hand.add(kat);
            } else if (!isLeft && (profile.weapon === 'iv_stand' || profile.weapon === 'pole' || profile.weapon === 'spear' || profile.weapon === 'golden_blade' || profile.weapon === 'boss_club')) {
                const wGrp = new THREE.Group();
                wGrp.position.set(0, -0.04, 0.03);
                wGrp.rotation.x = Math.PI * 0.42;
                const staffMat = profile.weapon === 'golden_blade' ? goldMat : metalMat;
                const shaft = new THREE.Mesh(sharedGeo.staff, staffMat);
                shaft.position.y = 0.36;
                wGrp.add(shaft);
                if (profile.weapon === 'iv_stand') {
                    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), metalMat);
                    topBar.position.y = 1.12;
                    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.05), regMat(makePBRMat(0xf472b6, 'leather', { emissive: new THREE.Color(0xec4899), emissiveIntensity: 0.35 })));
                    bag.position.set(0.11, 0.98, 0);
                    wGrp.add(topBar, bag);
                } else if (profile.weapon === 'boss_club') {
                    const headW = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.05, 0.65, 8), regMat(makePBRMat(0x3f3f46, 'metal')));
                    headW.position.y = 0.85;
                    wGrp.add(headW);
                } else {
                    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), staffMat);
                    tip.position.y = 1.2;
                    wGrp.add(tip);
                }
                hand.add(wGrp);
            }

            return { shoulder, upperArm, forearm, hand };
        };

        const armL = buildArm(1, true);
        const armR = buildArm(-1, false);

        // Seamless Concentric Legs (thigh -> shin -> foot with cuff & boot/sneaker)
        const buildLeg = (side) => {
            const thigh = new THREE.Group();
            thigh.position.set(side * 0.098, -0.035, 0);
            hips.add(thigh);
            const tMesh = new THREE.Mesh(sharedGeo.thigh, pantsMat);
            thigh.add(tMesh);

            const shin = new THREE.Group();
            shin.position.set(0, -0.415, 0);
            thigh.add(shin);
            const sMesh = new THREE.Mesh(sharedGeo.shin, pantsMat);
            shin.add(sMesh);

            // Trouser ankle cuff overlapping footwear shaft cleanly
            const legCuff = new THREE.Mesh(sharedGeo.pantsCuff, pantsMat);
            shin.add(legCuff);

            const foot = new THREE.Group();
            foot.position.set(0, -0.405, 0);
            shin.add(foot);
            const fGeo = (profile.shoeType === 'lace_boot') ? sharedGeo.laceBoot : sharedGeo.boxingShoe;
            const fMesh = new THREE.Mesh(fGeo, shoeMat);
            foot.add(fMesh);

            return { thigh, shin, foot };
        };

        const legL = buildLeg(1);
        const legR = buildLeg(-1);

        // Invincibility Ring around rig
        const invMat = new THREE.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
        });
        const invRing = new THREE.Mesh(sharedGeo.invulnRing, invMat);
        invRing.rotation.x = Math.PI / 2;
        invRing.position.y = 0.92;
        invRing.visible = false;
        bodyScaleGroup.add(invRing);

        const slashRibbon = createSlashRibbonMesh();
        if (scene) scene.add(slashRibbon);

        return {
            charId,
            profile,
            root,
            bodyScaleGroup,
            shadowDisc,
            invRing,
            invMat,
            slashRibbon,
            glowMats,
            bones: {
                hips, spine, chest, neck, head,
                shoulderL: armL.shoulder, upperArmL: armL.upperArm, forearmL: armL.forearm, handL: armL.hand,
                shoulderR: armR.shoulder, upperArmR: armR.upperArm, forearmR: armR.forearm, handR: armR.hand,
                thighL: legL.thigh, shinL: legL.shin, footL: legL.foot,
                thighR: legR.thigh, shinR: legR.shin, footR: legR.foot
            },
            lowDustTimer: 0
        };
    }

    // ---------------------------------------------------------------------
    // 6. Pose Engine: Exaggerated High / Mid / Low Readability + Guards
    // ---------------------------------------------------------------------
    function resetBones(b) {
        b.hips.position.set(0, 0.94, 0);
        b.hips.rotation.set(0, 0, 0);
        b.spine.rotation.set(0, 0, 0);
        b.chest.rotation.set(0, 0, 0);
        b.neck.rotation.set(0, 0, 0);
        b.head.rotation.set(0, 0, 0);

        b.shoulderL.rotation.set(0, 0, 0);
        b.upperArmL.rotation.set(0, 0, 0);
        b.forearmL.rotation.set(0, 0, 0);
        b.handL.rotation.set(0, 0, 0);

        b.shoulderR.rotation.set(0, 0, 0);
        b.upperArmR.rotation.set(0, 0, 0);
        b.forearmR.rotation.set(0, 0, 0);
        b.handR.rotation.set(0, 0, 0);

        b.thighL.rotation.set(0, 0, 0);
        b.shinL.rotation.set(0, 0, 0);
        b.footL.rotation.set(0, 0, 0);

        b.thighR.rotation.set(0, 0, 0);
        b.shinR.rotation.set(0, 0, 0);
        b.footR.rotation.set(0, 0, 0);
    }

    function updateSlashRibbon(rig, fighter, mv) {
        const ribbon = rig.slashRibbon;
        if (!ribbon) return;
        const f = fighter.attackFrame || 0;
        if (!mv || fighter.state !== 'attack' || f < Math.max(1, mv.startup - 1) || f > mv.activeEnd + 5) {
            ribbon.visible = false;
            return;
        }

        const hitLevel = mv.hitLevel || (mv.isGuardBreak ? 'mid' : 'high');
        let colHex = 0xf8fafc; // HIGH: sharp silver-white
        if (hitLevel === 'low') colHex = 0xe879f9; // LOW: crimson-magenta
        else if (hitLevel === 'mid') colHex = 0xf59e0b; // MID: gold-orange
        if (mv.isSuper) colHex = 0xef4444;
        else if (mv.isGuardBreak) colHex = 0xf43f5e;

        ribbon.material.color.setHex(colHex);
        const activeSpan = Math.max(1, mv.activeEnd - mv.startup + 5);
        const prog = Math.min(1, Math.max(0, (f - mv.startup + 1) / activeSpan));
        ribbon.material.opacity = 0.90 * (1 - prog * 0.50);
        ribbon.visible = true;

        const wx = toWorldX(fighter.x);
        const wy = toWorldY(fighter.y);
        const dir = fighter.facing >= 0 ? 1 : -1;
        const reach = Math.min(2.2, Math.max(0.88, (mv.range || 115) / 86)) * (rig.profile.scale || 1);

        const pos = ribbon.geometry.attributes.position.array;
        const segs = (MAX_RIBBON_VERTS / 2) - 1;
        for (let i = 0; i <= segs; i++) {
            const u = i / segs;
            let px, py, pz, w;
            if (hitLevel === 'low') {
                // Ground-skimming sweep arc right along wet asphalt
                const ang = (-0.42 + u * (0.85 + prog * 0.9)) * Math.PI * 0.56;
                px = wx + dir * (0.28 + Math.sin(ang) * reach * 0.98);
                py = wy + 0.13 + u * 0.10;
                pz = 0.28 - Math.cos(ang) * 0.58;
                w = 0.125;
            } else if (hitLevel === 'mid') {
                // Wide overhead-to-solar-plexus diagonal arc
                const ang = (-0.60 + u * (0.82 + prog * 0.85)) * Math.PI * 0.62;
                px = wx + dir * (0.24 + Math.cos(ang) * reach * 0.94);
                py = wy + 1.62 - u * 0.78;
                pz = 0.24 + Math.sin(ang) * 0.26;
                w = 0.155;
            } else {
                // HIGH: crisp horizontal snap streak at head/jaw height
                const ext = (0.38 + prog * 0.65) * reach;
                px = wx + dir * (0.26 + u * ext);
                py = wy + 1.48 + Math.sin(u * Math.PI) * 0.06;
                pz = 0.14 + (u - 0.5) * 0.16;
                w = 0.105;
            }
            const idx = i * 6;
            pos[idx] = px;
            pos[idx + 1] = py - w;
            pos[idx + 2] = pz;
            pos[idx + 3] = px;
            pos[idx + 4] = py + w;
            pos[idx + 5] = pz + 0.04;
        }
        ribbon.geometry.attributes.position.needsUpdate = true;
    }

    function updateRigPose(rig, fighter, frameCounter) {
        const b = rig.bones;
        resetBones(b);

        const facing = fighter.facing >= 0 ? 1 : -1;
        const wy = toWorldY(fighter.y);
        rig.root.position.set(toWorldX(fighter.x), wy, 0);
        rig.root.rotation.y = facing >= 0 ? (Math.PI / 2 - 0.36) : (-Math.PI / 2 + 0.36);

        const curScale = rig.bodyScaleGroup.scale.y || 1;
        rig.shadowDisc.position.y = (0.014 - wy) / curScale;
        rig.shadowDisc.material.opacity = Math.max(0.20, 0.76 - wy * 0.35);

        if (fighter.id === 'gigapump' && fighter.maxHp > 0) {
            const lostRatio = Math.max(0, Math.min(1, 1 - fighter.hp / fighter.maxHp));
            rig.bodyScaleGroup.scale.setScalar(rig.profile.scale * (1 + lostRatio * 0.45));
        } else {
            rig.bodyScaleGroup.scale.setScalar(rig.profile.scale);
        }

        const t = (fighter.animTime || frameCounter || 0) * 0.11;
        const st = fighter.state || 'idle';
        const gStance = fighter.guardStance;
        let currentMove = null;
        let shadowStretch = 1.0;

        if (st === 'ko' || st === 'knockdown') {
            b.hips.position.y = 0.22;
            b.hips.rotation.x = -Math.PI * 0.47;
            b.spine.rotation.x = 0.12;
            b.head.rotation.x = 0.28;
            b.upperArmL.rotation.set(0.2, 0, 0.75); b.forearmL.rotation.x = -0.35;
            b.upperArmR.rotation.set(0.15, 0, -0.82); b.forearmR.rotation.x = -0.35;
            b.thighL.rotation.set(-0.1, 0, 0.18);
            b.thighR.rotation.set(-0.22, 0, -0.14);
            b.shinR.rotation.x = 0.45;
            shadowStretch = 1.45;
        } else if (st === 'wakeup') {
            if (fighter.wakeupType === 'roll') {
                const brFrames = (typeof BACKROLL_FRAMES !== 'undefined') ? BACKROLL_FRAMES : 18;
                const p = 1 - Math.max(0, Math.min(1, (fighter.wakeupTimer || 0) / brFrames));
                b.hips.position.y = 0.48 + Math.sin(p * Math.PI) * 0.25;
                b.hips.rotation.x = -p * Math.PI * 2;
                b.spine.rotation.x = 0.85;
                b.thighL.rotation.x = -1.35; b.shinL.rotation.x = 1.9;
                b.thighR.rotation.x = -1.35; b.shinR.rotation.x = 1.9;
                b.upperArmL.rotation.x = -0.9; b.forearmL.rotation.x = -1.2;
                b.upperArmR.rotation.x = -0.9; b.forearmR.rotation.x = -1.2;
            } else {
                const wuFrames = (typeof WAKEUP_FRAMES !== 'undefined') ? WAKEUP_FRAMES : 18;
                const p = 1 - Math.max(0, Math.min(1, (fighter.wakeupTimer || 0) / wuFrames));
                b.hips.position.y = 0.42 + p * 0.50;
                b.spine.rotation.x = (1 - p) * 0.65;
                b.thighL.rotation.x = -(1 - p) * 0.9; b.shinL.rotation.x = (1 - p) * 1.4;
                b.thighR.rotation.x = -(1 - p) * 0.7; b.shinR.rotation.x = (1 - p) * 1.1;
            }
        } else if (st === 'attack') {
            currentMove = typeof fighter.getCurrentMove === 'function' ? fighter.getCurrentMove() : null;
            const mv = currentMove || { hitLevel: 'high', startup: 5, activeEnd: 12, totalFrames: 22, baseType: fighter.attackType };
            const f = fighter.attackFrame || 0;
            const hitLevel = mv.hitLevel || (mv.isGuardBreak ? 'mid' : 'high');
            const isStartup = f < mv.startup;
            const isActive = f >= mv.startup && f <= mv.activeEnd;
            const ext = isStartup ? 0.22 : (isActive ? 1.0 : 0.68);

            // Base fighting guard before attack overrides
            b.thighL.rotation.set(-0.34, 0, 0.16); b.shinL.rotation.x = 0.52;
            b.thighR.rotation.set(0.30, 0, -0.16); b.shinR.rotation.x = 0.42;
            b.upperArmL.rotation.set(-0.96, 0.28, 0.22); b.forearmL.rotation.x = -1.34;
            b.upperArmR.rotation.set(-1.06, -0.28, -0.22); b.forearmR.rotation.x = -1.42;
            b.neck.rotation.y = -facing * 0.08;
            b.head.rotation.y = -facing * 0.22;

            if (hitLevel === 'low') {
                // 下段 (LOW)：腰 (hips) を通常の半分以下 (<= 0.40) まで極端に低く落とし路面スレスレを薙ぐ
                b.hips.position.y = isActive ? 0.34 : 0.40;
                b.hips.rotation.y = isActive ? 0.44 : 0.18;
                b.spine.rotation.x = 0.56;
                b.chest.rotation.y = isActive ? -0.38 : -0.18;
                b.head.rotation.x = -0.38;
                b.thighL.rotation.set(-1.18, 0, 0.24);
                b.shinL.rotation.x = 1.82;
                shadowStretch = 1.32;
                if (mv.variant === 'lowHeavy' && fighter.id === 'ryuji') {
                    b.hips.position.y = 0.32;
                    b.hips.rotation.x = -0.62;
                    b.thighR.rotation.set(-1.42, 0, -0.04);
                    b.shinR.rotation.x = 0.12;
                } else {
                    b.thighR.rotation.set(-1.05 - ext * 0.50, 0, -0.34);
                    b.shinR.rotation.x = isActive ? 0.14 : 0.85;
                }
                b.upperArmL.rotation.set(-0.62, 0, 0.46); b.forearmL.rotation.x = -1.25;
                b.upperArmR.rotation.set(-0.48 - ext * 0.82, 0, -0.24); b.forearmR.rotation.x = -0.32;
                if (isActive && rig.lowDustTimer <= 0) {
                    spawnEvent('low_dust', fighter.x + facing * 65, (typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456), facing);
                    rig.lowDustTimer = 5;
                }
            } else if (hitLevel === 'mid') {
                // 中段 (MID)：大きく踏み込み、肩と肘を高く引き上げてから正面〜斜め下へ重く叩き込む
                b.hips.position.y = isStartup ? 0.83 : (mv.hopVy ? 1.05 : 0.84);
                if (isStartup) {
                    b.chest.rotation.y = -0.68;
                    b.spine.rotation.x = -0.22;
                    b.upperArmR.rotation.set(-2.50, 0.25, -0.38);
                    b.forearmR.rotation.x = -1.05;
                } else {
                    b.chest.rotation.y = 0.38 * ext;
                    b.spine.rotation.x = 0.36 * ext;
                    if (fighter.id === 'ryuji' && (mv.variant === 'comboHeavy' || fighter.attackType === 'heavy')) {
                        b.hips.rotation.y = mv.variant === 'comboHeavy' ? (isActive ? -1.45 : -0.45) : 0.20;
                        b.thighR.rotation.set(-1.58 * ext, 0, -0.18);
                        b.shinR.rotation.x = mv.variant === 'fwdHeavy' ? 1.65 : 0.15;
                        b.upperArmL.rotation.set(-1.25, 0.4, 0.45); b.forearmL.rotation.x = -1.42;
                        b.upperArmR.rotation.set(-0.92, -0.3, -0.55); b.forearmR.rotation.x = -1.22;
                    } else if (fighter.id === 'takeshi' && mv.variant === 'comboHeavy') {
                        b.upperArmR.rotation.set(-2.68 * ext, 0, -0.10);
                        b.forearmR.rotation.x = -0.45;
                    } else {
                        b.upperArmR.rotation.set(-1.12 * ext, 0, -0.10);
                        b.forearmR.rotation.x = -0.18;
                        b.upperArmL.rotation.set(-0.96 * ext, 0, 0.20);
                        b.forearmL.rotation.x = -0.75;
                    }
                }
                b.thighL.rotation.set(-0.48, 0, 0.14); b.shinL.rotation.x = 0.72;
            } else {
                // 上段 (HIGH)：背筋を伸ばし頭〜顔の高さへ真っ直ぐ拳を打ち抜く
                b.hips.position.y = 0.95;
                b.spine.rotation.x = 0.05 * ext;
                const isSecondHit = mv.variant === 'light2';
                const isSpinBackfist = mv.variant === 'light3';
                b.chest.rotation.y = (isSecondHit ? -0.38 : 0.34) * ext;
                if (isSecondHit) {
                    b.upperArmL.rotation.set(-1.68 * ext, 0.10, 0.08);
                    b.forearmL.rotation.x = -0.08;
                    b.upperArmR.rotation.set(-0.98, -0.25, -0.22); b.forearmR.rotation.x = -1.52;
                } else if (isSpinBackfist) {
                    b.chest.rotation.y = -0.68 * ext;
                    b.upperArmR.rotation.set(-1.60, -0.35, -0.68 * ext);
                    b.forearmR.rotation.x = -0.12;
                } else {
                    b.upperArmR.rotation.set(-1.68 * ext, -0.08, -0.08);
                    b.forearmR.rotation.x = -0.08;
                    b.upperArmL.rotation.set(-0.98, 0.25, 0.22); b.forearmL.rotation.x = -1.52;
                }
                b.thighL.rotation.set(-0.36, 0, 0.10); b.shinL.rotation.x = 0.48;
                b.thighR.rotation.set(0.36, 0, -0.10); b.shinR.rotation.x = 0.36;
            }
        } else if (gStance === 'crouch' || st === 'crouch') {
            // しゃがみガード：深く腰を落として足元防御
            b.hips.position.y = 0.44;
            b.spine.rotation.x = 0.46;
            b.chest.rotation.y = -facing * 0.14;
            b.head.rotation.set(-0.24, -facing * 0.20, 0);
            b.thighL.rotation.set(-1.18, 0, 0.22); b.shinL.rotation.x = 1.76;
            b.thighR.rotation.set(-1.08, 0, -0.22); b.shinR.rotation.x = 1.64;
            b.upperArmL.rotation.set(-0.98, 0.35, 0.22); b.forearmL.rotation.x = -1.45;
            b.upperArmR.rotation.set(-0.96, -0.35, -0.22); b.forearmR.rotation.x = -1.45;
            shadowStretch = 1.22;
        } else if (gStance === 'stand') {
            // 立ちガード：顔前ハイブロッキング
            b.hips.position.y = 0.92;
            b.spine.rotation.x = -0.06;
            b.chest.rotation.y = -facing * 0.08;
            b.head.rotation.y = -facing * 0.22;
            b.upperArmL.rotation.set(-1.42, 0.48, 0.14); b.forearmL.rotation.x = -1.78;
            b.upperArmR.rotation.set(-1.42, -0.48, -0.14); b.forearmR.rotation.x = -1.78;
            b.thighL.rotation.set(-0.35, 0, 0.14); b.shinL.rotation.x = 0.55;
            b.thighR.rotation.set(0.28, 0, -0.14); b.shinR.rotation.x = 0.42;
        } else if (st === 'hit' || st === 'dizzy') {
            b.hips.position.y = 0.87;
            b.spine.rotation.x = -0.38;
            b.head.rotation.set(-0.35 + (st === 'dizzy' ? Math.sin(t * 3) * 0.2 : 0), -facing * 0.20, 0);
            b.thighL.rotation.set(-0.34, 0, 0.16); b.shinL.rotation.x = 0.50;
            b.thighR.rotation.set(0.30, 0, -0.16); b.shinR.rotation.x = 0.40;
            b.upperArmL.rotation.set(-0.55, 0, 0.65); b.forearmL.rotation.x = -0.95;
            b.upperArmR.rotation.set(-0.45, 0, -0.65); b.forearmR.rotation.x = -0.95;
        } else if (st === 'jump') {
            b.hips.position.y = 0.90;
            b.spine.rotation.x = 0.22;
            b.head.rotation.y = -facing * 0.20;
            b.thighL.rotation.x = -0.78; b.shinL.rotation.x = 1.25;
            b.thighR.rotation.x = -0.45; b.shinR.rotation.x = 0.85;
            b.upperArmL.rotation.set(-1.1, 0, 0.35); b.forearmL.rotation.x = -1.2;
            b.upperArmR.rotation.set(-1.1, 0, -0.35); b.forearmR.rotation.x = -1.2;
        } else if (st === 'walk') {
            const w = Math.sin(t * 2.2);
            b.hips.position.y = 0.92 + Math.abs(Math.cos(t * 2.2)) * 0.032;
            b.spine.rotation.x = 0.10;
            b.chest.rotation.y = -facing * 0.06 + w * 0.12;
            b.neck.rotation.y = -facing * 0.08;
            b.head.rotation.y = -facing * 0.22;
            b.thighL.rotation.set(-0.45 * w - 0.12, 0, 0.12);
            b.shinL.rotation.x = Math.max(0.15, 0.55 * w + 0.35);
            b.thighR.rotation.set(0.45 * w - 0.12, 0, -0.12);
            b.shinR.rotation.x = Math.max(0.15, -0.55 * w + 0.35);
            b.upperArmL.rotation.set(-0.90 + 0.22 * w, 0.26, 0.24); b.forearmL.rotation.x = -1.30;
            b.upperArmR.rotation.set(-1.00 - 0.22 * w, -0.26, -0.24); b.forearmR.rotation.x = -1.38;
        } else {
            // Camera-aware 3/4 Fighting Stance (face turned ~18-20 deg toward camera, fists below chin)
            const bob = Math.sin(t) * 0.022;
            b.hips.position.y = 0.94 + bob;
            b.spine.rotation.x = 0.07;
            b.chest.rotation.y = -facing * 0.08;
            b.neck.rotation.y = -facing * 0.10;
            b.head.rotation.y = -facing * 0.24;
            b.thighL.rotation.set(-0.32, 0, 0.15); b.shinL.rotation.x = 0.48;
            b.thighR.rotation.set(0.32, 0, -0.15); b.shinR.rotation.x = 0.40;
            b.upperArmL.rotation.set(-0.92 + bob, 0.30, 0.24); b.forearmL.rotation.x = -1.28;
            b.upperArmR.rotation.set(-1.02 - bob, -0.30, -0.24); b.forearmR.rotation.x = -1.36;
        }

        rig.shadowDisc.scale.set(shadowStretch, shadowStretch, 1);

        if (rig.lowDustTimer > 0) rig.lowDustTimer--;

        // Invincibility Rim Blink & Stealth
        const isInvuln = (fighter.invincibleTimer || 0) > 0;
        const blinkOn = isInvuln && ((fighter.animTime || frameCounter || 0) % 6 < 3);
        const isStealth = (fighter.id === 'phantom' && fighter.isInvisible && st !== 'ko' && st !== 'knockdown');
        for (let i = 0; i < rig.glowMats.length; i++) {
            const m = rig.glowMats[i];
            if (isInvuln) {
                m.emissive.setHex(blinkOn ? 0xbae6fd : 0x1e293b);
                m.emissiveIntensity = blinkOn ? 0.52 : 0.14;
            } else {
                m.emissive.setHex(0x000000);
                m.emissiveIntensity = 0;
            }
            const keepAlpha = !!(m.userData && m.userData.keepTransparent);
            m.transparent = isStealth || keepAlpha;
            m.opacity = isStealth ? 0.14 : 1.0;
        }
        rig.invRing.visible = isInvuln && (st === 'knockdown' || st === 'wakeup');
        if (rig.invRing.visible) {
            rig.invRing.position.y = st === 'knockdown' ? 0.25 : 0.92;
            rig.invMat.opacity = blinkOn ? 0.78 : 0.25;
        }

        updateSlashRibbon(rig, fighter, currentMove);
    }

    // ---------------------------------------------------------------------
    // 7. Pooled 3D Rings / Sparks / Dust + Closer Hero Cinema Camera
    // ---------------------------------------------------------------------
    function buildEffectPools() {
        for (let i = 0; i < POOL_RINGS; i++) {
            const mesh = new THREE.Mesh(
                sharedGeo.ring,
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false })
            );
            mesh.visible = false;
            scene.add(mesh);
            ringPool.push({ mesh, active: false, life: 0, maxLife: 1, startScale: 0.4, endScale: 2.2 });
        }
        for (let i = 0; i < POOL_SPARKS; i++) {
            const mesh = new THREE.Mesh(
                sharedGeo.spark,
                new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0, depthWrite: false })
            );
            mesh.visible = false;
            scene.add(mesh);
            sparkPool.push({ mesh, active: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0 });
        }
        for (let i = 0; i < POOL_DUST; i++) {
            const mesh = new THREE.Mesh(
                sharedGeo.dust,
                new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0, depthWrite: false })
            );
            mesh.visible = false;
            scene.add(mesh);
            dustPool.push({ mesh, active: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0 });
        }
    }

    function takeRing(wx, wy, colorHex, startScale, endScale, life, flatOnFloor = false) {
        for (let i = 0; i < ringPool.length; i++) {
            const r = ringPool[i];
            if (!r.active) {
                r.active = true;
                r.life = life;
                r.maxLife = life;
                r.startScale = startScale;
                r.endScale = endScale;
                r.mesh.position.set(wx, wy, flatOnFloor ? 0 : 0.28);
                r.mesh.rotation.set(flatOnFloor ? Math.PI / 2 : 0, 0, 0);
                r.mesh.material.color.setHex(colorHex);
                r.mesh.material.opacity = 0.92;
                r.mesh.scale.setScalar(startScale);
                r.mesh.visible = true;
                return;
            }
        }
    }

    function takeSparks(wx, wy, colorHex, count) {
        let spawned = 0;
        for (let i = 0; i < sparkPool.length && spawned < count; i++) {
            const s = sparkPool[i];
            if (!s.active) {
                const ang = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
                const spd = 0.05 + Math.random() * 0.09;
                s.active = true;
                s.life = 14;
                s.maxLife = 14;
                s.vx = Math.cos(ang) * spd;
                s.vy = Math.sin(ang) * spd + 0.03;
                s.vz = (Math.random() - 0.5) * 0.08;
                s.mesh.position.set(wx, wy, 0.16);
                s.mesh.material.color.setHex(colorHex);
                s.mesh.material.opacity = 0.95;
                s.mesh.scale.setScalar(1.0);
                s.mesh.visible = true;
                spawned++;
            }
        }
    }

    function takeDust(wx, wy, count) {
        let spawned = 0;
        for (let i = 0; i < dustPool.length && spawned < count; i++) {
            const d = dustPool[i];
            if (!d.active) {
                const dir = (spawned % 2 === 0) ? -1 : 1;
                d.active = true;
                d.life = 18;
                d.maxLife = 18;
                d.vx = dir * (0.03 + Math.random() * 0.045);
                d.vy = 0.015 + Math.random() * 0.025;
                d.vz = (Math.random() - 0.5) * 0.04;
                d.mesh.position.set(wx + dir * 0.16, Math.max(0.08, wy), 0.1);
                d.mesh.material.opacity = 0.54;
                d.mesh.scale.set(0.85, 0.55, 0.85);
                d.mesh.visible = true;
                spawned++;
            }
        }
    }

    function spawnEvent(kind, x2d, y2d, facing = 1) {
        if (!ready) return;
        const wx = toWorldX(x2d);
        const wy = toWorldY(y2d);
        if (kind === 'just_guard') {
            takeRing(wx, wy, 0xe0f2fe, 0.35, 2.35, 16, false);
            takeRing(wx, wy, 0x38bdf8, 0.25, 1.55, 12, false);
            takeSparks(wx, wy, 0xe0f2fe, 14);
            camState.dramaTimer = 18; camState.dramaMax = 18;
            camState.dramaOrbitX = facing * -1.05; camState.dramaZoom = -1.1;
            camState.dramaFocusX = wx; camState.dramaFocusY = wy;
        } else if (kind === 'counter') {
            takeRing(wx, wy, 0xfacc15, 0.35, 2.25, 16, false);
            takeSparks(wx, wy, 0xfde047, 16);
            camState.dramaTimer = 20; camState.dramaMax = 20;
            camState.dramaOrbitX = facing * 1.1; camState.dramaZoom = -1.15;
            camState.dramaFocusX = wx; camState.dramaFocusY = wy;
        } else if (kind === 'guard_crush') {
            takeRing(wx, wy, 0xf43f5e, 0.4, 2.5, 18, false);
            takeSparks(wx, wy, 0xf472b6, 16);
        } else if (kind === 'guard') {
            takeRing(wx, wy, 0x38bdf8, 0.28, 1.15, 11, false);
            takeSparks(wx, wy, 0xbae6fd, 8);
        } else if (kind === 'super' || kind === 'super_hit') {
            takeRing(wx, wy, 0xfbbf24, 0.45, 2.8, 20, false);
            takeSparks(wx, wy, 0xef4444, 18);
            camState.dramaTimer = 26; camState.dramaMax = 26;
            camState.dramaOrbitX = facing * 1.25; camState.dramaZoom = -1.25;
            camState.dramaFocusX = wx; camState.dramaFocusY = Math.max(1.0, wy);
        } else if (kind === 'ko') {
            takeRing(wx, wy, 0xffffff, 0.5, 3.1, 24, false);
            takeRing(wx, wy, 0xef4444, 0.35, 2.3, 20, false);
            takeSparks(wx, wy, 0xfde047, 22);
            camState.dramaTimer = 38; camState.dramaMax = 38;
            camState.dramaOrbitX = facing * -1.45; camState.dramaZoom = -1.35;
            camState.dramaFocusX = wx; camState.dramaFocusY = 1.05;
        } else if (kind === 'hit_heavy') {
            takeRing(wx, wy, 0xfb923c, 0.3, 1.65, 13, false);
            takeSparks(wx, wy, 0xfb923c, 12);
        } else if (kind === 'hit_light') {
            takeSparks(wx, wy, 0xf8fafc, 7);
        } else if (kind === 'knockdown_land') {
            takeRing(wx, 0.04, 0x94a3b8, 0.35, 1.4, 14, true);
            takeDust(wx, 0.1, 6);
        } else if (kind === 'low_dust') {
            takeDust(wx, 0.08, 4);
            takeSparks(wx, 0.08, 0xfb923c, 5);
        }
    }

    function tickPools(isSlowFrame) {
        if (isSlowFrame) return;
        for (let i = 0; i < ringPool.length; i++) {
            const r = ringPool[i];
            if (!r.active) continue;
            r.life--;
            if (r.life <= 0) {
                r.active = false;
                r.mesh.visible = false;
                continue;
            }
            const p = 1 - r.life / r.maxLife;
            r.mesh.scale.setScalar(r.startScale + (r.endScale - r.startScale) * p);
            r.mesh.material.opacity = (1 - p) * 0.92;
        }
        for (let i = 0; i < sparkPool.length; i++) {
            const s = sparkPool[i];
            if (!s.active) continue;
            s.life--;
            if (s.life <= 0) {
                s.active = false;
                s.mesh.visible = false;
                continue;
            }
            s.mesh.position.x += s.vx;
            s.mesh.position.y += s.vy;
            s.mesh.position.z += s.vz;
            s.vy -= 0.005;
            s.mesh.material.opacity = s.life / s.maxLife;
        }
        for (let i = 0; i < dustPool.length; i++) {
            const d = dustPool[i];
            if (!d.active) continue;
            d.life--;
            if (d.life <= 0) {
                d.active = false;
                d.mesh.visible = false;
                continue;
            }
            d.mesh.position.x += d.vx;
            d.mesh.position.y += d.vy;
            d.mesh.position.z += d.vz;
            d.mesh.scale.multiplyScalar(1.03);
            d.mesh.material.opacity = (d.life / d.maxLife) * 0.48;
        }
    }

    function getCloseupMode() {
        if (typeof window === 'undefined' || !window.location || !window.location.search) return null;
        const m = /[?&]closeup=(p1|p2|both)(?:&|$)/.exec(window.location.search);
        return m ? m[1] : null;
    }

    function updateCamera(state) {
        const closeup = getCloseupMode();
        if (closeup && state.gameState !== 'title') {
            const gY = (typeof GROUND_Y !== 'undefined') ? GROUND_Y : 456;
            const fy = toWorldY(gY);
            if (closeup === 'both') {
                camera.position.set(0, fy + 1.54, 1.18);
                camera.lookAt(0, fy + 1.49, 0);
                return;
            }
            const target = closeup === 'p1' ? state.player1 : state.player2;
            const rig = rigs[closeup];
            if (target) {
                const sc = (rig && rig.profile && rig.profile.scale) ? rig.profile.scale : 1.0;
                const fx = toWorldX(target.x);
                const dir = target.facing >= 0 ? 1 : -1;
                camera.position.set(fx + dir * 0.34 * sc, fy + 1.58 * sc, 0.76 * sc);
                camera.lookAt(fx + dir * 0.015 * sc, fy + 1.53 * sc, 0.02 * sc);
                return;
            }
        }

        const p1 = state.player1;
        const p2 = state.player2;
        const x1 = toWorldX(p1 ? p1.x : 240);
        const x2 = toWorldX(p2 ? p2.x : 660);
        const sep = Math.abs(x2 - x1);
        const aspect = camera.aspect || 1.6;
        const tanHalfFov = 0.36397; // tan(40/2 deg)
        const portraitZNeed = aspect < 1.0
            ? Math.min(13.2, (sep * 0.5 + 1.32) / (tanHalfFov * Math.max(0.45, aspect)))
            : 0;

        let targetX = (x1 + x2) * 0.5;
        let targetY = (state.gameState === 'playing' || state.gameState === 'ko' ? 1.16 : 1.24) + (aspect < 1.0 ? 0.20 : 0);
        let targetZ = Math.max(3.55, portraitZNeed, Math.min(7.4, 2.85 + sep * 0.52));
        let lookX = targetX;
        let lookY = (state.gameState === 'playing' || state.gameState === 'ko') ? 0.72 : 0.94;

        if (state.gameState === 'title') {
            const sway = Math.sin((state.frameCounter || 0) * 0.015);
            targetX = sway * 0.42;
            targetY = 1.28;
            targetZ = Math.max(4.4, aspect < 1.0 ? 8.0 : 0);
            lookX = 0;
            lookY = 1.02;
        } else if (state.gameState === 'select') {
            targetX = 0;
            targetY = 1.26;
            targetZ = Math.max(4.2, aspect < 1.0 ? 7.8 : 0);
            lookX = 0;
            lookY = 1.00;
        } else if (camState.dramaTimer > 0) {
            const p = camState.dramaTimer / Math.max(1, camState.dramaMax);
            const blend = Math.sin(p * Math.PI);
            targetX += (camState.dramaFocusX + camState.dramaOrbitX - targetX) * blend * 0.7;
            targetY += (camState.dramaFocusY + 0.22 - targetY) * blend * 0.55;
            targetZ = Math.max(2.9, targetZ + camState.dramaZoom * blend * 0.65);
            lookX += (camState.dramaFocusX - lookX) * blend * 0.75;
            lookY += (camState.dramaFocusY - lookY) * blend * 0.55;
            camState.dramaTimer--;
        }

        camState.x += (targetX - camState.x) * 0.12;
        camState.y += (targetY - camState.y) * 0.12;
        camState.z += (targetZ - camState.z) * 0.12;
        camState.lookX += (lookX - camState.lookX) * 0.14;
        camState.lookY += (lookY - camState.lookY) * 0.14;

        let sx = 0;
        let sy = (state.cameraBounceY || 0) * 0.014;
        if ((state.shakeTime || 0) > 0) {
            const mag = (state.shakeMag || 6) * 0.011;
            sx += (Math.random() * 2 - 1) * mag;
            sy += (Math.random() * 2 - 1) * mag;
        }

        camera.position.set(camState.x + sx, camState.y + sy, camState.z);
        camera.lookAt(camState.lookX, camState.lookY, 0);
    }

    function ensureRigSlot(slot, fighter) {
        const cur = rigs[slot];
        if (!fighter) {
            if (cur) cur.root.visible = false;
            return null;
        }
        if (!cur || cur.charId !== fighter.id) {
            if (cur) {
                scene.remove(cur.root);
                if (cur.slashRibbon) scene.remove(cur.slashRibbon);
            }
            rigs[slot] = buildFighterRig(fighter.id);
            scene.add(rigs[slot].root);
        }
        rigs[slot].root.visible = true;
        return rigs[slot];
    }

    // ---------------------------------------------------------------------
    // 8. Public API
    // ---------------------------------------------------------------------
    function init(el) {
        if (!hasThree() || !el) {
            ready = false;
            return false;
        }
        try {
            canvasEl = el;
            renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: false, powerPreference: 'high-performance' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.14;
            renderer.outputEncoding = THREE.sRGBEncoding;

            scene = new THREE.Scene();
            camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
            camera.position.set(0, 1.30, 4.5);

            buildSharedGeometries();
            buildStage();
            buildEffectPools();

            ready = true;
            return true;
        } catch (err) {
            ready = false;
            return false;
        }
    }

    function resize(width, height) {
        if (!ready || !renderer || !camera) return;
        const w = Math.max(320, Math.floor(width || 900));
        const h = Math.max(200, Math.floor(height || 520));
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }

    function render(state) {
        if (!ready || !renderer || !scene || !camera) return;
        const fc = state.frameCounter || 0;
        const isGym = state.selectedStage === 'gym';
        if (stageAlleyGroup) stageAlleyGroup.visible = !isGym;
        if (stageGymGroup) stageGymGroup.visible = isGym;

        if (neonLeftMat) {
            const lOn = ((fc % 173) > 7 && (fc % 241) > 4);
            neonLeftMat.emissiveIntensity = lOn ? (1.45 + Math.sin(fc * 0.14) * 0.25) : 0.35;
        }
        if (neonRightMat) {
            const rOn = ((fc % 199) > 5);
            neonRightMat.emissiveIntensity = rOn ? (1.45 + Math.cos(fc * 0.11) * 0.25) : 0.38;
        }

        if (dustPoints && dustPositions) {
            for (let i = 0; i < dustPositions.length; i += 3) {
                dustPositions[i] += 0.0025;
                if (dustPositions[i] > 5.0) dustPositions[i] = -5.0;
            }
            dustPoints.geometry.attributes.position.needsUpdate = true;
        }

        const isDark = (state.superFreezeFrames || 0) > 0;
        if (hemiLight) hemiLight.intensity = isDark ? 0.14 : 0.44;
        if (keyLight) keyLight.intensity = isDark ? 0.38 : 1.62;
        if (fillLight) fillLight.intensity = isDark ? 0.10 : 0.38;

        const r1 = ensureRigSlot('p1', state.player1);
        const r2 = ensureRigSlot('p2', state.player2);
        const closeup = getCloseupMode();
        if (closeup && state.gameState !== 'title') {
            const gY = (typeof GROUND_Y !== 'undefined') ? GROUND_Y : 456;
            const fy = toWorldY(gY);
            const makePoseTarget = (f, forcedFacing) => ({
                id: f.id, x: f.x, y: gY, facing: forcedFacing !== undefined ? forcedFacing : f.facing, state: 'idle', guardStance: null,
                animTime: fc, invincibleTimer: 0, hp: f.maxHp || 1000, maxHp: f.maxHp || 1000
            });
            if (closeup === 'both') {
                if (r1 && state.player1) {
                    r1.root.visible = true;
                    updateRigPose(r1, makePoseTarget(state.player1, 1), fc);
                    r1.root.position.set(-0.27, fy, 0);
                    r1.root.rotation.y = 0.36;
                    r1.bones.chest.rotation.y = 0;
                    r1.bones.neck.rotation.y = -0.06;
                    r1.bones.head.rotation.y = -0.10;
                    r1.bones.upperArmL.rotation.set(0.22, 0, 0.20); r1.bones.forearmL.rotation.x = -0.55;
                    r1.bones.upperArmR.rotation.set(0.28, 0, -0.20); r1.bones.forearmR.rotation.x = -0.60;
                }
                if (r2 && state.player2) {
                    r2.root.visible = true;
                    updateRigPose(r2, makePoseTarget(state.player2, -1), fc);
                    r2.root.position.set(0.27, fy, 0);
                    r2.root.rotation.y = -0.36;
                    r2.bones.chest.rotation.y = 0;
                    r2.bones.neck.rotation.y = 0.06;
                    r2.bones.head.rotation.y = 0.10;
                    r2.bones.upperArmL.rotation.set(0.28, 0, 0.20); r2.bones.forearmL.rotation.x = -0.60;
                    r2.bones.upperArmR.rotation.set(0.22, 0, -0.20); r2.bones.forearmR.rotation.x = -0.55;
                }
            } else {
                if (r1) r1.root.visible = (closeup === 'p1');
                if (r2) r2.root.visible = (closeup === 'p2');
                if (r1 && state.player1 && closeup === 'p1') {
                    updateRigPose(r1, makePoseTarget(state.player1), fc);
                    r1.bones.upperArmL.rotation.set(0.20, 0, 0.18); r1.bones.forearmL.rotation.x = -0.56;
                    r1.bones.upperArmR.rotation.set(0.20, 0, -0.18); r1.bones.forearmR.rotation.x = -0.56;
                }
                if (r2 && state.player2 && closeup === 'p2') {
                    updateRigPose(r2, makePoseTarget(state.player2), fc);
                    r2.bones.upperArmL.rotation.set(0.20, 0, 0.18); r2.bones.forearmL.rotation.x = -0.56;
                    r2.bones.upperArmR.rotation.set(0.20, 0, -0.18); r2.bones.forearmR.rotation.x = -0.56;
                }
            }
        } else {
            if (r1 && state.player1) updateRigPose(r1, state.player1, fc);
            if (r2 && state.player2) updateRigPose(r2, state.player2, fc);
        }

        const isSlowFrame = (state.gameState === 'ko' && (state.koSlowMoFrames || 0) > 0 && (state.koSlowMoFrames % 3 !== 0));
        tickPools(isSlowFrame);
        updateCamera(state);

        renderer.render(scene, camera);
    }

    return {
        get ready() { return ready; },
        init,
        resize,
        render,
        spawnEvent,
        buildFighterRig,
        updateRigPose,
        getChar3DProfile,
        _debugGetRig: (slot) => rigs[slot]
    };
})();
