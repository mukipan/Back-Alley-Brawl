'use strict';

// ============================================================================
// BACK ALLEY BRAWL - Lightweight Addon Character Plugin Registry
// 1 Character = 1 File (<script src="js/chars/xxx.js"></script>)
// No ES Modules (works directly over file:// without CORS errors)
// ============================================================================
(function (root) {
    const BUILTIN_IDS = new Set([
        'ryuji', 'takeshi', 'aiki', 'sayuri', 'hanako', 'keita',
        'ume', 'tyrant', 'gallo', 'incho',
        'gensan', 'baby', 'kraken', 'drskull', 'totonoi',
        'stretcher', 'bacteria', 'roentgen', 'traffic', 'slotjack',
        'pulserobo', 'phantom', 'doppel', 'gigapump', 'dragon',
        'chronos', 'vending', 'maou', 'venus', 'abyss', 'helios',
        'musashi', 'father', 'matron', 'smiledummy'
    ]);

    const TYPE_ALIAS_MAP = {
        striker: 'striker', '近接': 'striker', '近接ストライカー': 'striker', infighter: 'striker',
        weapon: 'weapon',   '武器': 'weapon', '長リーチ': 'weapon', '武器・長リーチ': 'weapon',
        tricky: 'tricky',   'トリッキー': 'tricky', 'ギミック': 'tricky', '召喚': 'tricky',
        boss: 'boss',       'ボス': 'boss', '巨大': 'boss', 'パワー': 'boss'
    };

    const MOVE_KEY_ALIAS = {
        light: 'light', weak: 'light', '弱': 'light',
        light2: 'light2', '弱2': 'light2',
        light3: 'light3', '弱3': 'light3',
        comboHeavy: 'comboHeavy', '弱弱強': 'comboHeavy',
        heavy: 'heavy', strong: 'heavy', '強': 'heavy',
        fwdHeavy: 'fwdHeavy', forwardHeavy: 'fwdHeavy', '前強': 'fwdHeavy', '前＋強': 'fwdHeavy', '前+強': 'fwdHeavy',
        lowLight: 'lowLight', downLight: 'lowLight', '下弱': 'lowLight', '下＋弱': 'lowLight', '下+弱': 'lowLight',
        lowHeavy: 'lowHeavy', downHeavy: 'lowHeavy', '下強': 'lowHeavy', '下＋強': 'lowHeavy', '下+強': 'lowHeavy',
        airLight: 'airLight', jumpLight: 'airLight', '空中弱': 'airLight',
        airHeavy: 'airHeavy', jumpHeavy: 'airHeavy', '空中強': 'airHeavy',
        wakeupAtk: 'wakeupAtk', wakeup: 'wakeupAtk', '起き上がり反撃': 'wakeupAtk',
        special: 'special', break: 'special', guardBreak: 'special', '崩': 'special', '崩し': 'special',
        super: 'super', ult: 'super', ultimate: 'super', '超必殺': 'super', '超': 'super'
    };

    const HIT_LEVEL_ALIAS = {
        high: 'high', '上': 'high', '上段': 'high', HIGH: 'high',
        mid: 'mid',   '中': 'mid',  '中段': 'mid',  MID: 'mid',
        low: 'low',   '下': 'low',  '下段': 'low',  LOW: 'low'
    };

    const _registered = Object.create(null);
    const _registeredOrder = [];
    let _addonEffects = [];

    function hexToRgba(hex, alpha) {
        if (typeof hex !== 'string') return `rgba(56, 189, 248, ${alpha})`;
        const clean = hex.trim().replace(/^#/, '');
        if (!/^[0-9a-fA-F]{3,6}$/.test(clean)) return `rgba(56, 189, 248, ${alpha})`;
        const full = clean.length === 3
            ? clean.split('').map(c => c + c).join('')
            : clean.slice(0, 6);
        const num = parseInt(full, 16);
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function pickTailwindTextClass(hex, explicitCls) {
        if (explicitCls && typeof explicitCls === 'string') return explicitCls;
        if (typeof hex !== 'string' || !hex.startsWith('#')) return 'text-sky-300';
        const clean = hex.replace('#', '');
        const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0');
        const num = parseInt(full.slice(0, 6), 16) || 0;
        const r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
        if (r > 210 && g > 170 && b < 110) return 'text-amber-300';
        if (r > 210 && g < 110 && b < 130) return 'text-rose-400';
        if (r > 190 && b > 190 && g < 140) return 'text-fuchsia-300';
        if (g > 190 && r < 140) return 'text-emerald-300';
        if (b > 200 && r > 140) return 'text-purple-300';
        return 'text-sky-300';
    }

    function normalizeType(rawType) {
        if (!rawType) return 'striker';
        const key = String(rawType).trim();
        if (TYPE_ALIAS_MAP[key]) return TYPE_ALIAS_MAP[key];
        if (TYPE_ALIAS_MAP[key.toLowerCase()]) return TYPE_ALIAS_MAP[key.toLowerCase()];
        if (key.includes('ボス') || key.includes('魔王') || key.includes('覚醒')) return 'boss';
        if (key.includes('トリッキー') || key.includes('ホラー') || key.includes('ギミック') || key.includes('召喚')) return 'tricky';
        if (key.includes('武器') || key.includes('リーチ')) return 'weapon';
        if (key.includes('近接') || key.includes('ストライカー')) return 'striker';
        return 'striker';
    }

    function normalizeSingleMove(raw, variantKey) {
        const src = (raw && typeof raw === 'object') ? raw : { name: String(raw || '') };
        const isBase = (variantKey === 'light' || variantKey === 'heavy' || variantKey === 'special' || variantKey === 'super');
        const defaultsByBase = {
            light:   { name: 'クイックジャブ', startup: 4, active: 6, recovery: 6,  damage: 54,  range: 165, lungeSpeed: 5.4, hitstun: 16, pushback: 9,  meterGain: 12, hitLevel: 'high' },
            heavy:   { name: 'ヘビーブロウ',   startup: 7, active: 9, recovery: 9,  damage: 118, range: 210, lungeSpeed: 6.8, hitstun: 22, pushback: 16, meterGain: 19, hitLevel: 'high' },
            special: { name: 'ガードブレイク', startup: 11, active: 11, recovery: 12, damage: 140, range: 235, lungeSpeed: 7.0, hitstun: 26, pushback: 18, meterGain: 25, hitLevel: 'mid', isGuardBreak: true, causesKnockdown: true },
            super:   { name: 'ファイナル奥義', startup: 5, active: 25, recovery: 12, damage: 305, range: 275, lungeSpeed: 9.0, hitstun: 36, pushback: 25, meterGain: 0,  hitLevel: 'mid', isSuper: true, causesKnockdown: true }
        };

        const rawAttr = src.attr || src.attribute || src.hitLevel || null;
        let hitLevel = rawAttr ? (HIT_LEVEL_ALIAS[rawAttr] || HIT_LEVEL_ALIAS[String(rawAttr).toLowerCase()] || null) : null;
        const isBreakAttr = rawAttr && (String(rawAttr).toUpperCase() === 'BREAK' || rawAttr === '崩' || rawAttr === '崩し');
        const isSuperAttr = rawAttr && (String(rawAttr).toUpperCase() === 'SUPER' || rawAttr === '超' || rawAttr === '超必殺');

        if (isBase) {
            const d = defaultsByBase[variantKey];
            const startup = Math.max(1, Math.round(Number(src.startup !== undefined ? src.startup : d.startup)));
            const activeLen = (src.active !== undefined || src.activeLen !== undefined)
                ? Math.max(1, Math.round(Number(src.active !== undefined ? src.active : src.activeLen)))
                : null;
            const activeEnd = src.activeEnd !== undefined
                ? Math.max(startup, Math.round(Number(src.activeEnd)))
                : (activeLen !== null ? (startup + activeLen - 1) : (startup + d.active - 1));
            const recovery = src.recovery !== undefined
                ? Math.max(2, Math.round(Number(src.recovery)))
                : null;
            const totalFrames = src.totalFrames !== undefined
                ? Math.max(activeEnd + 2, Math.round(Number(src.totalFrames)))
                : (activeEnd + (recovery !== null ? recovery : d.recovery));

            const out = Object.assign({}, src, {
                name: src.name || d.name,
                cmd: src.cmd || null,
                startup,
                activeEnd,
                totalFrames,
                damage: Math.max(1, Math.round(Number(src.damage !== undefined ? src.damage : d.damage))),
                range: Math.max(20, Math.round(Number(src.range !== undefined ? src.range : (src.hitbox && src.hitbox.range) || d.range))),
                hitY: Number((src.hitY !== undefined ? src.hitY : (src.hitbox && src.hitbox.hitY)) || 0) || 0,
                lungeSpeed: Number(src.lungeSpeed !== undefined ? src.lungeSpeed : d.lungeSpeed),
                hitstun: Math.max(6, Math.round(Number(src.hitstun !== undefined ? src.hitstun : d.hitstun))),
                pushback: Math.max(2, Math.round(Number(src.pushback !== undefined ? src.pushback : d.pushback))),
                meterGain: Number(src.meterGain !== undefined ? src.meterGain : d.meterGain),
                hitLevel: hitLevel || d.hitLevel,
                isGuardBreak: !!(src.isGuardBreak || isBreakAttr || d.isGuardBreak),
                isSuper: !!(src.isSuper || isSuperAttr || d.isSuper),
                causesKnockdown: (src.causesKnockdown !== undefined)
                    ? !!src.causesKnockdown
                    : (src.knockdown !== undefined ? !!src.knockdown : !!d.causesKnockdown),
                suppressMeleeHit: !!src.suppressMeleeHit
            });
            return out;
        }

        // Derived variant override (lowHeavy, fwdHeavy, comboHeavy, light2, light3, lowLight, airLight, airHeavy, wakeupAtk)
        const vOut = Object.assign({}, src);
        if (src.name) vOut.name = String(src.name);
        if (src.cmd) vOut.cmd = String(src.cmd);
        if (hitLevel) vOut.hitLevel = hitLevel;
        if (src.knockdown !== undefined && vOut.causesKnockdown === undefined) {
            vOut.causesKnockdown = !!src.knockdown;
        }
        if (src.damage !== undefined) vOut.damageOverride = Math.max(1, Math.round(Number(src.damage)));
        if (src.range !== undefined || (src.hitbox && src.hitbox.range !== undefined)) {
            vOut.rangeOverride = Math.max(20, Math.round(Number(src.range !== undefined ? src.range : src.hitbox.range)));
        }
        if (src.hitY !== undefined || (src.hitbox && src.hitbox.hitY !== undefined)) {
            vOut.hitY = Number(src.hitY !== undefined ? src.hitY : src.hitbox.hitY) || 0;
        }
        if (src.lungeSpeed !== undefined) vOut.lungeOverride = Number(src.lungeSpeed);
        if (src.startup !== undefined) vOut.startupOverride = Math.max(2, Math.round(Number(src.startup)));
        if (src.active !== undefined && vOut.activeLen === undefined) {
            vOut.activeLen = Math.max(1, Math.round(Number(src.active)));
        } else if (src.startup !== undefined && src.activeEnd !== undefined && vOut.activeLen === undefined) {
            vOut.activeLen = Math.max(1, Math.round(Number(src.activeEnd) - Number(src.startup) + 1));
        }
        if (src.recovery !== undefined) {
            vOut.recoveryOverride = Math.max(3, Math.round(Number(src.recovery)));
        } else if (src.totalFrames !== undefined && src.activeEnd !== undefined) {
            vOut.recoveryOverride = Math.max(3, Math.round(Number(src.totalFrames) - Number(src.activeEnd)));
        }
        if (src.hitstun !== undefined) vOut.hitstunOverride = Math.max(6, Math.round(Number(src.hitstun)));
        if (src.pushback !== undefined) vOut.pushbackOverride = Math.max(2, Math.round(Number(src.pushback)));
        vOut.suppressMeleeHit = !!src.suppressMeleeHit;
        return vOut;
    }

    function normalizeDefinition(def) {
        if (!def || typeof def !== 'object') {
            throw new Error('BABCharRegistry.register: def object is required');
        }
        const id = String(def.id || '').trim();
        if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
            throw new Error(`BABCharRegistry.register: invalid id "${id}"`);
        }
        if (BUILTIN_IDS.has(id) && !def.allowOverrideBuiltin) {
            throw new Error(`BABCharRegistry.register: "${id}" is a protected built-in character ID`);
        }
        const name = String(def.name || id).trim();
        const rawTypeLabel = String(def.type || def.archetype || '').trim();
        const type = normalizeType(rawTypeLabel);
        const color = String(def.color || '#38bdf8').trim();
        const subColor = String(def.subColor || '#fde047').trim();
        const title = String(def.title || def.role || '⚡ 新参戦').trim();
        const unlockedByDefault = (def.unlockedByDefault !== undefined) ? !!def.unlockedByDefault : true;

        const rawStats = (def.stats && typeof def.stats === 'object') ? def.stats : {};
        const stats = {
            hp: Math.max(100, Math.round(Number(rawStats.hp !== undefined ? rawStats.hp : (rawStats.maxHp || 1050)))),
            atk: Number(rawStats.atk !== undefined ? rawStats.atk : (rawStats.atkMult || 1.05)),
            speed: Number(rawStats.speed !== undefined ? rawStats.speed : (rawStats.walkSpeed || 6.4)),
            cpuSpeed: Number(rawStats.cpuSpeed !== undefined ? rawStats.cpuSpeed : ((Number(rawStats.speed || 6.4)) * 0.88)),
            mtr: Number(rawStats.mtr !== undefined ? rawStats.mtr : (rawStats.mtrMult || 1.0)),
            jumpVy: Number(rawStats.jumpVy !== undefined ? rawStats.jumpVy : -17.2),
            hpStep: Math.max(10, Math.round(Number(rawStats.hpStep || 70))),
            atkStep: Math.max(1, Math.round(Number(rawStats.atkStep || 7))),
            mtrStep: Math.max(1, Math.round(Number(rawStats.mtrStep || 8))),
            isGiant: !!rawStats.isGiant
        };

        const rawMoves = (def.moves && typeof def.moves === 'object') ? def.moves : {};
        const baseMoves = {
            light: normalizeSingleMove(rawMoves.light || rawMoves['弱'], 'light'),
            heavy: normalizeSingleMove(rawMoves.heavy || rawMoves['強'], 'heavy'),
            special: normalizeSingleMove(rawMoves.special || rawMoves.break || rawMoves['崩'], 'special'),
            super: normalizeSingleMove(rawMoves.super || rawMoves.ult || rawMoves['超必殺'], 'super')
        };

        const variantMoves = {};
        const cmdOverrides = {};
        Object.keys(rawMoves).forEach(k => {
            const canonical = MOVE_KEY_ALIAS[k];
            if (!canonical) return;
            const norm = normalizeSingleMove(rawMoves[k], canonical);
            if (norm.cmd) cmdOverrides[canonical] = norm.cmd;
            if (canonical === 'light' || canonical === 'heavy' || canonical === 'special' || canonical === 'super') {
                baseMoves[canonical] = norm;
            } else {
                variantMoves[canonical] = norm;
            }
        });

        const desc = String(
            def.desc ||
            `${baseMoves.heavy.name.slice(0, 6)}・${baseMoves.special.name.slice(0, 6)}`
        ).trim();

        return {
            id,
            name,
            title,
            type,
            rawTypeLabel,
            color,
            subColor,
            cardColorClass: pickTailwindTextClass(color, def.cardColorClass),
            desc,
            summary: String(def.summary || def.passiveDesc || '').trim(),
            unlockedByDefault,
            unlockTag: String(def.unlockTag || '').trim(),
            unlockHint: String(def.unlockHint || '🔑解放暗号で出現'),
            rumorHint: String(def.rumorHint || '').trim(),
            stats,
            baseMoves,
            variantMoves,
            cmdOverrides,
            buttonLabels: {
                light: String((def.buttonLabels && def.buttonLabels.light) || baseMoves.light.buttonLabel || baseMoves.light.name).slice(0, 14),
                heavy: String((def.buttonLabels && def.buttonLabels.heavy) || baseMoves.heavy.buttonLabel || baseMoves.heavy.name).slice(0, 14),
                special: String((def.buttonLabels && def.buttonLabels.special) || baseMoves.special.buttonLabel || baseMoves.special.name).slice(0, 14)
            },
            headRx: Number(def.headRx || 19),
            headRy: Number(def.headRy || 23),
            headAnchorX: Number(def.headAnchorX !== undefined ? def.headAnchorX : 2),
            headAnchorY: Number(def.headAnchorY !== undefined ? def.headAnchorY : -138),
            portraitScale: Number(def.portraitScale || 0.62),
            portraitOffsetX: Number(def.portraitOffsetX !== undefined ? def.portraitOffsetX : 0),
            autoAttachFace: def.autoAttachFace !== false,
            drawBody: typeof def.drawBody === 'function' ? def.drawBody : null,
            drawFace: typeof def.drawFace === 'function' ? def.drawFace : null,
            drawEffect: typeof def.drawEffect === 'function' ? def.drawEffect : null,
            onAttack: typeof def.onAttack === 'function' ? def.onAttack : null,
            onHit: typeof def.onHit === 'function' ? def.onHit : null,
            onDamaged: typeof def.onDamaged === 'function' ? def.onDamaged : null,
            onUpdate: typeof def.onUpdate === 'function' ? def.onUpdate : null,
            onReset: typeof def.onReset === 'function' ? def.onReset : null,
            raw: def
        };
    }

    // ------------------------------------------------------------------------
    // Safe Default 2D Face & Body Fallbacks (Single-Draw Guarantee)
    // ------------------------------------------------------------------------
    function drawDefaultAddonFace(ctx, headInfo, faceState, fighter, normDef) {
        const hx = headInfo.headX || 0;
        const hy = headInfo.headY !== undefined ? headInfo.headY : -26;
        const rx = headInfo.headRx || 19;
        const ry = headInfo.headRy || 23;
        const isHurt = (faceState === 'hit' || faceState === 'heavyHit' || faceState === 'down' || faceState === 'ko');
        const isAtk = (faceState === 'attack' || faceState === 'special' || faceState === 'win');

        // Neck
        ctx.fillStyle = '#d6a17c';
        ctx.strokeStyle = '#6c422a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(hx - 7.5, hy + ry - 3, 15, 16, 3);
        ctx.fill();
        ctx.stroke();

        // Back hair
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.ellipse(hx - 1, hy - 3, rx + 2.5, ry + 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Face contour
        ctx.fillStyle = '#f1c39f';
        ctx.strokeStyle = '#6c422a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(hx + 1, hy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Headband / Hair accent in character theme color
        ctx.fillStyle = normDef.color;
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(hx - rx - 0.5, hy - ry * 0.62, rx * 2 + 2, 7.5, 3);
        ctx.fill();
        ctx.stroke();

        // Spiky front hair
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.moveTo(hx - rx, hy - ry * 0.55);
        ctx.quadraticCurveTo(hx, hy - ry - 9, hx + rx + 1, hy - ry * 0.52);
        ctx.lineTo(hx + rx * 0.55, hy - ry * 0.42);
        ctx.lineTo(hx + 2, hy - ry * 0.72);
        ctx.lineTo(hx - rx * 0.45, hy - ry * 0.40);
        ctx.closePath();
        ctx.fill();

        // Eyes (single-pass)
        const eyeY = hy - 1.5;
        const eyeXs = [hx - 5.2, hx + 7.2];
        for (let i = 0; i < eyeXs.length; i++) {
            const ex = eyeXs[i];
            if (faceState === 'ko') {
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 1.9;
                ctx.beginPath();
                ctx.moveTo(ex - 2.6, eyeY - 2.2); ctx.lineTo(ex + 2.6, eyeY + 2.2);
                ctx.moveTo(ex + 2.6, eyeY - 2.2); ctx.lineTo(ex - 2.6, eyeY + 2.2);
                ctx.stroke();
            } else if (isHurt) {
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(ex - 3.2, eyeY - 1.2);
                ctx.lineTo(ex + 2.8, eyeY + 0.4);
                ctx.lineTo(ex - 3.2, eyeY + 2.0);
                ctx.stroke();
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#18181b';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.ellipse(ex, eyeY, 3.6, isAtk ? 3.1 : 2.6, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = normDef.color;
                ctx.beginPath();
                ctx.arc(ex + 0.6, eyeY, 1.7, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(ex + 0.1, eyeY - 0.6, 0.65, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Nose
        ctx.strokeStyle = '#8b5a3c';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(hx + 2.2, eyeY + 2.5);
        ctx.lineTo(hx + 4.0, eyeY + 7.5);
        ctx.lineTo(hx + 1.8, eyeY + 8.2);
        ctx.stroke();

        // Mouth (single-pass)
        const my = hy + 11.5;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.7;
        if (isHurt || isAtk) {
            ctx.fillStyle = isHurt ? '#7f1d1d' : '#991b1b';
            ctx.beginPath();
            ctx.ellipse(hx + 2.2, my, 4.4, isHurt ? 3.4 : 2.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(hx - 2.0, my);
            ctx.quadraticCurveTo(hx + 2.5, my + (faceState === 'win' ? 2.6 : 0.8), hx + 6.8, my - 0.6);
            ctx.stroke();
        }

        if (headInfo.isLowHp && faceState !== 'ko' && typeof drawTempleSweatDrop === 'function') {
            drawTempleSweatDrop(ctx, hx - rx + 3, hy - 6, 0.9);
        }
    }

    function drawDefaultAddonBody(ctx, fighter, state, normDef) {
        const t = state.animTime || 0;
        const st = state.pose;
        const breath = Math.sin(t * 0.1) * 2.0;

        let hipX = 0;
        let hipY = -90 + breath * 0.4;
        let torsoLean = 0.05;
        let lFootX = -18, lFootY = -6;
        let rFootX = 20,  rFootY = -6;
        let lHandX = -16, lHandY = -132 + breath;
        let rHandX = 26,  rHandY = -136 + breath;

        if (st === 'walk') {
            const cyc = t * 0.28;
            lFootX = -16 + Math.sin(cyc) * 22;
            rFootX = 18 - Math.sin(cyc) * 22;
            lFootY = -6 - Math.max(0, Math.cos(cyc)) * 8;
            rFootY = -6 - Math.max(0, -Math.cos(cyc)) * 8;
            lHandX = -14 - Math.sin(cyc) * 14;
            rHandX = 24 + Math.sin(cyc) * 14;
        } else if (st === 'crouch') {
            hipY = -64;
            torsoLean = 0.18;
            lHandX = 12; lHandY = -104;
            rHandX = 26; rHandY = -108;
        } else if (st === 'ko') {
            ctx.translate(0, -18);
            ctx.rotate(-Math.PI / 2);
            ctx.translate(0, 88);
        } else if (st === 'hit' || st === 'dizzy') {
            torsoLean = -0.24;
            hipX = -6;
            lHandX = -26; lHandY = -140;
            rHandX = 14;  rHandY = -144;
        } else if (st === 'attack') {
            const f = state.attackFrame || 0;
            const vr = state.attackVariant || state.attackType || 'light';
            const ext = (f >= 3 && f <= 16) ? 1 : 0.3;
            if (vr === 'lowHeavy' || vr === 'lowLight') {
                hipY = -64;
                torsoLean = 0.25;
                rFootX = 24 + ext * 54;
                rFootY = -8;
            } else if (vr === 'comboHeavy' || vr === 'light3') {
                torsoLean = -0.15 * ext;
                rFootX = 24 + ext * 60;
                rFootY = -88 * ext - 10;
            } else {
                torsoLean = 0.24 * ext;
                rHandX = 28 + ext * 58;
                rHandY = -138;
                lHandX = 6;
                lHandY = -130;
            }
        }

        const cosT = Math.cos(torsoLean);
        const sinT = Math.sin(torsoLean);
        const shX = hipX + sinT * 58;
        const shY = hipY - cosT * 58;

        const drawLimbSeg = (x1, y1, x2, y2, w1, w2, col) => {
            if (typeof drawRoundedLimb === 'function') {
                drawRoundedLimb(ctx, x1, y1, x2, y2, w1, w2, col, '#09090b');
            } else {
                ctx.strokeStyle = col;
                ctx.lineWidth = w1;
                ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
            }
        };

        const calcJoint = (x1, y1, x2, y2, l1, l2, dir, kind) => {
            if (typeof solveIK === 'function') return solveIK(x1, y1, x2, y2, l1, l2, dir, kind);
            return { jx: (x1 + x2) * 0.5, jy: (y1 + y2) * 0.5 };
        };

        // Back arm
        const lElb = calcJoint(shX - 13, shY + 4, lHandX, lHandY, 31, 31, 1, 'arm');
        drawLimbSeg(shX - 13, shY + 4, lElb.jx, lElb.jy, 10, 8.5, '#1e293b');
        drawLimbSeg(lElb.jx, lElb.jy, lHandX, lHandY, 8.5, 7, '#d6a17c');

        // Legs + boots (grounded at y = 0)
        const lKnee = calcJoint(hipX - 9, hipY, lFootX, lFootY, 45, 44, 1, 'leg');
        const rKnee = calcJoint(hipX + 9, hipY, rFootX, rFootY, 45, 44, 1, 'leg');
        drawLimbSeg(hipX - 9, hipY, lKnee.jx, lKnee.jy, 12.5, 9.8, '#0f172a');
        drawLimbSeg(lKnee.jx, lKnee.jy, lFootX, lFootY, 9.8, 7.5, '#0f172a');
        drawLimbSeg(hipX + 9, hipY, rKnee.jx, rKnee.jy, 12.5, 9.8, '#1e293b');
        drawLimbSeg(rKnee.jx, rKnee.jy, rFootX, rFootY, 9.8, 7.5, '#1e293b');

        [ [lFootX, lFootY], [rFootX, rFootY] ].forEach(ft => {
            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = normDef.color;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(ft[0] - 9, ft[1] - 4, 25, 10, 3.5);
            ctx.fill();
            ctx.stroke();
        });

        // Torso + Head (single-pass face attachment)
        ctx.save();
        ctx.translate(hipX, hipY);
        ctx.rotate(torsoLean);

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-20, -64);
        ctx.quadraticCurveTo(0, -70, 20, -64);
        ctx.lineTo(16, -2);
        ctx.lineTo(-16, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Theme trim stripe
        ctx.fillStyle = normDef.color;
        ctx.fillRect(-4, -64, 8, 60);

        state.drawFace(ctx, { x: 2, y: -70, scale: 0.98 });
        ctx.restore();

        // Front arm + glove
        const rElb = calcJoint(shX + 13, shY + 4, rHandX, rHandY, 31, 31, 1, 'arm');
        drawLimbSeg(shX + 13, shY + 4, rElb.jx, rElb.jy, 10.5, 8.8, '#334155');
        drawLimbSeg(rElb.jx, rElb.jy, rHandX, rHandY, 8.8, 7.2, '#f1c39f');
        ctx.fillStyle = normDef.color;
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(rHandX, rHandY, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    // ------------------------------------------------------------------------
    // Battle Context & Effect/Projectile Engine
    // ------------------------------------------------------------------------
    function createBattleContext(fighter, opponent, extra) {
        const normDef = fighter ? _registered[fighter.id] : null;
        return Object.assign({
            fighter,
            opponent,
            gameState: typeof gameState !== 'undefined' ? gameState : 'playing',
            GROUND_Y: typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456,
            STAGE_LEFT: typeof STAGE_LEFT !== 'undefined' ? STAGE_LEFT : 65,
            STAGE_RIGHT: typeof STAGE_RIGHT !== 'undefined' ? STAGE_RIGHT : 835,
            V_WIDTH: typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900,
            V_HEIGHT: typeof V_HEIGHT !== 'undefined' ? V_HEIGHT : 520,
            sfx: typeof sfx !== 'undefined' ? sfx : null,

            spawnEffect(opts) {
                const o = Object.assign({}, opts || {});
                if (_addonEffects.length >= 48) _addonEffects.shift();
                const fx = {
                    charId: o.charId || (fighter && fighter.id) || '',
                    owner: o.owner || fighter || null,
                    target: o.target || opponent || null,
                    kind: o.kind || 'custom',
                    x: o.x !== undefined ? o.x : (fighter ? fighter.x + (fighter.facing || 1) * 44 : 450),
                    y: o.y !== undefined ? o.y : (fighter ? fighter.y - 110 : 340),
                    vx: Number(o.vx || 0),
                    vy: Number(o.vy || 0),
                    gravity: Number(o.gravity || 0),
                    facing: o.facing !== undefined ? o.facing : ((fighter && fighter.facing) || 1),
                    frame: 0,
                    delayFrames: Math.max(0, Math.round(Number(o.delayFrames || 0))),
                    life: Math.max(1, Math.round(Number(o.life || o.maxFrames || 30))),
                    maxLife: Math.max(1, Math.round(Number(o.maxLife || o.life || o.maxFrames || 30))),
                    color: o.color || (normDef && normDef.color) || '#38bdf8',
                    subColor: o.subColor || (normDef && normDef.subColor) || '#fde047',
                    radius: Number(o.radius || 22),
                    worldSpace: !!o.worldSpace,
                    isProjectile: !!o.isProjectile,
                    hasHit: false,
                    hitbox: o.hitbox || null,
                    move: o.move || null,
                    onUpdate: typeof o.onUpdate === 'function' ? o.onUpdate : null,
                    onHit: typeof o.onHit === 'function' ? o.onHit : null,
                    data: o.data || {}
                };
                _addonEffects.push(fx);
                return fx;
            },

            spawnProjectile(opts) {
                const o = Object.assign({}, opts || {});
                const f = o.owner || fighter;
                const dir = o.facing !== undefined ? o.facing : ((f && f.facing) || 1);
                const baseMove = o.move || (extra && extra.move) || {
                    name: o.name || '飛び道具',
                    damage: o.damage !== undefined ? o.damage : 90,
                    hitstun: o.hitstun || 20,
                    pushback: o.pushback || 14,
                    meterGain: o.meterGain !== undefined ? o.meterGain : 15,
                    hitLevel: o.hitLevel || 'high',
                    isGuardBreak: !!o.isGuardBreak,
                    isSuper: !!o.isSuper,
                    causesKnockdown: !!o.causesKnockdown
                };
                const projMove = Object.assign({}, baseMove, {
                    damage: o.damage !== undefined ? o.damage : baseMove.damage,
                    hitLevel: o.hitLevel || baseMove.hitLevel || 'high',
                    isGuardBreak: o.isGuardBreak !== undefined ? !!o.isGuardBreak : !!baseMove.isGuardBreak,
                    causesKnockdown: o.causesKnockdown !== undefined ? !!o.causesKnockdown : !!baseMove.causesKnockdown
                });
                return this.spawnEffect(Object.assign({}, o, {
                    kind: o.kind || 'projectile',
                    isProjectile: true,
                    facing: dir,
                    vx: o.vx !== undefined ? o.vx : dir * Number(o.speed || 11.5),
                    vy: Number(o.vy || 0),
                    life: o.life || 55,
                    hitbox: o.hitbox || { rx: Number(o.radius || 36), ry: Number(o.hitHeight || 110) },
                    move: projMove
                }));
            },

            spawnCallout(text, x, y, color) {
                if (typeof spawnCallout === 'function') {
                    const cx = x !== undefined ? x : (fighter ? fighter.x : 450);
                    const cy = y !== undefined ? y : (fighter ? fighter.y - 175 : 260);
                    spawnCallout(text, cx, cy, color || (normDef && normDef.color) || '#fde047');
                }
            },

            spawnHitSparks(x, y, color, count) {
                if (typeof spawnHitSparks === 'function') {
                    spawnHitSparks(x, y, color || (normDef && normDef.color) || '#38bdf8', count || 16);
                }
            },

            spawnImpactRing(x, y, color, subColor, maxR, lineWidth, life) {
                if (typeof spawnImpactRing === 'function') {
                    spawnImpactRing(
                        x, y,
                        color || (normDef && normDef.color) || '#38bdf8',
                        subColor || (normDef && normDef.subColor) || '#ffffff',
                        maxR || 95, lineWidth || 5, life || 14
                    );
                }
            },

            pushParticle(p) {
                if (typeof pushParticle === 'function' && p) pushParticle(p);
            },

            shakeScreen(frames, mag) {
                if (typeof shakeTime !== 'undefined') shakeTime = Math.max(shakeTime, frames || 8);
                if (typeof shakeMag !== 'undefined') shakeMag = Math.max(shakeMag, mag || 8);
            },

            flashScreen(color, frames) {
                if (typeof triggerScreenFlash === 'function') triggerScreenFlash(color || '#ffffff', frames || 6);
            },

            restrainOpponent(target, frames, label) {
                const t = target || opponent;
                if (!t || t.hp <= 0 || t.id === 'matron' || t.isDown) return false;
                t.freezeTimer = Math.max(t.freezeTimer || 0, Math.max(1, Math.round(frames || 60)));
                t.freezeMashable = false;
                t.freezeSource = (fighter && fighter.id) || 'restrain';
                t.freezeMashShake = 0;
                t.vx = 0;
                t.guardHold = false;
                if (label && typeof spawnCallout === 'function') {
                    spawnCallout(label, t.x, t.y - 185, (normDef && normDef.color) || '#38bdf8');
                }
                return true;
            },

            heal(target, amount) {
                const t = target || fighter;
                if (!t || t.hp <= 0) return 0;
                const before = t.hp;
                t.hp = Math.min(t.maxHp, t.hp + Math.max(0, Number(amount || 0)));
                t.displayHp = Math.max(t.displayHp || t.hp, t.hp);
                return t.hp - before;
            },

            resolveHit(target, moveObj) {
                const t = target || opponent;
                if (!fighter || !t || typeof resolveHit !== 'function') return false;
                resolveHit(fighter, t, moveObj || (extra && extra.move) || fighter.getCurrentMove());
                return true;
            }
        }, extra || {});
    }

    // ------------------------------------------------------------------------
    // Sync into Engine Tables & UI
    // ------------------------------------------------------------------------
    function ensureDragonBeforeMaouInLadders() {
        if (typeof CHALLENGE_LADDER !== 'undefined' && Array.isArray(CHALLENGE_LADDER)) {
            const dIdx = CHALLENGE_LADDER.indexOf('dragon');
            const mIdx = CHALLENGE_LADDER.indexOf('maou');
            if (dIdx !== -1 && mIdx !== -1 && dIdx !== mIdx - 1) {
                CHALLENGE_LADDER.splice(dIdx, 1);
                const newMIdx = CHALLENGE_LADDER.indexOf('maou');
                CHALLENGE_LADDER.splice(newMIdx, 0, 'dragon');
            }
        }
        if (typeof SURVIVAL_NORMAL_ORDER !== 'undefined' && Array.isArray(SURVIVAL_NORMAL_ORDER)) {
            const sdIdx = SURVIVAL_NORMAL_ORDER.indexOf('dragon');
            if (sdIdx !== -1 && sdIdx !== SURVIVAL_NORMAL_ORDER.length - 1) {
                SURVIVAL_NORMAL_ORDER.splice(sdIdx, 1);
                SURVIVAL_NORMAL_ORDER.push('dragon');
            }
        }
    }

    function sortAllCharIdsForDisplay() {
        ensureDragonBeforeMaouInLadders();
        if (typeof ALL_CHAR_IDS === 'undefined' || !Array.isArray(ALL_CHAR_IDS)) return;
        const currentIds = [];
        for (let i = 0; i < ALL_CHAR_IDS.length; i++) {
            const cid = ALL_CHAR_IDS[i];
            if (cid && !currentIds.includes(cid)) currentIds.push(cid);
        }
        const present = new Set(currentIds);
        const ordered = [];
        const addIfPresent = (cid) => {
            if (cid && present.has(cid) && !ordered.includes(cid)) ordered.push(cid);
        };

        const isIntrusion = (cid) => {
            if (typeof isIntrusionCharId === 'function' && isIntrusionCharId(cid)) return true;
            if (typeof isHiddenIntrusionChar === 'function' && isHiddenIntrusionChar(cid)) return true;
            const reg = _registered[cid];
            if (reg && reg.unlockTag && reg.unlockTag.includes('乱入')) return true;
            return ['aiki', 'bitbraver', 'mofumofu', 'musashi', 'kouramaru', 'hellshred', 'kurogane', 'karin', 'error98', 'sachiko', 'father', 'tanaka', 'cinemanoir', 'melo', 'mira', 'azazel', 'masaki', 'matryona', 'drgenom', 'circusjoker', 'mokugyo', 'puppetmaestro', 'manhole', 'roulettequeen', 'kanibbean', 'zeta00', 'senju'].includes(cid);
        };
        const isPassOnly = (cid) => {
            if (typeof isPasscodeOnlyChar === 'function' && isPasscodeOnlyChar(cid)) return true;
            if (typeof SECRET_ONLY_IDS !== 'undefined' && Array.isArray(SECRET_ONLY_IDS) && SECRET_ONLY_IDS.includes(cid)) return true;
            return cid === 'matron';
        };
        const aikiStoryOrder = ['sanpachi', 'yamakage', 'unko', 'drkirameki'];
        const isAikiStoryChar = (cid) => aikiStoryOrder.includes(cid);
        const isSpecialTailChar = (cid) => cid === 'kinokobaa' || cid === 'darkunko' || cid === 'vargos' || cid === 'mother_kinoko';
        // ボス軍団の並び順：魔王→アザゼル / 黒龍→千手観音 / 百鬼夜行 / シナリオボス第1〜9弾 / 天体3ボス(ヴィーナス→アビス→ヘリオス) / 最後尾にキノコばぁ→看護師長
        const bossOrder = [
            'maou', 'azazel',
            'kokuryu', 'senju',
            'hyakki',
            'amaterasu', 'drpest', 'megamart', 'bsodzero', 'vulcan', 'hakuryu', 'brokerleak', 'ringmaster', 'eldorado',
            'venus', 'abyss', 'helios',
            'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko',
            'matron'
        ];
        const bossPinnedIds = new Set(bossOrder);
        const isBoss = (cid) => {
            if (cid === 'kinokobaa') return false;
            if (bossPinnedIds.has(cid)) return true;
            const reg = _registered[cid];
            if (reg && reg.type === 'boss' && !isIntrusion(cid)) return true;
            return false;
        };

        // 1. 初期主人公（龍）
        addIfPresent('ryuji');

        // 2. チャレンジモード順（通常ステージキャラ＋コインロッカー404 → ドラゴン）
        if (typeof CHALLENGE_LADDER !== 'undefined' && Array.isArray(CHALLENGE_LADDER)) {
            for (let i = 0; i < CHALLENGE_LADDER.length; i++) {
                const cid = CHALLENGE_LADDER[i];
                if (cid === 'maou') break;
                if (cid === 'dragon') continue;
                if (!isIntrusion(cid) && !isPassOnly(cid) && !isBoss(cid) && !isAikiStoryChar(cid) && !isSpecialTailChar(cid)) {
                    addIfPresent(cid);
                }
            }
        }
        addIfPresent('locker404');

        for (let i = 0; i < currentIds.length; i++) {
            const cid = currentIds[i];
            if (cid === 'dragon' || isBoss(cid) || isIntrusion(cid) || isPassOnly(cid) || isAikiStoryChar(cid) || isSpecialTailChar(cid)) continue;
            addIfPresent(cid);
        }
        addIfPresent('dragon');

        // 3. 隠し乱入キャラ（観測者グレイ直後にAIKI外伝の通常4体を配置／アザゼル・千手観音はボス軍団の指定位置へ配置）
        const intrusionPriority = ['aiki', 'bitbraver', 'mofumofu', 'musashi', 'kouramaru', 'hellshred', 'kurogane', 'karin', 'error98', 'sachiko', 'father', 'tanaka', 'cinemanoir', 'melo', 'mira', 'masaki', 'matryona', 'drgenom', 'circusjoker', 'mokugyo', 'puppetmaestro', 'manhole', 'roulettequeen', 'kanibbean', 'zeta00'];
        for (let i = 0; i < intrusionPriority.length; i++) {
            const cid = intrusionPriority[i];
            addIfPresent(cid);
            if (cid === 'zeta00') {
                for (let j = 0; j < aikiStoryOrder.length; j++) addIfPresent(aikiStoryOrder[j]);
            }
        }
        for (let j = 0; j < aikiStoryOrder.length; j++) addIfPresent(aikiStoryOrder[j]);
        for (let i = 0; i < currentIds.length; i++) {
            const cid = currentIds[i];
            if (isIntrusion(cid) && !bossPinnedIds.has(cid) && !isSpecialTailChar(cid)) addIfPresent(cid);
        }

        // 4. ボス軍団を最後尾に集結！（最後尾はヴィーナス→アビス→ヘリオス→キノコばぁ→看護師長で終了）
        const finalTail = new Set(['venus', 'abyss', 'helios', 'kinokobaa', 'darkunko', 'vargos', 'mother_kinoko', 'matron']);
        for (let i = 0; i < bossOrder.length; i++) {
            if (!finalTail.has(bossOrder[i])) addIfPresent(bossOrder[i]);
        }
        for (let i = 0; i < currentIds.length; i++) {
            const cid = currentIds[i];
            if (isBoss(cid) && !isPassOnly(cid) && !finalTail.has(cid)) addIfPresent(cid);
        }
        // 最後尾固定：ヴィーナス → アビス → ヘリオス → キノコばぁ → 看護師長
        addIfPresent('venus');
        addIfPresent('abyss');
        addIfPresent('helios');
        addIfPresent('kinokobaa');
        addIfPresent('darkunko');
        addIfPresent('vargos');
        addIfPresent('mother_kinoko');
        addIfPresent('matron');
        for (let i = 0; i < currentIds.length; i++) addIfPresent(currentIds[i]);

        ALL_CHAR_IDS.length = 0;
        for (let i = 0; i < ordered.length; i++) ALL_CHAR_IDS.push(ordered[i]);
    }

    function syncCharacterIntoEngine(normDef) {
        const id = normDef.id;

        if (typeof ORDERED_BASE_30_CHARS !== 'undefined' && Array.isArray(ORDERED_BASE_30_CHARS)) {
            if (!ORDERED_BASE_30_CHARS.includes(id)) ORDERED_BASE_30_CHARS.push(id);
        }
        if (typeof ALL_CHAR_IDS !== 'undefined' && Array.isArray(ALL_CHAR_IDS)) {
            if (!ALL_CHAR_IDS.includes(id)) {
                const firstSecretIdx = (typeof SECRET_ONLY_IDS !== 'undefined' && SECRET_ONLY_IDS.length > 0)
                    ? ALL_CHAR_IDS.indexOf(SECRET_ONLY_IDS[0])
                    : -1;
                if (firstSecretIdx !== -1) {
                    ALL_CHAR_IDS.splice(firstSecretIdx, 0, id);
                } else {
                    ALL_CHAR_IDS.push(id);
                }
            }
        }
        sortAllCharIdsForDisplay();

        if (typeof CHAR_DISPLAY_NAMES !== 'undefined') {
            CHAR_DISPLAY_NAMES[id] = normDef.name;
        }
        if (typeof CHAR_CARD_META !== 'undefined') {
            CHAR_CARD_META[id] = {
                role: normDef.title,
                name: normDef.name,
                desc: normDef.desc,
                color: normDef.cardColorClass
            };
        }
        if (typeof CHAR_MOVE_BUTTON_LABELS !== 'undefined') {
            CHAR_MOVE_BUTTON_LABELS[id] = Object.assign({}, normDef.buttonLabels);
        }
        if (typeof SAVED_CHAR_MOVE_LABELS !== 'undefined') {
            SAVED_CHAR_MOVE_LABELS[id] = Object.assign({}, normDef.buttonLabels);
        }
        if (typeof CHAR_ARCHETYPE !== 'undefined') {
            CHAR_ARCHETYPE[id] = normDef.type;
        }
        if (typeof CHAR_MOTION_THEME !== 'undefined') {
            CHAR_MOTION_THEME[id] = {
                color: normDef.color,
                subColor: normDef.subColor,
                fxKind: 'addon_custom',
                propLabel: normDef.title
            };
        }
        if (typeof CUSTOM_MOVE_DATA !== 'undefined') {
            CUSTOM_MOVE_DATA[id] = {
                light: Object.assign({}, normDef.baseMoves.light),
                heavy: Object.assign({}, normDef.baseMoves.heavy),
                special: Object.assign({}, normDef.baseMoves.special),
                super: Object.assign({}, normDef.baseMoves.super)
            };
        }
        if (typeof CHAR_CUSTOM_VARIANTS !== 'undefined') {
            CHAR_CUSTOM_VARIANTS[id] = Object.assign({}, normDef.variantMoves, CHAR_CUSTOM_VARIANTS[id] || {});
        }
        if (typeof CHAR_UNLOCK_REQ_DIFF !== 'undefined' && normDef.unlockedByDefault) {
            CHAR_UNLOCK_REQ_DIFF[id] = 1;
        }

        // Progression maps (if progression.js already loaded)
        if (typeof vsUnlocked !== 'undefined' && vsUnlocked) {
            if (vsUnlocked[id] === undefined) vsUnlocked[id] = normDef.unlockedByDefault;
        }
        if (typeof challengeUnlocked !== 'undefined' && challengeUnlocked) {
            if (challengeUnlocked[id] === undefined) challengeUnlocked[id] = normDef.unlockedByDefault;
        }
        if (typeof charUpgrades !== 'undefined' && charUpgrades) {
            if (!charUpgrades[id]) charUpgrades[id] = { atk: 1, hp: 1, mtr: 1 };
        }

        // Renderer maps (if renderer.js already loaded)
        if (typeof CHARACTER_BODY_RENDERERS !== 'undefined' && CHARACTER_BODY_RENDERERS) {
            CHARACTER_BODY_RENDERERS[id] = BABCharRegistry.getBodyRenderer(id);
        }
        if (typeof CHARACTER_SHIELD_COLORS !== 'undefined' && CHARACTER_SHIELD_COLORS) {
            CHARACTER_SHIELD_COLORS[id] = [hexToRgba(normDef.color, 0.85), hexToRgba(normDef.color, 0.24)];
        }
    }

    function buildMoveSummaryHTML(normDef) {
        const bm = normDef.baseMoves;
        const vm = normDef.variantMoves;
        const parts = [
            `${bm.light.name}(弱)`,
            `${bm.heavy.name}(強)`
        ];
        if (vm.lowHeavy && vm.lowHeavy.name) parts.push(`${vm.lowHeavy.name}(▼＋強)`);
        if (vm.fwdHeavy && vm.fwdHeavy.name) parts.push(`${vm.fwdHeavy.name}(前＋強)`);
        parts.push(`${bm.special.name}(崩)`);
        parts.push(`${bm.super.name}(超)`);

        const archLabel = normDef.rawTypeLabel ||
            ((typeof CHAR_ARCHETYPE_META !== 'undefined' && CHAR_ARCHETYPE_META[normDef.type])
                ? CHAR_ARCHETYPE_META[normDef.type].shortLabel
                : normDef.type);
        const unlockLabel = normDef.unlockTag || (normDef.unlockedByDefault ? '初期解放' : '追加解放枠');
        const summaryNote = normDef.summary
            ? `（${unlockLabel}・${archLabel}／${normDef.summary}）`
            : `（${unlockLabel}・${archLabel}）`;

        return `<strong style="color:${normDef.color}">${normDef.title} ${normDef.name}${summaryNote}：</strong>${parts.join(' / ')}`;
    }

    // ------------------------------------------------------------------------
    // Public Global Registry API
    // ------------------------------------------------------------------------
    const BABCharRegistry = {
        register(def) {
            const normDef = normalizeDefinition(def);
            _registered[normDef.id] = normDef;
            if (!_registeredOrder.includes(normDef.id)) {
                _registeredOrder.push(normDef.id);
            }
            syncCharacterIntoEngine(normDef);

            // Live DOM refresh if called after DOMContentLoaded
            if (typeof document !== 'undefined' && document.getElementById && document.getElementById('p1-card-grid')) {
                const existingCard = document.getElementById('p1-card-' + normDef.id);
                if (!existingCard && typeof buildCharacterSelectDOM === 'function') {
                    const p1Grid = document.getElementById('p1-card-grid');
                    if (p1Grid && p1Grid.innerHTML) {
                        buildCharacterSelectDOM();
                        if (typeof refreshCharacterCardsUI === 'function') refreshCharacterCardsUI();
                        if (typeof updateTitleUnlockStatus === 'function') updateTitleUnlockStatus();
                    }
                }
                this.syncMovesModalDOM();
            }
            return normDef;
        },

        unregister(id) {
            const normDef = _registered[id];
            if (!normDef) return false;
            delete _registered[id];
            const idx = _registeredOrder.indexOf(id);
            if (idx !== -1) _registeredOrder.splice(idx, 1);
            if (typeof ORDERED_BASE_30_CHARS !== 'undefined') {
                const oi = ORDERED_BASE_30_CHARS.indexOf(id);
                if (oi !== -1) ORDERED_BASE_30_CHARS.splice(oi, 1);
            }
            if (typeof ALL_CHAR_IDS !== 'undefined') {
                const ai = ALL_CHAR_IDS.indexOf(id);
                if (ai !== -1) ALL_CHAR_IDS.splice(ai, 1);
            }
            if (typeof document !== 'undefined' && document.getElementById) {
                const entry = document.getElementById('moves-entry-' + id);
                if (entry && entry.parentNode) entry.parentNode.removeChild(entry);
            }
            return true;
        },

        isRegistered(id) {
            return !!_registered[id];
        },

        get(id) {
            return _registered[id] || null;
        },

        list() {
            return _registeredOrder.map(id => _registered[id]).filter(Boolean);
        },

        count() {
            return _registeredOrder.length;
        },

        syncAll() {
            _registeredOrder.forEach(id => {
                if (_registered[id]) syncCharacterIntoEngine(_registered[id]);
            });
            sortAllCharIdsForDisplay();
            this.syncMovesModalDOM();
        },
        sortCharOrder() {
            sortAllCharIdsForDisplay();
        },

        isDefaultUnlocked(id) {
            const d = _registered[id];
            return d ? !!d.unlockedByDefault : false;
        },

        getUnlockHint(id) {
            const d = _registered[id];
            return d ? d.unlockHint : null;
        },

        getRumorHint(id) {
            const d = _registered[id];
            return d ? (d.rumorHint || d.unlockHint) : null;
        },

        getUpgradeSteps(id) {
            const d = _registered[id];
            if (!d) return null;
            return {
                atkStep: d.stats.atkStep,
                hpStep: d.stats.hpStep,
                mtrStep: d.stats.mtrStep
            };
        },

        computeCombatStats(id, isP1) {
            const d = _registered[id];
            if (!d) return null;
            const onlineActive = typeof isOnlineActive === 'function' && isOnlineActive();
            const mode = typeof gameMode !== 'undefined' ? gameMode : 'vs';
            const useOnlineUpgrades = onlineActive && mode === 'vs' && typeof onlineUseUpgrades !== 'undefined' && onlineUseUpgrades;

            if ((mode === 'vs' || mode === 'training') && !useOnlineUpgrades) {
                return {
                    maxHp: d.stats.hp,
                    atkMult: d.stats.atk,
                    mtrMult: d.stats.mtr,
                    recLv: 1
                };
            }

            if (isP1 || useOnlineUpgrades) {
                let upg = (typeof charUpgrades !== 'undefined' && charUpgrades[id]) || { atk: 1, hp: 1, mtr: 1 };
                if (useOnlineUpgrades && typeof onlineRole !== 'undefined') {
                    const isMyFighter = (onlineRole === 'host' && isP1) || (onlineRole === 'guest' && !isP1);
                    if (!isMyFighter && typeof sanitizeUpgrades === 'function' && typeof remotePeerUpgrades !== 'undefined') {
                        upg = sanitizeUpgrades(remotePeerUpgrades);
                    }
                }
                return {
                    maxHp: d.stats.hp + (upg.hp - 1) * d.stats.hpStep,
                    atkMult: Number((d.stats.atk + (upg.atk - 1) * (d.stats.atkStep / 100)).toFixed(2)),
                    mtrMult: Number((d.stats.mtr + (upg.mtr - 1) * (d.stats.mtrStep / 100)).toFixed(2)),
                    recLv: Math.round((upg.atk + upg.hp + upg.mtr) / 3)
                };
            }

            if (mode === 'challenge' && typeof CHALLENGE_STAGE_SCALING !== 'undefined') {
                const isLoop2 = (typeof isChallengeLoop2Active === 'function' && isChallengeLoop2Active());
                if (id === 'senju' && typeof intrusionState !== 'undefined' && intrusionState.active) {
                    return { maxHp: 4200, atkMult: 2.15, mtrMult: 2.25, recLv: 20 };
                }
                if (id === 'kokuryu' && isLoop2) {
                    return { maxHp: 3600, atkMult: 2.05, mtrMult: 2.00, recLv: 20 };
                }
                if (id === 'azazel' && typeof intrusionState !== 'undefined' && intrusionState.active) {
                    return { maxHp: 2800, atkMult: 1.90, mtrMult: 2.10, recLv: 20 };
                }
                const stIdx = (typeof intrusionState !== 'undefined' && intrusionState.active && typeof intrusionState.stageIdx === 'number')
                    ? intrusionState.stageIdx
                    : (typeof getActiveChallengeStageIndex === 'function' ? getActiveChallengeStageIndex() : (typeof challengeStageIndex !== 'undefined' ? challengeStageIndex : 0));
                const st = (typeof getActiveChallengeScaling === 'function')
                    ? getActiveChallengeScaling(stIdx)
                    : CHALLENGE_STAGE_SCALING[Math.min(stIdx, CHALLENGE_STAGE_SCALING.length - 1)];
                return {
                    maxHp: st.hp,
                    atkMult: st.atkMult,
                    mtrMult: st.mtrMult || (1.0 + stIdx * 0.04),
                    recLv: st.recLv
                };
            }

            if (id === 'hyakki' && typeof intrusionState !== 'undefined' && intrusionState.active) {
                return { maxHp: 5200, atkMult: 2.28, mtrMult: 2.35, recLv: 20 };
            }
            const streak = typeof survivalStreak !== 'undefined' ? survivalStreak : 0;
            const maxLv = typeof MAX_UPG_LV !== 'undefined' ? MAX_UPG_LV : 20;
            return {
                maxHp: Math.round(d.stats.hp + streak * 65),
                atkMult: Number((d.stats.atk * 0.96 + streak * 0.045).toFixed(2)),
                mtrMult: Number((d.stats.mtr + streak * 0.025).toFixed(2)),
                recLv: Math.min(maxLv, 1 + Math.floor(streak * 0.45))
            };
        },

        getWalkSpeed(id, isCpu) {
            const d = _registered[id];
            if (!d) return null;
            return isCpu ? d.stats.cpuSpeed : d.stats.speed;
        },

        getJumpVy(id) {
            const d = _registered[id];
            return d ? d.stats.jumpVy : null;
        },

        isGiant(id) {
            const d = _registered[id];
            return !!(d && d.stats.isGiant);
        },

        getMoveCmd(id, variant) {
            const d = _registered[id];
            return (d && d.cmdOverrides && d.cmdOverrides[variant]) || null;
        },

        // --------------------------------------------------------------------
        // 2D Body & Face Rendering (Single Source of Truth - No Double Draw)
        // --------------------------------------------------------------------
        getBodyRenderer(id) {
            return function addonBodyRendererWrapper(ctx) {
                BABCharRegistry.renderBody(ctx, this);
            };
        },

        renderBody(ctx, fighter) {
            if (!fighter) return;
            const normDef = _registered[fighter.id];
            if (!normDef) return;

            let faceDrawnCount = 0;
            const pose = fighter.state || 'idle';
            const faceState = fighter.faceState ||
                (typeof resolveFighterFaceState === 'function'
                    ? resolveFighterFaceState(fighter, fighter._trueState || pose)
                    : 'normal');
            const isLowHp = (fighter.isLowHpPinch !== undefined)
                ? !!fighter.isLowHpPinch
                : (typeof isFighterLowHpPinch === 'function' ? isFighterLowHpPinch(fighter) : false);
            const isDmgFace = (faceState === 'hit' || faceState === 'heavyHit' || faceState === 'down' || faceState === 'ko');

            const drawFaceOnce = (targetCtx, overrides) => {
                if (faceDrawnCount > 0) return;
                faceDrawnCount++;
                const ov = overrides || {};
                const ax = ov.x !== undefined ? ov.x : normDef.headAnchorX;
                const ay = ov.y !== undefined ? ov.y : (pose === 'crouch' ? normDef.headAnchorY + 26 : normDef.headAnchorY);
                const sc = ov.scale !== undefined ? ov.scale : 1.0;
                if (typeof drawRealisticHead === 'function') {
                    drawRealisticHead(targetCtx || ctx, fighter.id, ax, ay, sc, isDmgFace, {
                        faceState,
                        isLowHp,
                        fighter,
                        animTime: fighter.animTime || 0,
                        isPortrait: false
                    });
                } else {
                    BABCharRegistry.renderFace(targetCtx || ctx, fighter.id, ax, ay, sc, faceState, isLowHp, {
                        fighter,
                        animTime: fighter.animTime || 0,
                        isPortrait: false
                    });
                }
            };

            const state = {
                pose,
                trueState: fighter._trueState || pose,
                faceState,
                isLowHp,
                animTime: fighter.animTime || 0,
                attackType: fighter.attackType,
                attackVariant: fighter.attackVariant,
                attackFrame: fighter.attackFrame || 0,
                facing: fighter.facing || 1,
                isGrounded: fighter.isGrounded,
                color: normDef.color,
                subColor: normDef.subColor,
                headInfo: {
                    headX: 0,
                    headY: -26,
                    headRx: normDef.headRx,
                    headRy: normDef.headRy
                },
                drawFace: drawFaceOnce
            };

            if (normDef.drawBody) {
                ctx.save();
                if (pose === 'attack') {
                    const av = state.attackVariant || '';
                    const af = state.attackFrame || 0;
                    const act = (af >= 4 && af <= 17);
                    if (fighter.id === 'kouramaru' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // 甲羅丸：高速甲羅ローリング／トルネード回転モーション
                        ctx.translate(act ? 14 : 4, -64);
                        ctx.rotate(af * (av === 'comboFinish' ? 0.72 : 0.56));
                        ctx.translate(0, 64);
                    } else if (fighter.id === 'mofumofu' && av === 'comboHeavy') {
                        // モフモフ：ご当地ヒップアタック（クルッと振り向き体当たり！）
                        ctx.translate(act ? 14 : -4, act ? -10 : 0);
                        ctx.rotate(act ? -0.22 : 0.08);
                    } else if (fighter.id === 'hellshred' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // ヘル・シュレッド：ヘッドバンギング突撃／ロックスター反りデスボイス！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 18 : 2, -6 + Math.sin(af * 1.6) * 5);
                            ctx.rotate(0.24 + Math.sin(af * 1.6) * 0.12);
                        } else {
                            ctx.translate(act ? 10 : -6, act ? -10 : 0);
                            ctx.rotate(act ? -0.24 : 0.14);
                        }
                    } else if (fighter.id === 'kurogane' && (av === 'heavy2' || av === 'comboFinish')) {
                        // クロガネ：重火器・戦車砲の反動キックバック！
                        ctx.translate(act ? -8 : 10, act ? -4 : 0);
                        ctx.rotate(act ? -0.14 : 0.10);
                    } else if (fighter.id === 'karin' && (av === 'chainLow' || av === 'chainFwd' || av === 'comboFinish')) {
                        // カリン：ママチャリウィリー跳ね上げ＆前傾全開ペダル爆走！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 8 : 0, act ? -14 : 8);
                            ctx.rotate(act ? -0.24 : 0.10);
                        } else {
                            ctx.translate(act ? 20 : 4, -4);
                            ctx.rotate(0.22);
                        }
                    } else if (fighter.id === 'error98' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // エラー98：フリーズノイズ振動＆画面異常ステップ！
                        ctx.translate((act ? 14 : 2) + ((af % 2 === 0) ? 5 : -5), act ? -6 : 0);
                        ctx.rotate(act ? 0.12 : -0.06);
                    } else if (fighter.id === 'sachiko' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // サチコ：タイムセール開店ダッシュ前傾突貫！
                        ctx.translate(act ? 18 : 4, act ? -4 : 0);
                        ctx.rotate(0.22);
                    } else if (fighter.id === 'tanaka' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // タナカ：終電駆け込み前傾ダッシュ＆24:00ブチギレ震え覚醒！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -4);
                            ctx.rotate(0.26);
                        } else {
                            ctx.translate((act ? 14 : -4) + ((af % 2 === 0) ? 3 : -3), act ? -12 : 0);
                            ctx.rotate(act ? -0.14 : 0.12);
                        }
                    } else if (fighter.id === 'cinemanoir' && (av === 'chainLow' || av === 'comboFinish')) {
                        // シネマ・ノワール：逆再生コマ送り＆銀幕の紳士フィナーレ！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 10 : -8, act ? -14 : 8);
                            ctx.rotate(act ? -0.16 : 0.14);
                        } else {
                            ctx.translate(act ? 12 : -6, act ? -8 : 0);
                            ctx.rotate(act ? -0.12 : 0.08);
                        }
                    } else if (fighter.id === 'melo' && (av === 'chainLow' || av === 'comboFinish')) {
                        // メロ：軽快アイドルステップ＆スタージャンプフィナーレ！
                        const hopM = act ? -16 : 4;
                        ctx.translate(act ? 14 : 0, hopM);
                        ctx.rotate(av === 'comboFinish' ? (act ? -0.16 : 0.10) : (act ? -0.12 : 0.12));
                    } else if (fighter.id === 'mira' && (av === 'chainLow' || av === 'comboFinish')) {
                        // ミラ：映えローアングルしゃがみ＆バズ拡散ジャンプポーズ！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 10 : 0, act ? -10 : 14);
                            ctx.rotate(act ? -0.14 : 0.16);
                        } else {
                            ctx.translate(act ? 12 : -4, act ? -18 : 2);
                            ctx.rotate(act ? -0.14 : 0.08);
                        }
                    } else if (fighter.id === 'masaki' && (av === 'chainLow' || av === 'chainFwd' || av === 'comboFinish')) {
                        // マサキ：ヘッドスライディング低空突進＆フルスイング振り抜き！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 18 : 2, act ? 10 : 16);
                            ctx.rotate(act ? 0.34 : 0.18);
                        } else if (av === 'chainFwd') {
                            ctx.translate(act ? 22 : 4, -2);
                            ctx.rotate(0.28);
                        } else {
                            ctx.translate(act ? 16 : -10, act ? -10 : 0);
                            ctx.rotate(act ? 0.24 : -0.22);
                        }
                    } else if (fighter.id === 'matryona' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // マトリョーナ：入れ子スピン回転＆脱皮大行進ホップ！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 14 : 2, -56);
                            ctx.rotate(af * 0.52);
                            ctx.translate(0, 56);
                        } else {
                            ctx.translate(act ? 14 : -4, act ? -16 + Math.sin(af * 1.4) * 6 : 2);
                            ctx.rotate(act ? 0.14 : -0.10);
                        }
                    } else if (fighter.id === 'drgenom' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // Dr.ゲノム：キメラ突貫の狂気前傾＆完全解放の反り笑い！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 18 : 2, -4);
                            ctx.rotate(0.24);
                        } else {
                            ctx.translate((act ? 12 : -6) + ((af % 2 === 0) ? 2 : -2), act ? -10 : 0);
                            ctx.rotate(act ? -0.18 : 0.12);
                        }
                    } else if (fighter.id === 'circusjoker' && (av === 'chainLow' || av === 'chainFwd' || av === 'comboFinish')) {
                        // サーカス・ジョーカー：びっくり箱バネ跳ね＆玉乗りロケット突撃＆ファイヤー大跳躍！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 8 : 0, act ? -22 : 10);
                            ctx.rotate(act ? -0.14 : 0.12);
                        } else if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -8);
                            ctx.rotate(0.26);
                        } else {
                            ctx.translate(act ? 14 : -6, act ? -18 : 0);
                            ctx.rotate(act ? 0.18 : -0.16);
                        }
                    } else if (fighter.id === 'mokugyo' && (av === 'chainLight' || av === 'heavy2' || av === 'comboFinish')) {
                        // DJ和尚：ノリノリビートバウンス＆除夜の鐘・不動明王ドロップ！
                        if (av === 'chainLight') {
                            ctx.translate(act ? 8 : 0, Math.sin(af * 1.9) * 6);
                            ctx.rotate(Math.sin(af * 1.9) * 0.10);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 12 : -4, act ? 4 : -18);
                            ctx.rotate(act ? 0.22 : -0.16);
                        } else {
                            ctx.translate(act ? 14 : -4, act ? -14 : 2);
                            ctx.rotate(act ? -0.14 : 0.10);
                        }
                    } else if (fighter.id === 'puppetmaestro' && (av === 'chainLow' || av === 'comboFinish')) {
                        // パペット・マエストロ：糸引き吊り上げ＆不気味な傀儡指揮モーション！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 6 : -4, act ? -14 : 6);
                            ctx.rotate(act ? -0.14 : 0.10);
                        } else {
                            ctx.translate(act ? 10 : -6, Math.sin(af * 1.3) * 5 - 6);
                            ctx.rotate(act ? -0.18 : 0.12);
                        }
                    } else if (fighter.id === 'manhole' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // マンホールジャック：鉄蓋サーフィン突貫＆重厚マンホール落とし！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -8);
                            ctx.rotate(0.24);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 14 : -4, act ? 6 : -20);
                            ctx.rotate(act ? 0.26 : -0.18);
                        } else {
                            ctx.translate((act ? 14 : -4) + ((af % 2 === 0) ? 2 : -2), act ? -12 : 0);
                            ctx.rotate(act ? 0.16 : -0.12);
                        }
                    } else if (fighter.id === 'roulettequeen' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // ルーレット・クイーン：優雅なVIPステップ＆大回転ジャックポット！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 18 : 2, act ? -10 : 0);
                            ctx.rotate(0.20);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 12 : -4, -64);
                            ctx.rotate(af * 0.44);
                            ctx.translate(0, 64);
                        } else {
                            ctx.translate(act ? 12 : -6, act ? -16 : 2);
                            ctx.rotate(act ? -0.16 : 0.10);
                        }
                    } else if (fighter.id === 'kanibbean' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // カニビアン：大砲推進ダッシュ＆沸騰キャプテン反動砲撃！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -6);
                            ctx.rotate(0.24);
                        } else {
                            ctx.translate(act ? -6 : 12, act ? -10 : 0);
                            ctx.rotate(act ? -0.18 : 0.12);
                        }
                    } else if (fighter.id === 'zeta00' && (av === 'chainLow' || av === 'chainFwd' || av === 'comboFinish')) {
                        // ゼータ00：無重力浮遊＆亜光速UFO前傾ダッシュ！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 22 : 4, -12);
                            ctx.rotate(0.26);
                        } else {
                            ctx.translate(act ? 8 : -2, -16 + Math.sin(af * 0.9) * 5);
                            ctx.rotate(act ? -0.10 : 0.06);
                        }
                    } else if (fighter.id === 'sanpachi' && (av === 'chainLow' || av === 'chainFwd' || av === 'comboFinish')) {
                        // サンパチ：ズッコケ跳ね上げ＆舞台ダッシュ＆渾身大オチ振り抜き！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 10 : -4, act ? -14 : 12);
                            ctx.rotate(act ? -0.20 : 0.24);
                        } else if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -4);
                            ctx.rotate(0.24);
                        } else {
                            ctx.translate(act ? 16 : -8, act ? -10 : 0);
                            ctx.rotate(act ? 0.22 : -0.18);
                        }
                    } else if (fighter.id === 'yamakage' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // ヤマカゲ：ニュース速報ノイズ振動＆山霧ストロボ前傾封鎖！
                        ctx.translate((act ? 16 : 2) + ((af % 2 === 0) ? 4 : -4), act ? -6 : 0);
                        ctx.rotate(av === 'chainFwd' ? 0.22 : (act ? 0.14 : -0.12));
                    } else if (fighter.id === 'unko' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // UNKO：修羅場ブチギレ突進＆巨大鼻ロウリュ大反り噴射！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -4);
                            ctx.rotate(0.26);
                        } else {
                            ctx.translate((act ? 14 : -8) + ((af % 2 === 0) ? 2 : -2), act ? -10 : 2);
                            ctx.rotate(act ? 0.20 : -0.22);
                        }
                    } else if (fighter.id === 'drkirameki' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // Dr.キラメキ：華麗なるナルシスト・キラメキステップ＆黄金比照射ポーズ！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 18 : 2, act ? -12 : 0);
                            ctx.rotate(0.18);
                        } else {
                            ctx.translate(act ? 10 : -6, act ? -14 : 0);
                            ctx.rotate(act ? -0.18 : 0.10);
                        }
                    } else if (fighter.id === 'azazel' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // アザゼル：堕天使の浮遊急降下＆終末の審判降臨ポーズ！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 22 : 4, -18);
                            ctx.rotate(0.28);
                        } else {
                            ctx.translate(act ? 12 : -4, act ? -22 : -8);
                            ctx.rotate(act ? -0.14 : 0.10);
                        }
                    } else if (fighter.id === 'kokuryu' && (av === 'chainLow' || av === 'chainFwd' || av === 'comboFinish')) {
                        // 黒龍：昇龍脚打ち上げ＆黒龍閃ステップ＆龍神昇天アッパー！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 10 : 0, act ? -18 : 10);
                            ctx.rotate(act ? -0.22 : 0.14);
                        } else if (av === 'chainFwd') {
                            ctx.translate(act ? 22 : 4, -4);
                            ctx.rotate(0.24);
                        } else {
                            ctx.translate(act ? 16 : -6, act ? -20 : 2);
                            ctx.rotate(act ? -0.18 : 0.14);
                        }
                    } else if (fighter.id === 'senju' && (av === 'chainLight' || av === 'heavy2' || av === 'comboFinish')) {
                        // 千手観音：不動の威厳・微振動＆黄金大合掌の神域浮揚！
                        if (av === 'chainLight') {
                            ctx.translate(act ? 8 : 0, Math.sin(af * 2.2) * 3);
                        } else {
                            ctx.translate(act ? 10 : -4, act ? -14 : 0);
                            ctx.rotate(act ? 0.08 : -0.06);
                        }
                    } else if (fighter.id === 'hyakki' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // 百鬼夜行：怨念のうねり大行進＆逢魔が時震動！
                        ctx.translate((act ? 18 : 2) + ((af % 2 === 0) ? 4 : -4), act ? -10 : 0);
                        ctx.rotate(av === 'chainFwd' ? 0.22 : (act ? -0.12 : 0.10));
                    } else if (fighter.id === 'amaterasu' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // アマテラス：太陽神ステージダイブ＆高天原アンコール大跳躍！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, act ? -14 : 0);
                            ctx.rotate(0.24);
                        } else {
                            ctx.translate(act ? 12 : -6, act ? -22 : 2);
                            ctx.rotate(act ? -0.16 : 0.10);
                        }
                    } else if (fighter.id === 'drpest' && (av === 'chainLight' || av === 'chainFwd' || av === 'comboFinish')) {
                        // Dr.ペスト：6本アーム高速揺れ＆疫病カラス突貫＆トリアージ全摘出威圧！
                        if (av === 'chainLight') {
                            ctx.translate(act ? 10 : 0, Math.sin(af * 2.1) * 4);
                        } else if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -8);
                            ctx.rotate(0.22);
                        } else {
                            ctx.translate(act ? 14 : -6, act ? -14 : 0);
                            ctx.rotate(act ? -0.12 : 0.08);
                        }
                    } else if (fighter.id === 'megamart' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // メガマート：鉄カート装甲ブル突貫＆自動ドアプレス＆閉店大暴走震動！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -4);
                            ctx.rotate(0.18);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 14 : -4, act ? 4 : -16);
                            ctx.rotate(act ? 0.16 : -0.12);
                        } else {
                            ctx.translate((act ? 16 : -2) + ((af % 2 === 0) ? 4 : -4), act ? -10 : 2);
                            ctx.rotate(act ? 0.12 : -0.10);
                        }
                    } else if (fighter.id === 'bsodzero' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // BSOD-ZERO：電脳グリッチ振動＆FATAL EXCEPTION神域浮揚！
                        ctx.translate((act ? 16 : -2) + ((af % 2 === 0) ? 5 : -5), act ? -18 : -4);
                        ctx.rotate(av === 'chainFwd' ? 0.20 : -0.12);
                    } else if (fighter.id === 'vulcan' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // ヴァルカン：火山神ブル突貫＆1000トン溶岩落とし＆大噴火震動！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -4);
                            ctx.rotate(0.22);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 14 : -4, act ? 6 : -18);
                            ctx.rotate(act ? 0.20 : -0.14);
                        } else {
                            ctx.translate((act ? 14 : -4) + ((af % 2 === 0) ? 3 : -3), act ? -14 : 2);
                            ctx.rotate(act ? -0.14 : 0.12);
                        }
                    } else if (fighter.id === 'hakuryu' && (av === 'chainLow' || av === 'chainFwd' || av === 'comboFinish')) {
                        // 白龍：白龍昇脚＆初代閃光ステップ＆純白神龍昇天アッパー！
                        if (av === 'chainLow') {
                            ctx.translate(act ? 10 : 0, act ? -18 : 10);
                            ctx.rotate(act ? -0.22 : 0.14);
                        } else if (av === 'chainFwd') {
                            ctx.translate(act ? 24 : 4, -4);
                            ctx.rotate(0.24);
                        } else {
                            ctx.translate(act ? 16 : -6, act ? -22 : 2);
                            ctx.rotate(act ? -0.18 : 0.14);
                        }
                    } else if (fighter.id === 'brokerleak' && (av === 'chainFwd' || av === 'comboFinish')) {
                        // ブローカー・リーク：スパム拡散ノイズ振動＆ダークウェブ完全公開！
                        ctx.translate((act ? 16 : -2) + ((af % 2 === 0) ? 4 : -4), act ? -12 : 0);
                        ctx.rotate(av === 'chainFwd' ? 0.20 : -0.10);
                    } else if (fighter.id === 'ringmaster' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // リングマスター：火の輪くぐり突貫＆空中ブランコ急降下＆地獄団長指揮！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -8);
                            ctx.rotate(0.24);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 16 : -6, act ? 6 : -24);
                            ctx.rotate(act ? 0.24 : -0.18);
                        } else {
                            ctx.translate(act ? 12 : -6, act ? -16 : 0);
                            ctx.rotate(act ? -0.16 : 0.12);
                        }
                    } else if (fighter.id === 'eldorado' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // エルドラド：ミミック海賊突貫＆黄金キャノン反動＆黄金郷完全顕現！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 20 : 4, -4);
                            ctx.rotate(0.22);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? -8 : 10, act ? -4 : 0);
                            ctx.rotate(act ? -0.14 : 0.10);
                        } else {
                            ctx.translate(act ? 14 : -4, act ? -16 : 2);
                            ctx.rotate(act ? -0.14 : 0.10);
                        }
                    } else if (fighter.id === 'kinokobaa' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // キノコばぁ：激おこよちよち突貫＆特大文句スタンプ＆胞子噴火！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 22 : 4, act ? -6 : 0);
                            ctx.rotate(0.22);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 14 : -4, act ? 4 : -14);
                            ctx.rotate(act ? 0.18 : -0.12);
                        } else {
                            ctx.translate((act ? 14 : -4) + ((af % 2 === 0) ? 4 : -4), act ? -14 : 2);
                            ctx.rotate(act ? -0.14 : 0.10);
                        }
                    } else if (fighter.id === 'darkunko' && (av === 'chainFwd' || av === 'heavy2' || av === 'comboFinish')) {
                        // 闇落ちUNKO：異形猛突貫＆防犯ゲート叩き割り＆最終4本腕ジェノサイド！
                        if (av === 'chainFwd') {
                            ctx.translate(act ? 26 : 4, act ? -8 : 0);
                            ctx.rotate(0.24);
                        } else if (av === 'heavy2') {
                            ctx.translate(act ? 16 : -6, act ? 6 : -16);
                            ctx.rotate(act ? 0.20 : -0.14);
                        } else {
                            ctx.translate((act ? 18 : -6) + ((af % 2 === 0) ? 5 : -5), act ? -18 : 2);
                            ctx.rotate(act ? -0.16 : 0.12);
                        }
                    } else if (av === 'comboHeavy') {
                        ctx.translate(act ? 10 : -4, 0);
                        ctx.rotate(act ? 0.12 : -0.06);
                    } else if (av === 'chainLight') {
                        ctx.translate(act ? (8 + Math.sin(af * 1.8) * 6) : 0, 0);
                        ctx.rotate(0.08);
                    } else if (av === 'chainLow') {
                        ctx.translate(act ? 8 : 0, act ? -12 : 12);
                        ctx.rotate(act ? -0.10 : 0.14);
                    } else if (av === 'chainFwd') {
                        ctx.translate(act ? 16 : 2, -4);
                        ctx.rotate(0.18);
                    } else if (av === 'heavy2') {
                        ctx.translate(act ? 12 : -6, act ? 2 : -18);
                        ctx.rotate(act ? 0.20 : -0.14);
                    } else if (av === 'comboFinish') {
                        ctx.translate(act ? 16 : -6, act ? -8 : 2);
                        ctx.rotate(act ? 0.16 : -0.10);
                    }
                }
                normDef.drawBody(ctx, fighter, state);
                ctx.restore();
                if (faceDrawnCount === 0 && normDef.autoAttachFace && pose !== 'ko') {
                    drawFaceOnce(ctx);
                }
            } else {
                ctx.save();
                drawDefaultAddonBody(ctx, fighter, state, normDef);
                ctx.restore();
            }
        },

        renderFace(ctx, id, x, y, scale, faceState, isLowHp, exprOpts) {
            const normDef = _registered[id];
            if (!normDef) return false;
            const opts = exprOpts || {};
            const fighter = opts.fighter ||
                ((typeof player1 !== 'undefined' && player1 && player1.id === id) ? player1 :
                ((typeof player2 !== 'undefined' && player2 && player2.id === id) ? player2 : null));

            const sc = (typeof scale === 'number' && scale > 0) ? scale : 1;
            const fs = faceState || 'normal';
            const headInfo = {
                headX: 0,
                headY: -26,
                headRx: normDef.headRx,
                headRy: normDef.headRy,
                chinY: 0,
                scale: sc,
                isPortrait: !!opts.isPortrait,
                isLowHp: !!isLowHp,
                animTime: (opts.animTime !== undefined)
                    ? opts.animTime
                    : ((fighter && fighter.animTime) || (typeof frameCounter !== 'undefined' ? frameCounter : 0))
            };

            ctx.save();
            ctx.translate(x || 0, y || 0);
            ctx.scale(sc, sc);
            if (fs === 'heavyHit') {
                ctx.translate(-2.0, -2.0);
                ctx.rotate(-0.20);
            }
            if (normDef.drawFace) {
                normDef.drawFace(ctx, headInfo, fs, fighter);
            } else {
                drawDefaultAddonFace(ctx, headInfo, fs, fighter, normDef);
            }
            ctx.restore();
            return true;
        },

        drawPortrait(ctx, charIdOrFighter, boxX, boxY, boxSize, isLeft) {
            const size = boxSize || 50;
            const fighter = (typeof charIdOrFighter === 'object' && charIdOrFighter)
                ? charIdOrFighter
                : {
                    id: String(charIdOrFighter),
                    name: (_registered[charIdOrFighter] && _registered[charIdOrFighter].name) || String(charIdOrFighter),
                    hp: 1000,
                    maxHp: 1000,
                    meter: 0,
                    state: 'idle',
                    animTime: typeof frameCounter !== 'undefined' ? frameCounter : 0,
                    customState: {}
                };
            if (typeof drawHudFighterPortrait === 'function') {
                drawHudFighterPortrait(ctx, fighter, boxX, boxY, size, isLeft !== false);
                return true;
            }
            const normDef = _registered[fighter.id];
            if (!normDef) return false;
            ctx.save();
            ctx.translate(boxX + size * 0.5, boxY + size * 0.84);
            if (isLeft === false) ctx.scale(-1, 1);
            this.renderFace(ctx, fighter.id, normDef.portraitOffsetX, 0, normDef.portraitScale, 'normal', false, {
                fighter,
                isPortrait: true
            });
            ctx.restore();
            return true;
        },

        renderTitlePortraits(ctx, time) {
            if (_registeredOrder.length === 0) return;
            const maxShown = Math.min(6, _registeredOrder.length);
            const size = 44;
            const gap = 8;
            const startX = 18;
            const startY = 122;

            ctx.save();
            ctx.fillStyle = 'rgba(9, 13, 24, 0.82)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
            ctx.lineWidth = 1.5;
            const panelH = 22 + maxShown * (size + gap);
            ctx.beginPath();
            ctx.roundRect(startX - 6, startY - 20, size + 84, panelH, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 9.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`⚡ NEW FIGHTERS (+${_registeredOrder.length})`, startX, startY - 6);

            for (let i = 0; i < maxShown; i++) {
                const d = _registered[_registeredOrder[i]];
                if (!d) continue;
                const py = startY + i * (size + gap);
                this.drawPortrait(ctx, {
                    id: d.id,
                    name: d.name,
                    hp: d.stats.hp,
                    maxHp: d.stats.hp,
                    meter: 0,
                    state: 'idle',
                    animTime: time || 0,
                    customState: {}
                }, startX, py, size, true);

                ctx.fillStyle = d.color;
                ctx.font = '900 9px "Noto Sans JP", sans-serif';
                ctx.fillText(d.title.slice(0, 7), startX + size + 6, py + 17, 68);
                ctx.fillStyle = '#f8fafc';
                ctx.font = '900 11px "Noto Sans JP", sans-serif';
                ctx.fillText(d.name, startX + size + 6, py + 33, 68);
            }
            ctx.restore();
        },

        // --------------------------------------------------------------------
        // Custom Effects & Projectiles Lifecycle
        // --------------------------------------------------------------------
        getEffects() {
            return _addonEffects;
        },

        clearEffects() {
            _addonEffects = [];
        },

        updateEffects() {
            if (_addonEffects.length === 0) return;
            const gY = typeof GROUND_Y !== 'undefined' ? GROUND_Y : 456;
            const sL = typeof STAGE_LEFT !== 'undefined' ? STAGE_LEFT : 65;
            const sR = typeof STAGE_RIGHT !== 'undefined' ? STAGE_RIGHT : 835;
            const playing = (typeof gameState === 'undefined' || gameState === 'playing');

            for (let i = _addonEffects.length - 1; i >= 0; i--) {
                const fx = _addonEffects[i];
                if (fx.delayFrames > 0) {
                    if (fx.owner && (fx.owner.state === 'hit' || fx.owner.state === 'dizzy' || fx.owner.state === 'ko' || fx.owner.isDown)) {
                        _addonEffects.splice(i, 1);
                        continue;
                    }
                    fx.delayFrames--;
                    if (fx.delayFrames === 0 && fx.owner) {
                        fx.x = fx.owner.x + (fx.owner.facing || 1) * 46;
                    }
                    continue;
                }

                fx.frame++;
                fx.x += fx.vx;
                fx.y += fx.vy;
                if (fx.gravity) fx.vy += fx.gravity;
                fx.life--;

                if (fx.onUpdate) {
                    fx.onUpdate(fx, createBattleContext(fx.owner, fx.target));
                }

                if (playing && fx.isProjectile && !fx.hasHit && fx.target && fx.owner) {
                    const t = fx.target;
                    const rx = (fx.hitbox && fx.hitbox.rx) || 36;
                    const ry = (fx.hitbox && fx.hitbox.ry) || 115;
                    const targetCenterY = t.y - 90;
                    const hittable = t.hp > 0 && t.state !== 'ko' &&
                        (t.id === 'matron' || (!t.isDown && (t.invincibleTimer || 0) <= 0));
                    if (hittable && Math.abs(fx.x - t.x) <= rx && Math.abs(fx.y - targetCenterY) <= ry) {
                        // 黒龍『帝王の見切り構え』：飛び道具をノーダメで弾く（225px以内なら反撃掌底、遠ければ空振り！）
                        if (t.id === 'kokuryu' && t.customState && t.customState.stanceActive) {
                            const origAtk = fx.owner;
                            if (typeof window.endKokuryuStance === 'function') window.endKokuryuStance(t, 45);
                            else t.customState.stanceActive = false;
                            t.customState.counterAnimTimer = 18;
                            if (typeof spawnHitSparks === 'function') spawnHitSparks(fx.x, fx.y, '#fde047', 18);
                            if (origAtk && origAtk !== t && origAtk.hp > 0 && Math.abs(origAtk.x - t.x) <= 225) {
                                const cDmg = Math.round(145 * (t.atkMult || 1.18));
                                origAtk.hp = Math.max(0, origAtk.hp - cDmg);
                                origAtk.vx = (t.facing || 1) * 16; origAtk.vy = -9.5;
                                if (origAtk.hp > 0 && typeof origAtk.enterKnockdown === 'function') origAtk.enterKnockdown(t, true);
                                if (typeof sfx !== 'undefined' && sfx) { sfx.counterHit(); sfx.hitHeavy(); }
                                if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fde047', 8);
                                if (typeof spawnCallout === 'function') spawnCallout(`🐉👁️ 甘いぞ！帝王の見切り!! (-${cDmg} HP)`, t.x, t.y - 205, '#fde047');
                                if (typeof checkKO === 'function') checkKO(t, origAtk, { isSuper: false });
                            } else {
                                if (typeof sfx !== 'undefined' && sfx) sfx.justGuard();
                                if (typeof spawnImpactRing === 'function') spawnImpactRing(fx.x, fx.y, '#38bdf8', '#fde047', 100, 5, 13);
                                if (typeof spawnCallout === 'function') spawnCallout('🐉👁️ 弾き無効化!!（距離が遠く反撃空振り）', t.x, t.y - 205, '#38bdf8');
                            }
                            _addonEffects.splice(i, 1);
                            continue;
                        }
                        // 剛速球・マサキ『フルスイング打ち返し（ホームラン反射）』
                        if (t.id === 'masaki' && t.state === 'attack' && t.attackType === 'special' && t.attackFrame >= 1 && t.attackFrame <= 16 && !(fx.data && fx.data._reflectedByMasaki)) {
                            const origOwner = fx.owner;
                            const newDir = t.facing || (origOwner && origOwner.x >= t.x ? 1 : -1);
                            fx.owner = t;
                            fx.target = origOwner;
                            fx.facing = newDir;
                            fx.vx = newDir * Math.max(18, Math.abs(fx.vx || 12) * 1.45);
                            fx.vy = 0;
                            fx.life = Math.max(fx.life, 44);
                            fx.data = Object.assign({}, fx.data || {}, { _reflectedByMasaki: true });
                            if (fx.move) {
                                fx.move = Object.assign({}, fx.move, {
                                    name: 'ホームラン打ち返し',
                                    damage: Math.round((fx.move.damage || 100) * 1.35),
                                    isGuardBreak: true,
                                    causesKnockdown: true
                                });
                            }
                            if (typeof window !== 'undefined' && typeof window.playMasakiBatCrack === 'function') window.playMasakiBatCrack(true);
                            if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fde047', 6);
                            if (typeof spawnImpactRing === 'function') spawnImpactRing(fx.x, fx.y, '#fde047', '#ef4444', 110, 6, 14);
                            if (typeof spawnHitSparks === 'function') spawnHitSparks(fx.x, fx.y, '#fde047', 18);
                            if (typeof spawnCallout === 'function') spawnCallout('⚾💥 ホームラン打ち返し!! (威力1.35倍反射!)', t.x, t.y - 195, '#fde047');
                            continue;
                        }
                        fx.hasHit = true;
                        fx.owner.hasHit = true;
                        const bCtx = createBattleContext(fx.owner, t, { effect: fx, move: fx.move });
                        if (fx.onHit) {
                            fx.onHit(fx.owner, t, bCtx);
                        }
                        if (typeof resolveHit === 'function' && fx.move) {
                            resolveHit(fx.owner, t, fx.move);
                        }
                        _addonEffects.splice(i, 1);
                        continue;
                    }
                }

                if (fx.life <= 0 || fx.x < sL - 120 || fx.x > sR + 120 || fx.y > gY + 60) {
                    _addonEffects.splice(i, 1);
                }
            }
        },

        renderEffects(ctx) {
            if (_addonEffects.length === 0) return;
            for (let i = 0; i < _addonEffects.length; i++) {
                const fx = _addonEffects[i];
                if (fx.delayFrames > 0) continue;
                const normDef = _registered[fx.charId] || (fx.owner && _registered[fx.owner.id]) || null;
                ctx.save();
                try {
                    if (!fx.worldSpace) {
                        ctx.translate(fx.x, fx.y);
                        ctx.scale(fx.facing || 1, 1);
                    }
                    if (normDef && normDef.drawEffect) {
                        normDef.drawEffect(ctx, fx, fx.owner);
                    } else {
                        const prog = 1 - Math.max(0, fx.life) / Math.max(1, fx.maxLife);
                        ctx.globalAlpha = Math.max(0.15, 1 - prog * 0.45);
                        ctx.fillStyle = fx.color || '#38bdf8';
                        ctx.strokeStyle = fx.subColor || '#ffffff';
                        ctx.lineWidth = 2.5;
                        ctx.beginPath();
                        ctx.arc(0, 0, Math.max(1, fx.radius || 18), 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();
                    }
                } catch (e) {
                    // Prevent any single effect error from breaking the canvas transform stack
                } finally {
                    ctx.restore();
                }
            }
        },

        // --------------------------------------------------------------------
        // Battle Hooks Execution
        // --------------------------------------------------------------------
        runOnReset(fighter) {
            if (!fighter) return;
            fighter.customState = {};
            const normDef = _registered[fighter.id];
            if (normDef && normDef.onReset) {
                normDef.onReset(fighter);
            }
        },

        runOnAttack(fighter, opponent, moveKey, move, baseType) {
            if (!fighter) return;
            const normDef = _registered[fighter.id];
            if (!normDef || !normDef.onAttack) return;
            const bCtx = createBattleContext(fighter, opponent, {
                moveKey,
                variant: moveKey,
                baseType: baseType || moveKey,
                move
            });
            normDef.onAttack(fighter, opponent, moveKey, bCtx);
        },

        runOnHit(fighter, opponent, damage, move, extra) {
            if (!fighter) return;
            const normDef = _registered[fighter.id];
            if (!normDef || !normDef.onHit) return;
            const bCtx = createBattleContext(fighter, opponent, Object.assign({
                move,
                moveKey: (move && move.variant) || fighter.attackVariant || fighter.attackType || 'light'
            }, extra || {}));
            normDef.onHit(fighter, opponent, damage, bCtx);
        },

        runOnDamaged(fighter, attacker, damage, move, extra) {
            if (!fighter) return;
            const normDef = _registered[fighter.id];
            if (!normDef || !normDef.onDamaged) return;
            const bCtx = createBattleContext(fighter, attacker, Object.assign({
                attacker,
                opponent: attacker,
                move
            }, extra || {}));
            normDef.onDamaged(fighter, damage, bCtx);
        },

        runOnUpdate(fighter, opponent, dt) {
            if (!fighter) return;
            const normDef = _registered[fighter.id];
            if (!normDef || !normDef.onUpdate) return;
            const bCtx = createBattleContext(fighter, opponent, { dt: dt || (1 / 60) });
            normDef.onUpdate(fighter, dt || (1 / 60), bCtx);
        },

        // --------------------------------------------------------------------
        // Move List Modal DOM Auto-Sync
        // --------------------------------------------------------------------
        syncMovesModalDOM() {
            if (typeof document === 'undefined' || !document.getElementById) return;
            const modal = document.getElementById('moves-modal');
            if (!modal) return;

            if (_registeredOrder.length > 0 && typeof ALL_CHAR_IDS !== 'undefined') {
                const heading = modal.querySelector('h2');
                if (heading) {
                    heading.textContent = `📖 3すくみ＆全${ALL_CHAR_IDS.length}キャラ固有必殺技`;
                }
            }

            const anchor = document.getElementById('moves-entry-aiki') || document.getElementById('moves-archetype-summary');
            const container = anchor ? anchor.parentNode : null;
            if (!container) return;

            for (let i = 0; i < _registeredOrder.length; i++) {
                const normDef = _registered[_registeredOrder[i]];
                if (!normDef) continue;
                const entryId = 'moves-entry-' + normDef.id;
                let entryEl = document.getElementById(entryId);
                if (!entryEl) {
                    entryEl = document.createElement('div');
                    entryEl.id = entryId;
                    const refNode = document.getElementById('moves-entry-aiki');
                    if (refNode && refNode.parentNode === container) {
                        container.insertBefore(entryEl, refNode);
                    } else {
                        container.appendChild(entryEl);
                    }
                }
                entryEl.className = 'p-3 rounded-xl border bg-zinc-950/90';
                entryEl.style.borderColor = hexToRgba(normDef.color, 0.85);
                entryEl.style.backgroundColor = hexToRgba(normDef.color, 0.14);
                entryEl.innerHTML = buildMoveSummaryHTML(normDef);
            }
        },

        // Shared helpers exposed for character plugin authors
        helpers: {
            hexToRgba,
            cGrad(ctx, key, kind, coords, stops) {
                if (typeof _cGrad === 'function') {
                    return _cGrad(ctx, key, kind === 'radial' ? 'r' : kind, coords, stops);
                }
                const g = (kind === 'r' || kind === 'radial')
                    ? ctx.createRadialGradient(coords[0], coords[1], coords[2], coords[3], coords[4], coords[5])
                    : ctx.createLinearGradient(coords[0], coords[1], coords[2], coords[3]);
                stops.forEach(s => g.addColorStop(s[0], s[1]));
                return g;
            },
            solveIK(x1, y1, x2, y2, l1, l2, bendDir, limbType) {
                if (typeof solveIK === 'function') return solveIK(x1, y1, x2, y2, l1, l2, bendDir, limbType);
                return { jx: (x1 + x2) * 0.5, jy: (y1 + y2) * 0.5 };
            },
            drawRoundedLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke) {
                if (typeof drawRoundedLimb === 'function') {
                    drawRoundedLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke);
                }
            },
            drawSweatDrop(ctx, x, y, scale) {
                if (typeof drawTempleSweatDrop === 'function') drawTempleSweatDrop(ctx, x, y, scale || 1);
            }
        }
    };

    ensureDragonBeforeMaouInLadders();
    sortAllCharIdsForDisplay();

    root.BABCharRegistry = BABCharRegistry;
    if (typeof window !== 'undefined') {
        window.BABCharRegistry = BABCharRegistry;
    }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
