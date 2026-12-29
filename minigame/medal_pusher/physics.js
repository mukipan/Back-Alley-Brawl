// ============================================================================
// BACK ALLEY MEDAL PUSHER 777 — 2.5D Stacked Coin Pusher Physics, Slot & Roulette
// 2段プッシャー物理演算・釘ボード＆チェッカー・スロット・ジャック3リール抽選・
// FEVER 777・JPオーブ落下＆12分割ジャックポットルーレット
// ============================================================================
(function () {
    'use strict';

    const TABLE_VERSION = 2;
    const BOARD_HALF_W = 185;
    const PUSHER_MIN = 112;
    const PUSHER_MAX = 202;
    const GUTTER_Z = 214;
    const FRONT_EDGE = 392;
    const SHELF_H = 20;
    const COIN_R = 9.5;
    const BIG_COIN_R = 12.2;
    const ORB_R = 16.0;
    const MAX_TABLE_COINS = 360;
    const MAX_STOCK = 8;

    const SLOT_SYMBOLS = [
        { id: 'cherry', icon: '🍒', name: 'チェリー',       color: '#fb7185', payout: 14,  guardSec: 0,  dropOrb: false, fever: false, kinokoCnt: 0, weight: 24 },
        { id: 'bell',   icon: '🔔', name: 'ベル',           color: '#facc15', payout: 22,  guardSec: 0,  dropOrb: false, fever: false, kinokoCnt: 0, weight: 20 },
        { id: 'kinoko', icon: '🍄', name: 'キノコ婆 襲来!!', color: '#c084fc', payout: 8,   guardSec: 12, dropOrb: false, fever: false, kinokoCnt: 1, weight: 18 },
        { id: 'gem',    icon: '💎', name: 'ダイヤ',         color: '#38bdf8', payout: 34,  guardSec: 16, dropOrb: false, fever: false, kinokoCnt: 0, weight: 15 },
        { id: 'orb',    icon: '🔮', name: 'JPオーブ召喚',   color: '#a855f7', payout: 15,  guardSec: 0,  dropOrb: true,  fever: false, kinokoCnt: 0, weight: 12 },
        { id: 'crown',  icon: '👑', name: '王冠ビッグ',     color: '#fbbf24', payout: 65,  guardSec: 22, dropOrb: false, fever: false, kinokoCnt: 0, weight: 6  },
        { id: 'seven',  icon: '7️⃣', name: 'FEVER 777!!',   color: '#ef4444', payout: 110, guardSec: 25, dropOrb: true,  fever: true,  kinokoCnt: 0, weight: 5  }
    ];

    const ROULETTE_SEGMENTS = [
        { id: 'mega',    label: 'MEGA JP',     sub: 'プログレッシブ!',        color: '#dc2626', text: '#fef08a', kind: 'mega',   coins: 0   },
        { id: 'c40',     label: '40枚',        sub: 'メダルシャワー',          color: '#1e293b', text: '#f8fafc', kind: 'coins',  coins: 40  },
        { id: 'kinoko1', label: '🍄キノコ婆',  sub: 'キノコ婆が増殖大暴れ!!',  color: '#7e22ce', text: '#fef08a', kind: 'kinoko', coins: 15, kinokoCnt: 2 },
        { id: 'guard',   label: 'ガード+50',   sub: '壁35秒＆50枚',            color: '#1d4ed8', text: '#dbeafe', kind: 'guard',  coins: 50  },
        { id: 'c100',    label: '100枚',       sub: 'ビッグシャワー',          color: '#b45309', text: '#fef08a', kind: 'coins',  coins: 100 },
        { id: 'orbs',    label: 'オーブ×2',    sub: 'JP球2個＆40枚',           color: '#4c1d95', text: '#f3e8ff', kind: 'orbs',   coins: 40  },
        { id: 'fever',   label: 'FEVER 777',   sub: '確変＆90枚!!',            color: '#be123c', text: '#fef08a', kind: 'fever',  coins: 90  },
        { id: 'c60',     label: '60枚',        sub: 'メダルシャワー',          color: '#334155', text: '#f8fafc', kind: 'coins',  coins: 60  },
        { id: 'kinoko2', label: '🍄婆大増殖!', sub: 'キノコ婆3体スタート!!',   color: '#9333ea', text: '#fde047', kind: 'kinoko', coins: 20, kinokoCnt: 3 },
        { id: 'c150',    label: '150枚',       sub: '大放出シャワー!',         color: '#047857', text: '#d1fae5', kind: 'coins',  coins: 150 },
        { id: 'c200',    label: '200枚',       sub: '超大放出!!',              color: '#ca8a04', text: '#ffffff', kind: 'coins',  coins: 200 },
        { id: 'c80',     label: '80枚',        sub: 'メダルシャワー',          color: '#0f766e', text: '#ccfbf1', kind: 'coins',  coins: 80  }
    ];

    const KINOKO_SHOUTS = [
        'そんなん知らんし！💢', '自分でやりぃや！💢', '聞いてへんわ！💢',
        '全部落としたるわ！💢', 'なんでなん！？💢', 'どきぃやコイン！🍄'
    ];
    const MAX_KINOKOS = 7;

    // Brass plinko pins along the back drop panel (x in [-160, 160], py in [0..1] normalized vertical drop)
    const PLINKO_PINS = [
        { x: -120, py: 0.30 }, { x: -60, py: 0.30 }, { x: 0, py: 0.30 }, { x: 60, py: 0.30 }, { x: 120, py: 0.30 },
        { x: -150, py: 0.62 }, { x: -90, py: 0.62 }, { x: -30, py: 0.62 }, { x: 30, py: 0.62 }, { x: 90, py: 0.62 }, { x: 150, py: 0.62 }
    ];

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function pickWeightedSymbol(feverActive) {
        const list = SLOT_SYMBOLS.map((s) => ({
            sym: s,
            w: feverActive && (s.id === 'seven' || s.id === 'crown' || s.id === 'orb') ? s.weight * 1.65 : s.weight
        }));
        const sum = list.reduce((a, b) => a + b.w, 0);
        let r = Math.random() * sum;
        for (let i = 0; i < list.length; i++) {
            r -= list[i].w;
            if (r <= 0) return list[i].sym;
        }
        return SLOT_SYMBOLS[0];
    }

    function createWorld(savedState, callbacks) {
        const cb = callbacks || {};
        let nextId = 1;

        const world = {
            time: 0,
            pusherPhase: 0,
            pusherZ: (PUSHER_MIN + PUSHER_MAX) * 0.5,
            prevPusherZ: (PUSHER_MIN + PUSHER_MAX) * 0.5,
            checkerX: 0,
            checkerHalfW: 35,
            checkerFlash: 0,
            slotTriggerFlash: 0,
            aimX: 0,

            // Active entities
            dropping: [],     // Coins currently tumbling down the back pinboard
            coins: [],        // Coins & Orbs on the upper pusher shelf or lower bed
            kinokos: [],      // Rampaging & multiplying Kinoko-baas on the playfield!
            triggerBeams: [], // Visual light beams flying from Checker -> Slot Machine!
            falling: [],      // Coins tumbling off front edge or side gutters (visual exit)
            particles: [],    // Golden sparks & confetti
            popups: [],       // Floating "+50 BP!" / "CHANCE!" callouts

            // Shower dispenser queue (coins pouring down from slot/JP wins!)
            showerQueue: [],
            showerTimer: 0,

            // Arcade Systems
            progressiveJP: (savedState && Number(savedState.progressiveJP) >= 300) ? Number(savedState.progressiveJP) : 350,
            guardTimer: (savedState && Number(savedState.guardTimer) > 0) ? Number(savedState.guardTimer) : 0,
            feverTimer: (savedState && Number(savedState.feverTimer) > 0) ? Number(savedState.feverTimer) : 0,
            slotStock: (savedState && Number(savedState.slotStock) > 0) ? Math.min(MAX_STOCK, Math.floor(savedState.slotStock)) : 0,

            // Slot Machine State
            slot: {
                state: 'idle', // 'idle' | 'spinning' | 'win_flash'
                reels: [6, 6, 6],       // Current displayed symbol indices (0..6, 6 = 777)
                targets: [6, 6, 6],     // Decided target symbol indices
                reelPos: [6, 6, 6],     // Continuous visual scroll phase
                stopped: [true, true, true],
                timer: 0,
                isReach: false,
                winSym: null,
                bannerText: '',
                bannerTimer: 0
            },

            // Jackpot Roulette State
            roulette: {
                active: false,
                angle: 0,
                angVel: 0,
                lastSegIdx: -1,
                resultSeg: null,
                settleTimer: 0,
                orbQueue: 0
            },

            // Live session telemetry
            feverFlash: 0,
            jackpotBanner: '',
            jackpotBannerTimer: 0
        };

        function makeCoin(kind, x, z, onShelf) {
            const isOrb = kind === 'orb';
            const isBig = kind === 'big';
            return {
                id: nextId++,
                kind, // 'normal' | 'big' (5x platinum) | 'orb' (Jackpot Orb)
                x,
                z,
                y: onShelf ? SHELF_H : 0,
                vx: 0,
                vz: 0,
                vy: 0,
                r: isOrb ? ORB_R : (isBig ? BIG_COIN_R : COIN_R),
                mass: isOrb ? 3.2 : (isBig ? 1.7 : 1.0),
                val: isOrb ? 0 : (isBig ? 5 : 1),
                onShelf: !!onShelf,
                spin: Math.random() * Math.PI * 2,
                orbColorIdx: Math.floor(Math.random() * 3)
            };
        }

        function seedInitialTable() {
            world.coins = [];
            const initPz = (PUSHER_MIN + PUSHER_MAX) * 0.5;
            world.pusherPhase = 0;
            world.pusherZ = initPz;
            world.prevPusherZ = initPz;

            // 1. Upper Pusher Shelf: 6 dense rows (~102 coins) riding on the shelf!
            //    At retracted PUSHER_MIN(112), they fill [12..108] so coins ALWAYS remain on the upper shelf
            //    and spill smoothly onto the lower bed whenever new coins land behind them!
            const shelfOffset = initPz - PUSHER_MIN;
            for (let row = 0; row < 6; row++) {
                const z = shelfOffset + 12 + row * 17.6 + (Math.random() - 0.5) * 1.6;
                for (let col = 0; col < 18; col++) {
                    const x = -166 + col * 19.4 + ((row % 2) * 9.5) + (Math.random() - 0.5) * 2.2;
                    if (Math.abs(x) > BOARD_HALF_W - COIN_R - 4) continue;
                    const kind = (row === 3 && (col === 5 || col === 12)) ? 'big' : 'normal';
                    world.coins.push(makeCoin(kind, x, z, true));
                }
            }

            // 2. Lower Main Bed: 10 dense rows (~170 coins) spanning right up to the front edge!
            for (let row = 0; row < 10; row++) {
                const z = 213 + row * 18.6 + (Math.random() - 0.5) * 1.8;
                for (let col = 0; col < 18; col++) {
                    const x = -166 + col * 19.4 + ((row % 2) * 9.5) + (Math.random() - 0.5) * 2.2;
                    if (Math.abs(x) > BOARD_HALF_W - COIN_R - 5) continue;
                    if (row === 9 && Math.random() < 0.28) continue;
                    const kind = ((row === 4 || row === 7) && (col === 4 || col === 13)) ? 'big' : 'normal';
                    world.coins.push(makeCoin(kind, x, z, false));
                }
            }

            // 3. Place 2 glowing Jackpot Orbs on the table (1 mid-lower bed, 1 on upper shelf!)
            world.coins.push(makeCoin('orb', -44, 326, false));
            world.coins.push(makeCoin('orb', 52, shelfOffset + 74, true));
        }

        // Restore saved table layout ONLY if matching TABLE_VERSION (auto-upgrades old v1 huge-coin tables!)
        if (savedState && Number(savedState.tableVersion) === TABLE_VERSION && Array.isArray(savedState.coins) && savedState.coins.length >= 40) {
            if (typeof savedState.pusherPhase === 'number') {
                world.pusherPhase = savedState.pusherPhase;
                const rw = (Math.sin(world.pusherPhase) + 1) * 0.5;
                const eased = rw * rw * (3 - 2 * rw);
                world.pusherZ = PUSHER_MIN + (PUSHER_MAX - PUSHER_MIN) * eased;
                world.prevPusherZ = world.pusherZ;
            }
            world.coins = savedState.coins.slice(0, MAX_TABLE_COINS).map((c) => {
                const mc = makeCoin(c.kind || 'normal', Number(c.x) || 0, Number(c.z) || 260, !!c.onShelf);
                mc.orbColorIdx = Number(c.orbColorIdx) || 0;
                return mc;
            });
            if (!world.coins.some((c) => c.kind === 'orb')) {
                world.coins.push(makeCoin('orb', 0, 300, false));
            }
        } else {
            seedInitialTable();
        }

        // =====================================================================
        // Helpers: Particles, Popups, Spawning Coins & Orbs
        // =====================================================================
        function spawnSparks(x, z, y, color, count) {
            if (world.particles.length > 140) world.particles.splice(0, 20);
            for (let i = 0; i < (count || 8); i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 45 + Math.random() * 115;
                world.particles.push({
                    x, z, y: y || 8,
                    vx: Math.cos(ang) * spd,
                    vz: Math.sin(ang) * spd * 0.4,
                    vy: 90 + Math.random() * 130,
                    size: 2.5 + Math.random() * 3.2,
                    color: color || '#fde047',
                    life: 0.45 + Math.random() * 0.3,
                    maxLife: 0.75
                });
            }
        }

        function spawnPopup(text, x, z, color, big) {
            if (world.popups.length > 18) world.popups.shift();
            world.popups.push({
                text, x, z, y: 26,
                color: color || '#fef08a',
                big: !!big,
                life: big ? 1.55 : 0.95,
                maxLife: big ? 1.55 : 0.95
            });
        }

        function dropPlayerCoin(targetX) {
            const tx = clamp(Number(targetX) || 0, -155, 155);
            world.aimX = tx;
            world.progressiveJP = Math.min(999, Math.round((world.progressiveJP + 0.5) * 10) / 10);
            world.dropping.push({
                kind: 'normal',
                x: tx + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 28,
                py: 0.0,
                vpy: 0.32,
                checked: false
            });
            if (window.MP_AUDIO) window.MP_AUDIO.playCoinDrop();
        }

        function queueShowerCoins(totalMedalCount, includeOrb) {
            // Convert large awards into a thrilling physical cascade of Gold + 5x Platinum medals!
            // If award is huge (> 120), drop 70 physical value onto pusher & award the excess directly!
            let remaining = Math.max(0, Math.floor(totalMedalCount || 0));
            let directInstant = 0;
            const maxPhysValue = 95;
            if (remaining > maxPhysValue) {
                directInstant = remaining - maxPhysValue;
                remaining = maxPhysValue;
            }
            if (directInstant > 0 && cb.onDirectBonus) {
                cb.onDirectBonus(directInstant);
                spawnPopup(`💰 JACKPOT直撃 +${directInstant}枚!!`, 0, 290, '#fde047', true);
                spawnSparks(0, 320, 20, '#fde047', 26);
            }
            while (remaining >= 5 && world.showerQueue.length < 48) {
                if (remaining >= 20 || Math.random() < 0.42) {
                    world.showerQueue.push('big');
                    remaining -= 5;
                } else {
                    world.showerQueue.push('normal');
                    remaining -= 1;
                }
            }
            while (remaining > 0 && world.showerQueue.length < 65) {
                world.showerQueue.push('normal');
                remaining--;
            }
            if (includeOrb) {
                world.showerQueue.unshift('orb');
            }
        }

        function spawnEntityOntoShelf(kind, x) {
            // Soft cap to keep 60fps silky smooth: gently nudge out oldest rear shelf coin if packed
            if (world.coins.length >= MAX_TABLE_COINS) {
                let dropIdx = -1;
                for (let i = 0; i < world.coins.length; i++) {
                    if (world.coins[i].kind === 'normal' && world.coins[i].onShelf) { dropIdx = i; break; }
                }
                if (dropIdx !== -1) world.coins.splice(dropIdx, 1);
            }
            const sx = clamp(x, -(BOARD_HALF_W - COIN_R - 6), BOARD_HALF_W - COIN_R - 6);
            const sz = 12 + Math.random() * 16;
            const c = makeCoin(kind, sx, sz, true);
            c.y = SHELF_H + 28;
            c.vy = -48;
            c.vz = 6 + Math.random() * 10;
            world.coins.push(c);
            if (kind === 'orb') {
                if (window.MP_AUDIO) window.MP_AUDIO.playOrbDrop();
                spawnPopup('🔮 JPオーブ出現!!', sx, sz + 20, '#e879f9', true);
            } else {
                if (window.MP_AUDIO) window.MP_AUDIO.playCoinDrop();
            }
        }

        // =====================================================================
        // Kinoko-baa (キノコ婆) Rampage -> Multiply -> Bash Coins -> Wilt -> Coins!
        // =====================================================================
        function spawnKinokoBaa(x, z, gen, initialShout) {
            if (world.kinokos.length >= MAX_KINOKOS) return null;
            const g = gen || 0;
            const kx = clamp(x !== undefined ? x : (Math.random() - 0.5) * 180, -140, 140);
            const kz = clamp(z !== undefined ? z : (world.pusherZ + 52 + Math.random() * 75), world.pusherZ + 32, FRONT_EDGE - 55);
            const shout = initialShout || KINOKO_SHOUTS[Math.floor(Math.random() * KINOKO_SHOUTS.length)];
            const kb = {
                id: nextId++,
                x: kx,
                z: kz,
                y: 44,
                vx: (Math.random() - 0.5) * 140,
                vz: 40 + Math.random() * 50,
                vy: -30,
                r: g === 0 ? 18 : 15,
                gen: g,
                state: 'rampage', // 'rampage' -> 'wilting'
                age: 0,
                maxRampage: 5.6 + Math.random() * 2.2,
                wiltDur: 1.55,
                wiltProg: 0,
                splitTimer: g < 2 ? (1.35 + Math.random() * 1.05) : 999,
                splitsLeft: g === 0 ? 2 : (g === 1 ? 1 : 0),
                dashTimer: 0.25 + Math.random() * 0.3,
                phase: Math.random() * Math.PI * 2,
                facing: Math.random() < 0.5 ? 1 : -1,
                shout,
                shoutTimer: 2.0
            };
            world.kinokos.push(kb);
            spawnSparks(kx, kz, 16, '#c084fc', 16);
            return kb;
        }

        function triggerKinokoInvasion(count, bannerMsg) {
            const cnt = Math.max(1, Math.min(3, count || 1));
            // Raise side guards so coins bashed by Kinoko-baa pour off the FRONT payout edge!
            world.guardTimer = Math.max(world.guardTimer, 14);
            world.jackpotBanner = bannerMsg || '🍄 キノコ婆 襲来!! 増殖して暴れ散らかすぞ!! 💢';
            world.jackpotBannerTimer = 3.0;
            if (window.MP_AUDIO) window.MP_AUDIO.playKinokoSpawn();
            for (let i = 0; i < cnt; i++) {
                const sx = cnt === 1 ? (Math.random() - 0.5) * 90 : (-90 + (i / (cnt - 1)) * 180);
                const sz = world.pusherZ + 55 + (i % 2) * 38;
                spawnKinokoBaa(sx, sz, 0, i === 0 ? 'そんなん知らんし！💢' : null);
            }
        }

        function stepKinokos(dt) {
            if (!world.kinokos.length) return;
            const minZ = world.pusherZ + 22;
            const maxZ = FRONT_EDGE - 26;
            const maxX = BOARD_HALF_W - 22;

            for (let i = world.kinokos.length - 1; i >= 0; i--) {
                const k = world.kinokos[i];
                k.age += dt;
                if (k.shoutTimer > 0) k.shoutTimer = Math.max(0, k.shoutTimer - dt);

                // Vertical hop gravity
                if (k.y > 0 || k.vy !== 0) {
                    k.vy -= 520 * dt;
                    k.y += k.vy * dt;
                    if (k.y <= 0) { k.y = 0; k.vy = 0; }
                }

                if (k.state === 'rampage') {
                    k.phase += dt * 16;

                    // 1. Multiply (増殖!) with purple spore cloud!
                    if (k.splitsLeft > 0 && world.kinokos.length < MAX_KINOKOS) {
                        k.splitTimer -= dt;
                        if (k.splitTimer <= 0) {
                            k.splitsLeft--;
                            k.splitTimer = 1.9 + Math.random() * 1.1;
                            const child = spawnKinokoBaa(
                                k.x + (Math.random() < 0.5 ? -28 : 28),
                                clamp(k.z + (Math.random() - 0.5) * 32, minZ + 8, maxZ - 10),
                                k.gen + 1,
                                '増殖したでぇ!!🍄'
                            );
                            if (child) {
                                child.y = 26;
                                child.vy = 135;
                                if (window.MP_AUDIO) window.MP_AUDIO.playKinokoSplit();
                                spawnPopup('🍄 増殖!!', child.x, child.z, '#e879f9', false);
                            }
                        }
                    }

                    // 2. Wild erratic lunging/stomping dashes across the lower coin bed!
                    k.dashTimer -= dt;
                    if (k.dashTimer <= 0) {
                        k.dashTimer = 0.42 + Math.random() * 0.48;
                        // Pick a random target spot biased toward mid/front coin clusters!
                        const tx = (Math.random() - 0.5) * (maxX * 1.85);
                        const tz = minZ + Math.random() * Math.max(20, (maxZ - minZ) * 0.92);
                        const dx = tx - k.x;
                        const dz = tz - k.z;
                        const d = Math.hypot(dx, dz) || 1;
                        const spd = 210 + Math.random() * 115;
                        k.vx = (dx / d) * spd;
                        k.vz = (dz / d) * spd;
                        k.vy = 115 + Math.random() * 55; // Angry stomping hop!
                        k.facing = k.vx >= 0 ? 1 : -1;
                        if (Math.random() < 0.55) {
                            k.shout = KINOKO_SHOUTS[Math.floor(Math.random() * KINOKO_SHOUTS.length)];
                            k.shoutTimer = 1.35;
                        }
                    }

                    // Move & bounce off side/front/pusher bounds
                    k.x += k.vx * dt;
                    k.z += k.vz * dt;
                    k.vx *= Math.pow(0.28, dt);
                    k.vz *= Math.pow(0.28, dt);
                    if (k.x < -maxX) { k.x = -maxX; k.vx = Math.abs(k.vx) * 0.8; k.facing = 1; }
                    if (k.x >  maxX) { k.x =  maxX; k.vx = -Math.abs(k.vx) * 0.8; k.facing = -1; }
                    if (k.z < minZ)  { k.z = minZ;  k.vz = Math.abs(k.vz) * 0.8 + 45; }
                    if (k.z > maxZ)  { k.z = maxZ;  k.vz = -Math.abs(k.vz) * 0.8 - 35; }

                    // Emit ambient toxic purple spores while rampaging
                    if (Math.random() < 0.22) {
                        spawnSparks(k.x, k.z, k.y + 16, '#c084fc', 1);
                    }

                    // 3. BASH & SCATTER COINS FORWARD! (暴れ散らかした分だけ手前へコインが押し出されて落ちる!)
                    let bashedAny = false;
                    for (let j = 0; j < world.coins.length; j++) {
                        const c = world.coins[j];
                        if (c.onShelf) continue;
                        const dx = c.x - k.x;
                        const dz = c.z - k.z;
                        const hitR = k.r + c.r + 12;
                        const d2 = dx * dx + dz * dz;
                        if (d2 >= hitR * hitR) continue;
                        const d = Math.sqrt(d2) || 0.01;
                        const nx = dx / d;
                        const nz = dz / d;
                        const overlap = hitR - d;

                        // Shove coin visibly forward (+z) and sideways so coins cascade off the front edge!
                        c.x += nx * overlap * 0.42;
                        c.z += Math.max(overlap * 0.45, nz * overlap * 0.65);
                        c.vx += nx * (95 + Math.random() * 65) * dt * 14;
                        c.vz += (140 + Math.max(0, nz) * 145) * dt * 14;
                        if (c.y <= 0.5 && Math.random() < 0.35) {
                            c.vy = 55 + Math.random() * 45;
                        }
                        bashedAny = true;
                    }
                    if (bashedAny && window.MP_AUDIO) window.MP_AUDIO.playKinokoBash();

                    // Transition to wilting after rampage duration!
                    if (k.age >= k.maxRampage) {
                        k.state = 'wilting';
                        k.wiltProg = 0;
                        k.vx *= 0.2;
                        k.vz *= 0.2;
                        k.shout = Math.random() < 0.5 ? 'ふにゃ〜…しおれた…' : 'もうあかんわ…💦';
                        k.shoutTimer = k.wiltDur;
                    }
                } else {
                    // WILTING PHASE -> shrinks/droops and turns into shiny coins!
                    k.wiltProg += dt / k.wiltDur;
                    k.x += k.vx * dt;
                    k.z += k.vz * dt;
                    k.vx *= 0.88;
                    k.vz *= 0.88;
                    if (k.z < minZ) k.z = minZ;

                    if (k.wiltProg >= 1.0) {
                        // POP into 4 coins (3 gold + 1 x5 platinum = 8 medals worth) right where she wilted!
                        const cx = k.x, cz = clamp(k.z, world.pusherZ + 20, FRONT_EDGE - 14);
                        world.kinokos.splice(i, 1);
                        if (window.MP_AUDIO) window.MP_AUDIO.playKinokoWiltCoin();
                        spawnSparks(cx, cz, 12, '#fde047', 18);
                        spawnPopup('🍄➔🪙 コイン化!!', cx, cz, '#fde047', false);

                        const drops = ['big', 'normal', 'normal', 'normal'];
                        drops.forEach((dk, idx) => {
                            if (world.coins.length >= MAX_TABLE_COINS) return;
                            const ang = (idx / drops.length) * Math.PI * 2 + Math.random() * 0.5;
                            const dist = idx === 0 ? 0 : 13;
                            const nc = makeCoin(
                                dk,
                                clamp(cx + Math.cos(ang) * dist, -(BOARD_HALF_W - 14), BOARD_HALF_W - 14),
                                clamp(cz + Math.sin(ang) * dist, world.pusherZ + 16, FRONT_EDGE - 6),
                                false
                            );
                            nc.y = 14 + idx * 4;
                            nc.vy = 75 + Math.random() * 45;
                            nc.vx = Math.cos(ang) * 35;
                            nc.vz = Math.abs(Math.sin(ang)) * 30 + 25;
                            world.coins.push(nc);
                        });
                    }
                }
            }
        }

        // =====================================================================
        // Slot Machine Logic (スロット・ジャック 3-Reel Engine)
        // =====================================================================
        function startNextSlotSpin() {
            const sl = world.slot;
            if (sl.state !== 'idle' || world.slotStock <= 0 || world.roulette.active) return;
            world.slotStock--;

            const isFever = world.feverTimer > 0;
            const winChance = isFever ? 0.56 : 0.36;
            const reachMissChance = 0.24;
            const roll = Math.random();

            let t0, t1, t2;
            let winSym = null;
            if (roll < winChance) {
                winSym = pickWeightedSymbol(isFever);
                const idx = SLOT_SYMBOLS.indexOf(winSym);
                t0 = idx; t1 = idx; t2 = idx;
            } else if (roll < winChance + reachMissChance) {
                // Exciting Reach (リーチ!) near-miss!
                const idx = Math.floor(Math.random() * SLOT_SYMBOLS.length);
                t0 = idx; t1 = idx;
                t2 = (idx + 1 + Math.floor(Math.random() * (SLOT_SYMBOLS.length - 1))) % SLOT_SYMBOLS.length;
            } else {
                t0 = Math.floor(Math.random() * SLOT_SYMBOLS.length);
                t1 = (t0 + 1 + Math.floor(Math.random() * (SLOT_SYMBOLS.length - 1))) % SLOT_SYMBOLS.length;
                t2 = Math.floor(Math.random() * SLOT_SYMBOLS.length);
            }

            sl.state = 'spinning';
            sl.targets = [t0, t1, t2];
            sl.stopped = [false, false, false];
            sl.isReach = (t0 === t1);
            sl.winSym = winSym;
            sl.timer = 0;
        }

        function stepSlot(dt) {
            const sl = world.slot;
            if (sl.bannerTimer > 0) sl.bannerTimer = Math.max(0, sl.bannerTimer - dt);

            if (sl.state === 'idle') {
                if (world.slotStock > 0 && !world.roulette.active) {
                    startNextSlotSpin();
                }
                return;
            }

            sl.timer += dt;
            if (sl.state === 'spinning') {
                const stopTimes = sl.isReach ? [0.36, 0.68, 1.36] : [0.34, 0.64, 0.94];
                for (let i = 0; i < 3; i++) {
                    if (!sl.stopped[i]) {
                        const speed = (i === 2 && sl.isReach && sl.timer > 1.1) ? 9.5 : 22.0;
                        sl.reelPos[i] = (sl.reelPos[i] + dt * speed) % SLOT_SYMBOLS.length;
                        sl.reels[i] = Math.floor(sl.reelPos[i]) % SLOT_SYMBOLS.length;
                        if (sl.timer >= stopTimes[i]) {
                            sl.stopped[i] = true;
                            sl.reels[i] = sl.targets[i];
                            sl.reelPos[i] = sl.targets[i];
                            if (window.MP_AUDIO) {
                                window.MP_AUDIO.playReelStop(i);
                                if (i === 1 && sl.isReach) {
                                    window.MP_AUDIO.playReach();
                                    sl.bannerText = '🔥 リーチ!!';
                                    sl.bannerTimer = 1.0;
                                }
                            }
                        }
                    }
                }

                if (sl.stopped[0] && sl.stopped[1] && sl.stopped[2]) {
                    if (sl.winSym) {
                        const sym = sl.winSym;
                        sl.state = 'win_flash';
                        sl.timer = 0;
                        sl.bannerText = `${sym.icon}${sym.icon}${sym.icon} ${sym.name}!! +${sym.payout}枚!`;
                        sl.bannerTimer = 2.6;

                        if (sym.guardSec > 0) {
                            world.guardTimer = Math.max(world.guardTimer, sym.guardSec);
                            if (window.MP_AUDIO) window.MP_AUDIO.playGuardUp();
                            spawnPopup(`🛡️ サイドガード ${sym.guardSec}秒!`, 0, 260, '#38bdf8', true);
                        }
                        if (sym.kinokoCnt && sym.kinokoCnt > 0) {
                            triggerKinokoInvasion(sym.kinokoCnt, '🍄🍄🍄 キノコ婆 襲来!! 増殖して大暴れ!! 💢');
                        } else if (sym.fever) {
                            world.feverTimer = Math.max(world.feverTimer, 22) + (world.feverTimer > 0 ? 10 : 0);
                            world.guardTimer = Math.max(world.guardTimer, 26);
                            world.jackpotBanner = '🔥 FEVER 777 突入!! メダル大放出!! 🔥';
                            world.jackpotBannerTimer = 3.2;
                            if (window.MP_AUDIO) window.MP_AUDIO.playJackpot();
                        } else {
                            if (window.MP_AUDIO) window.MP_AUDIO.playSlotWin(sym.payout >= 34);
                        }
                        queueShowerCoins(sym.payout, sym.dropOrb);
                        spawnSparks(0, 120, 30, sym.color, sym.fever ? 32 : 16);
                        if (cb.onSlotWin) cb.onSlotWin(sym);
                    } else {
                        sl.state = 'idle';
                    }
                }
            } else if (sl.state === 'win_flash') {
                if (sl.timer >= 0.85) {
                    sl.state = 'idle';
                }
            }
        }

        // =====================================================================
        // Jackpot Roulette Wheel (Triggered when an Orb drops off front edge!)
        // =====================================================================
        function triggerJackpotRoulette() {
            const rl = world.roulette;
            if (rl.active) {
                rl.orbQueue++;
                return;
            }
            rl.active = true;
            rl.angle = Math.random() * Math.PI * 2;
            rl.angVel = 19.0 + Math.random() * 5.0; // Snappy ~3.0s spin!
            rl.lastSegIdx = -1;
            rl.resultSeg = null;
            rl.settleTimer = 0;
            if (window.MP_AUDIO) window.MP_AUDIO.playReach();
            if (cb.onRouletteStart) cb.onRouletteStart();
        }

        function quickBrakeRoulette() {
            const rl = world.roulette;
            if (!rl.active) return;
            if (!rl.resultSeg) {
                rl.angVel = Math.min(rl.angVel, 3.2);
            } else {
                rl.settleTimer = Math.min(rl.settleTimer, 0.12);
            }
        }

        function stepRoulette(dt) {
            const rl = world.roulette;
            if (!rl.active) return;

            const segCount = ROULETTE_SEGMENTS.length;
            const segArc = (Math.PI * 2) / segCount;

            if (!rl.resultSeg) {
                rl.angle = (rl.angle + rl.angVel * dt) % (Math.PI * 2);
                // Crisp arcade deceleration (~2.8〜3.4s total spin!)
                const decel = rl.angVel > 8.0 ? 11.2 : (rl.angVel > 2.5 ? 6.0 : 2.7);
                rl.angVel = Math.max(0, rl.angVel - decel * dt);

                const normAng = ((-Math.PI * 0.5 - rl.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
                const segIdx = Math.floor(normAng / segArc) % segCount;
                if (segIdx !== rl.lastSegIdx) {
                    rl.lastSegIdx = segIdx;
                    if (window.MP_AUDIO) window.MP_AUDIO.playWheelTick(Math.min(1, rl.angVel / 20));
                }

                if (rl.angVel <= 0.02) {
                    rl.angVel = 0;
                    rl.resultSeg = ROULETTE_SEGMENTS[segIdx];
                    rl.settleTimer = 1.15;
                    resolveRoulettePrize(rl.resultSeg);
                }
            } else {
                rl.settleTimer -= dt;
                if (rl.settleTimer <= 0) {
                    rl.active = false;
                    rl.resultSeg = null;
                    if (cb.onRouletteEnd) cb.onRouletteEnd();
                    if (rl.orbQueue > 0) {
                        rl.orbQueue--;
                        triggerJackpotRoulette();
                    }
                }
            }
        }

        function resolveRoulettePrize(seg) {
            let awardedCoins = seg.coins || 0;
            if (seg.kind === 'kinoko') {
                const cnt = seg.kinokoCnt || 2;
                triggerKinokoInvasion(cnt, `🍄 ${seg.label}!! キノコ婆${cnt}体が場に出現＆増殖大暴れ!! 💢`);
                if (awardedCoins > 0) queueShowerCoins(awardedCoins, false);
            } else if (seg.kind === 'mega') {
                awardedCoins = Math.floor(world.progressiveJP);
                world.progressiveJP = 300; // Reset progressive JP base after hit!
                world.feverTimer = Math.max(world.feverTimer, 24);
                world.guardTimer = Math.max(world.guardTimer, 35);
                world.jackpotBanner = `🏆 MEGA JACKPOT!! +${awardedCoins}枚 大放出!! 🏆`;
                world.jackpotBannerTimer = 4.2;
                if (window.MP_AUDIO) window.MP_AUDIO.playJackpot();
                queueShowerCoins(awardedCoins, true);
            } else if (seg.kind === 'fever') {
                world.feverTimer = Math.max(world.feverTimer, 24);
                world.guardTimer = Math.max(world.guardTimer, 28);
                world.jackpotBanner = `🔥 FEVER 777!! +${awardedCoins}枚 ＆ 確変突入!! 🔥`;
                world.jackpotBannerTimer = 3.2;
                if (window.MP_AUDIO) window.MP_AUDIO.playJackpot();
                queueShowerCoins(awardedCoins, false);
            } else if (seg.kind === 'guard') {
                world.guardTimer = Math.max(world.guardTimer, 35);
                world.jackpotBanner = `🛡️ サイドガード35秒 ＋ ${awardedCoins}枚シャワー!!`;
                world.jackpotBannerTimer = 2.6;
                if (window.MP_AUDIO) window.MP_AUDIO.playSlotWin(true);
                queueShowerCoins(awardedCoins, false);
            } else if (seg.kind === 'orbs') {
                world.jackpotBanner = `🔮 JPオーブ×2 投下 ＋ ${awardedCoins}枚!!`;
                world.jackpotBannerTimer = 2.8;
                if (window.MP_AUDIO) window.MP_AUDIO.playSlotWin(true);
                queueShowerCoins(awardedCoins, true);
                world.showerQueue.unshift('orb');
            } else {
                world.jackpotBanner = `🎰 JPルーレット獲得!! +${awardedCoins}枚シャワー!!`;
                world.jackpotBannerTimer = 2.6;
                if (window.MP_AUDIO) window.MP_AUDIO.playSlotWin(awardedCoins >= 100);
                queueShowerCoins(awardedCoins, false);
            }
            if (cb.onRoulettePrize) cb.onRoulettePrize(seg, awardedCoins);
        }

        // =====================================================================
        // Main Physics Tick (60fps smooth 2.5D pusher + collision solver)
        // =====================================================================
        function step(dt) {
            const clampedDt = Math.min(0.04, Math.max(0.001, dt));
            world.time += clampedDt;

            if (world.checkerFlash > 0) world.checkerFlash = Math.max(0, world.checkerFlash - clampedDt * 2.4);
            if (world.slotTriggerFlash > 0) world.slotTriggerFlash = Math.max(0, world.slotTriggerFlash - clampedDt * 2.0);
            for (let i = world.triggerBeams.length - 1; i >= 0; i--) {
                world.triggerBeams[i].prog += clampedDt / world.triggerBeams[i].dur;
                if (world.triggerBeams[i].prog >= 1) world.triggerBeams.splice(i, 1);
            }
            if (world.jackpotBannerTimer > 0) world.jackpotBannerTimer = Math.max(0, world.jackpotBannerTimer - clampedDt);
            if (world.guardTimer > 0) world.guardTimer = Math.max(0, world.guardTimer - clampedDt);
            if (world.feverTimer > 0) {
                world.feverTimer = Math.max(0, world.feverTimer - clampedDt);
                world.feverFlash += clampedDt * 8;
            }

            // 1. Step Roulette if active (pause table drop briefly so player enjoys the spin!)
            if (world.roulette.active) {
                stepRoulette(clampedDt);
                stepParticlesAndPopups(clampedDt);
                return;
            }

            // 2. Step Slot Machine
            stepSlot(clampedDt);

            // 3. Step Bonus Coin Shower Dispenser
            if (world.showerQueue.length > 0) {
                world.showerTimer -= clampedDt;
                if (world.showerTimer <= 0) {
                    const kind = world.showerQueue.shift();
                    const dropX = (Math.random() - 0.5) * 265;
                    spawnEntityOntoShelf(kind, dropX);
                    world.showerTimer = kind === 'orb' ? 0.25 : 0.068;
                }
            }

            // 4. Reciprocating Pusher Shelf & Moving Checker Gate
            const pusherSpeed = world.feverTimer > 0 ? 1.85 : 1.48;
            world.pusherPhase += clampedDt * pusherSpeed;
            world.prevPusherZ = world.pusherZ;
            const rawWave = (Math.sin(world.pusherPhase) + 1) * 0.5;
            // Slight mechanical easing at ends like a real motorized crank pusher!
            const eased = rawWave * rawWave * (3 - 2 * rawWave);
            world.pusherZ = PUSHER_MIN + (PUSHER_MAX - PUSHER_MIN) * eased;
            const pusherDz = world.pusherZ - world.prevPusherZ;

            world.checkerX = Math.sin(world.time * 1.15) * 114;

            // 5. Step Dropping Coins on the Back Plinko Pinboard
            for (let i = world.dropping.length - 1; i >= 0; i--) {
                const dc = world.dropping[i];
                dc.vpy += clampedDt * 2.35;
                dc.py += dc.vpy * clampedDt;
                dc.x += dc.vx * clampedDt;
                dc.vx *= 0.985;

                // Bounce off side frame walls
                if (dc.x < -162) { dc.x = -162; dc.vx = Math.abs(dc.vx) * 0.7; }
                if (dc.x > 162)  { dc.x = 162;  dc.vx = -Math.abs(dc.vx) * 0.7; }

                // Bounce gently off brass plinko pins!
                for (let p = 0; p < PLINKO_PINS.length; p++) {
                    const pin = PLINKO_PINS[p];
                    const dx = dc.x - pin.x;
                    const dy = (dc.py - pin.py) * 145;
                    const dist = Math.hypot(dx, dy);
                    if (dist < 11.8 && dist > 0.01) {
                        const nx = dx / dist;
                        dc.vx = nx * (48 + Math.random() * 34) + (Math.random() - 0.5) * 18;
                        dc.x += nx * (11.8 - dist);
                        dc.vpy = Math.max(0.22, dc.vpy * 0.65);
                    }
                }

                // Pass through Moving CHANCE CHECKER near bottom of pinboard (py ≈ 0.86)!
                if (!dc.checked && dc.py >= 0.82) {
                    dc.checked = true;
                    if (Math.abs(dc.x - world.checkerX) <= world.checkerHalfW) {
                        world.checkerFlash = 1.0;
                        world.slotTriggerFlash = 1.0;
                        // Fire bright energy beam visibly linking Checker -> Slot Reels!
                        world.triggerBeams.push({ x: dc.x, prog: 0, dur: 0.42 });
                        if (window.MP_AUDIO) window.MP_AUDIO.playChecker();
                        spawnSparks(dc.x, 22, SHELF_H + 12, '#38bdf8', 14);
                        if (world.slotStock < MAX_STOCK) {
                            world.slotStock++;
                            spawnPopup('🎰 スロット回転!!', dc.x, 32, '#7dd3fc', true);
                        } else {
                            queueShowerCoins(3, false);
                            spawnPopup('✨ 保留MAX +3枚!', dc.x, 32, '#fde047', false);
                        }
                    }
                }

                // Land onto upper pusher shelf!
                if (dc.py >= 1.0) {
                    spawnEntityOntoShelf(dc.kind, dc.x);
                    world.dropping.splice(i, 1);
                }
            }

            // 6. Step Table Coins & Orbs (True Arcade Upper-Shelf Ride + Realistic Friction!)
            const guardActive = (world.guardTimer > 0 || world.feverTimer > 0);
            const list = world.coins;
            const shelfCoins = [];
            const lowerCoins = [];

            for (let i = 0; i < list.length; i++) {
                const c = list[i];

                if (c.onShelf) {
                    // ★本物のメダル落とし物理：上段のコインはプッシャー天板と一緒に1:1で前後移動！
                    // 後ろに新コインが落ちて固定バック壁（z = r + 2.5）に当たった分だけ、先端から下段へこぼれ落ちる！
                    c.z += pusherDz;
                    if (c.z < c.r + 2.5) {
                        c.z = c.r + 2.5;
                        c.vz = Math.max(0, c.vz);
                    }
                    // Tip over the shelf lip onto the lower bed (allows slight realistic overhang!)
                    if (c.z > world.pusherZ + c.r * 0.28) {
                        c.onShelf = false;
                        c.vz = Math.max(c.vz, 12);
                    }
                }

                // High realistic felt/metal friction so coins creep gradually instead of sliding off immediately!
                c.x += c.vx * clampedDt;
                c.z += c.vz * clampedDt;
                const friction = Math.pow(c.kind === 'orb' ? 0.02 : 0.0005, clampedDt);
                c.vx *= friction;
                c.vz *= friction;

                // Vertical height gravity onto current tier
                const floorY = c.onShelf ? SHELF_H : 0;
                if (c.y > floorY || c.vy !== 0) {
                    c.vy -= 480 * clampedDt;
                    c.y += c.vy * clampedDt;
                    if (c.y <= floorY) {
                        c.y = floorY;
                        if (Math.abs(c.vy) > 55) {
                            c.vy = -c.vy * 0.22;
                            if (c.kind === 'orb' && window.MP_AUDIO) window.MP_AUDIO.playOrbDrop();
                        } else {
                            c.vy = 0;
                        }
                    }
                }

                // Moving pusher front-face shoves lower-bed coins forward smoothly!
                if (!c.onShelf && c.z - c.r < world.pusherZ) {
                    c.z = world.pusherZ + c.r;
                    if (pusherDz > 0) {
                        c.vz = Math.max(c.vz, (pusherDz / clampedDt) * 0.16);
                    }
                }

                // Side boundaries (upper zone always walled; lower zone walled ONLY when Side Guard active!)
                if (c.z < GUTTER_Z || guardActive) {
                    const limitX = BOARD_HALF_W - c.r - 2;
                    if (c.x < -limitX) { c.x = -limitX; c.vx = Math.abs(c.vx) * 0.25; }
                    if (c.x > limitX)  { c.x = limitX;  c.vx = -Math.abs(c.vx) * 0.25; }
                }

                c.spin += (c.vz * 0.008 + c.vx * 0.004) * clampedDt;
                if (c.onShelf) shelfCoins.push(c); else lowerCoins.push(c);
            }

            // 7. Fast Sweep-and-Prune 8-Pass Rigid-Chain Collision Solver (60fps smooth for 300+ coins!)
            const solveTier = (arr, isShelf) => {
                const n = arr.length;
                if (n < 2) return;
                for (let iter = 0; iter < 8; iter++) {
                    arr.sort((a, b) => a.z - b.z);
                    for (let i = 0; i < n; i++) {
                        const a = arr[i];
                        const ar = a.r;
                        for (let j = i + 1; j < n; j++) {
                            const b = arr[j];
                            const dz = b.z - a.z;
                            if (dz > ar + b.r) break;
                            const dx = b.x - a.x;
                            const minD = (ar + b.r) * 0.99;
                            const d2 = dx * dx + dz * dz;
                            if (d2 >= minD * minD) continue;
                            let d = Math.sqrt(d2);
                            let nx, nz;
                            if (d < 0.001) {
                                nx = (Math.random() - 0.5) * 0.2;
                                nz = 1;
                                d = 0.001;
                            } else {
                                nx = dx / d;
                                nz = dz / d;
                            }
                            const pen = minD - d;
                            // Forward-biased rigid chain transmission (b is in front of a -> transmits pusher force cleanly!)
                            const wa = 0.28 / a.mass;
                            const wb = 0.72 / b.mass;
                            const wSum = wa + wb;
                            const corr = pen * 0.96;
                            a.x -= nx * corr * (wa / wSum);
                            a.z -= nz * corr * (wa / wSum);
                            b.x += nx * corr * (wb / wSum);
                            b.z += nz * corr * (wb / wSum);

                            if (!isShelf) {
                                if (a.z - ar < world.pusherZ) a.z = world.pusherZ + ar;
                                if (b.z - b.r < world.pusherZ) b.z = world.pusherZ + b.r;
                            } else {
                                if (a.z < ar + 2.5) a.z = ar + 2.5;
                                if (b.z < b.r + 2.5) b.z = b.r + 2.5;
                            }
                            if (a.z < GUTTER_Z || guardActive) a.x = clamp(a.x, -(BOARD_HALF_W - ar - 2), BOARD_HALF_W - ar - 2);
                            if (b.z < GUTTER_Z || guardActive) b.x = clamp(b.x, -(BOARD_HALF_W - b.r - 2), BOARD_HALF_W - b.r - 2);
                        }
                    }
                }
            };
            solveTier(shelfCoins, true);
            solveTier(lowerCoins, false);

            // Re-check upper shelf lip right after collision push so frontmost upper coins tumble cleanly!
            for (let i = 0; i < shelfCoins.length; i++) {
                const c = shelfCoins[i];
                if (c.z > world.pusherZ + c.r * 0.28) {
                    c.onShelf = false;
                    c.vz = Math.max(c.vz, 12);
                }
            }

            // 7B. Step Rampaging & Wilting Kinoko-baas on the Playfield!
            stepKinokos(clampedDt);

            // 8. Collect Coins & Orbs Falling Over the Front Edge OR Lost to Side Gutters!
            for (let i = list.length - 1; i >= 0; i--) {
                const c = list[i];
                if (c.z > FRONT_EDGE + c.r * 0.28) {
                    // WIN! Pushed over the front payout edge!
                    list.splice(i, 1);
                    world.falling.push({
                        kind: c.kind, x: c.x, z: c.z, y: c.y,
                        vx: c.vx * 0.3, vz: 55, vy: 20,
                        r: c.r, orbColorIdx: c.orbColorIdx, isWin: true, life: 0.55
                    });

                    if (c.kind === 'orb') {
                        spawnSparks(c.x, FRONT_EDGE, 10, '#e879f9', 26);
                        spawnPopup('🔮 JPチャレンジ!!', c.x, FRONT_EDGE - 12, '#f0abfc', true);
                        triggerJackpotRoulette();
                    } else {
                        const isBig = c.kind === 'big';
                        if (window.MP_AUDIO) window.MP_AUDIO.playCoinCollect(isBig);
                        spawnSparks(c.x, FRONT_EDGE, 6, isBig ? '#38bdf8' : '#fde047', isBig ? 14 : 6);
                        if (cb.onCoinCollected) cb.onCoinCollected(c.val, c.x, isBig);
                    }
                } else if (!guardActive && c.z >= GUTTER_Z && Math.abs(c.x) > BOARD_HALF_W - 1) {
                    // Slipped into side gutter (house loss)
                    list.splice(i, 1);
                    world.falling.push({
                        kind: c.kind, x: c.x, z: c.z, y: c.y,
                        vx: Math.sign(c.x) * 45, vz: 10, vy: -10,
                        r: c.r, orbColorIdx: c.orbColorIdx, isWin: false, life: 0.40
                    });
                    // If an orb fell into side gutter, immediately re-drop a fresh one onto shelf if 0 orbs remain!
                    if (c.kind === 'orb' && !list.some((o) => o.kind === 'orb')) {
                        world.showerQueue.push('orb');
                    }
                }
            }

            // Guarantee at least 1 Jackpot Orb stays on the playfield so there's always a thrilling goal!
            if (world.time > 2 && !list.some((o) => o.kind === 'orb') && !world.showerQueue.includes('orb')) {
                world.showerQueue.push('orb');
            }

            // 9. Step Visual Falling Coins, Sparks & Popups
            for (let i = world.falling.length - 1; i >= 0; i--) {
                const fc = world.falling[i];
                fc.vy -= 520 * clampedDt;
                fc.x += fc.vx * clampedDt;
                fc.z += fc.vz * clampedDt;
                fc.y += fc.vy * clampedDt;
                fc.life -= clampedDt;
                if (fc.life <= 0) world.falling.splice(i, 1);
            }

            stepParticlesAndPopups(clampedDt);
        }

        function stepParticlesAndPopups(dt) {
            for (let i = world.particles.length - 1; i >= 0; i--) {
                const p = world.particles[i];
                p.vy -= 360 * dt;
                p.x += p.vx * dt;
                p.z += p.vz * dt;
                p.y += p.vy * dt;
                p.life -= dt;
                if (p.life <= 0) world.particles.splice(i, 1);
            }
            for (let i = world.popups.length - 1; i >= 0; i--) {
                const pp = world.popups[i];
                pp.y += 42 * dt;
                pp.life -= dt;
                if (pp.life <= 0) world.popups.splice(i, 1);
            }
        }

        function exportSnapshot() {
            return {
                tableVersion: TABLE_VERSION,
                pusherPhase: world.pusherPhase,
                progressiveJP: world.progressiveJP,
                guardTimer: Math.round(world.guardTimer * 10) / 10,
                feverTimer: Math.round(world.feverTimer * 10) / 10,
                slotStock: world.slotStock,
                coins: world.coins.map((c) => ({
                    kind: c.kind,
                    x: Math.round(c.x * 10) / 10,
                    z: Math.round(c.z * 10) / 10,
                    onShelf: !!c.onShelf,
                    orbColorIdx: c.orbColorIdx || 0
                }))
            };
        }

        world.dropPlayerCoin = dropPlayerCoin;
        world.queueShowerCoins = queueShowerCoins;
        world.spawnPopup = spawnPopup;
        world.quickBrakeRoulette = quickBrakeRoulette;
        world.step = step;
        world.exportSnapshot = exportSnapshot;
        return world;
    }

    window.MP_PHYSICS = {
        BOARD_HALF_W,
        GUTTER_Z,
        FRONT_EDGE,
        PUSHER_MIN,
        PUSHER_MAX,
        SHELF_H,
        COIN_R,
        BIG_COIN_R,
        ORB_R,
        MAX_STOCK,
        SLOT_SYMBOLS,
        ROULETTE_SEGMENTS,
        PLINKO_PINS,
        createWorld
    };
})();
