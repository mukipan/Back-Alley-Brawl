'use strict';

class Fighter {
    constructor(id, isP1) {
        this.id = id;
        this.name = CHAR_DISPLAY_NAMES[id] || (id === SMILE_DUMMY_ID ? SMILE_DUMMY_NAME : '龍');
        this.isP1 = isP1;
        this.auraId = 'none';
        this._onlineGuardHold = false;
        this.reset(isP1 ? 240 : 660, isP1 ? 1 : -1);
    }

    reset(x, facing) {
        this.x = x;
        this.y = GROUND_Y;
        this.vx = 0;
        this.vy = 0;
        this.facing = facing;
        this.name = CHAR_DISPLAY_NAMES[this.id] || (this.id === SMILE_DUMMY_ID ? SMILE_DUMMY_NAME : '龍');

        const stats = computeFighterCombatStats(this.id, this.isP1);
        this.maxHp = stats.maxHp;
        this.atkMult = stats.atkMult;
        this.baseAtkMult = stats.atkMult;
        this.mtrMult = stats.mtrMult;

        this.hp = this.maxHp;
        this.displayHp = this.maxHp;
        this.meter = 0;
        this.state = 'idle';
        this.stateTimer = 0;
        this.animTime = 0;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.comboDamage = 0;

        this.attackType = null;
        this.attackFrame = 0;
        this.hasHit = false;
        this.breakCooldown = 0;
        this.dizzyTimer = 0;
        this.afterimages = [];
        this.isDashing = false;
        this.dashDir = 0;
        this.dashMomentumTimer = 0;
        this._dashAttackBonus = 0;
        this.commandBonusMult = 1.0;
        this.commandMeterMult = 1.0;
        this.commandBonusExpiry = 0;
        this.commandBonusLabel = null;
        this.commandFlashTimer = 0;
        this.commandFlashColor = '#fde047';
        this.manualCrouchGuard = true;
        this.chainStepCount = 0;
        this.chainUsedRelays = {};
        this.lastHitContactAtGlobal = -999;
        this.justLinkMult = 1.0;
        this.justLinkFlashTimer = 0;
        this._superChaseKnockdown = false;
        this.activeDebuff = null;
        this.debuffTimer = 0;
        this._onlineGuardHold = false;

        // Dragon Flight System
        this.maxFlightFuel = 160;
        this.flightFuel = 160;
        this.isFlying = false;

        // Bacteria Virus Infection State
        this.infectionTimer = 0;
        this.infectedSealedMove = null;

        // Expansion & Secret Character States
        this.isInvisible = false;
        this.hasAutoRevived = false;
        this.timeStopTimer = 0;
        this.timeStopStoredDamage = 0;
        this.timeStopStoredHits = 0;
        this.timeStopAttacker = null;
        this.timeStopStoredSuper = false;
        this.freezeTimer = 0;
        this.freezeMashable = false;
        this.freezeSource = null;
        this.freezeMashShake = 0;
        this.vendingIceHitCount = 0;
        this.burnTimer = 0;
        this.zeroGravityTimer = 0;
        this.trafficColor = 'green';
        this.trafficCycleTimer = 0;
        this.redLightPenaltyCooldown = 0;
        this.xrayExposedTimer = 0;
        this.inkBlindTimer = 0;
        this.saunaHeatStacks = 0;
        this.slotReels = ['7', '7', '7'];
        this.slotFeverTimer = 0;
        this.venusBombQueued = false;

        // STEP 3: 壁バウンド＆ドラマチックKO連動
        this.wallBounceUsed = false;
        this.wallBounceArmed = false;
        this.wallBounceTimer = 0;
        this.wallBounceGraceHits = 0;
        this.lastHitWasCounter = false;

        // STEP 2: 読み合いバトルシステム
        this.attackVariant = null;        // 実行中の技バリエーションID（light2 / lowHeavy など）
        this.attackSerial = this.attackSerial || 0; // 技を出すたびに増える通し番号（CPUの反応用）
        this.recoveryPenalty = 0;         // ガード/空振りによる追加硬直
        this.wasBlocked = false;
        this.wasEvaded = false;
        this.whiffPenaltyApplied = false;
        this.guardHold = false;           // 立ちガード（後ろ入力）保持
        this.guardStunTimer = 0;          // ガード硬直
        this.guardPushVx = 0;             // ガードバック速度
        this.guardHeldFrames = 0;         // ガード継続フレーム（ジャストガード判定）
        this.framesSinceGuard = 99;       // 最後にガードを解除してからのフレーム
        this.jgEligible = true;
        this.justGuardFlash = 0;          // JG成功演出
        this.consecutiveHits = 0;         // 連続被ヒット数（3ヒットでダウン）
        this.knockdownTimer = 0;
        this.knockdownElapsed = 0;
        this.wakeupTimer = 0;
        this.wakeupType = null;           // 'stand' | 'roll'
        this.invincibleTimer = 0;         // 完全無敵
        this.downSyncGrace = 0;           // オンライン: ダウン直後の巻き戻り防止
        this.inputDown = false;
        this.inputForward = false;
        this.inputBack = false;
        this.cpuGuardTimer = 0;
        this.cpuGuardCrouch = false;
        this.cpuStringPlan = null;
        this.cpuReactedSerial = -1;
        this.cpuDownDecision = null;
        this._gimmickStun = false;
        this.chainWindowTimer = 0;
        this.lastChainVariant = null;
        this.bufferedAttack = null;
        this.moveToast = null;
        this.knockdownLanded = false;

        // AIKI: 生き埋め拘束 / 連続埋め防止耐性・CT / 目ビームLv追跡
        this.buriedTimer = 0;
        this.buryImmuneTimer = 0;
        this.buryCooldownTimer = 0;
        this.activeSuperSwellLevel = 0;
        this._superLaserHitsDealt = 0;
        this._superLaserNextTickFrame = 0;
        this._lastAnnouncedSwell = 0;
        this._shurabaAnnounced = false;
        this._swallowedTimer = 0;
        this.customState = {};
        if (typeof BABCharRegistry !== 'undefined') BABCharRegistry.runOnReset(this);
    }

    get eyeSwellLevel() {
        return this.id === 'aiki' ? getAikiEyeSwellLevel(this) : 0;
    }

    get isGrounded() {
        return this.y >= GROUND_Y - 0.5;
    }

    set isGrounded(val) {
        if (!val && this.y >= GROUND_Y - 0.5) {
            this.y = GROUND_Y - 1;
        }
    }

    // ガード姿勢: 'crouch'（▼しゃがみガード：上段・下段を防ぐ）/ 'stand'（後ろ入力の立ちガード：上段・中段を防ぐ）/ null
    get guardStance() {
        if (!this.isGrounded || this.dizzyTimer > 0 || this.hp <= 0 || (this.buriedTimer || 0) > 0 || (this.timeStopTimer || 0) > 0 || (this.freezeTimer || 0) > 0 || (this.zeroGravityTimer || 0) > 0) return null;
        const st = this.state;
        if (st === 'crouch') {
            if (this.isP1 && this.manualCrouchGuard === false && this.guardStunTimer <= 0) return null;
            return 'crouch';
        }
        if (st !== 'idle' && st !== 'walk') return null;
        if (this.guardHold || this.guardStunTimer > 0) return 'stand';
        return null;
    }

    get isBlocking() {
        return this.guardStance !== null;
    }

    set isBlocking(val) {
        this.guardHold = !!val;
    }

    get isDown() {
        return this.state === 'knockdown' || this.state === 'wakeup';
    }

    get isVulnerableToCounter() {
        return this.state === 'attack' && this.attackType === 'special' && this.attackFrame < 15;
    }

    getMoveData(type) {
        return getCharacterMoveData(this.id, type, this.inkBlindTimer || 0);
    }

    getCurrentMove() {
        return getCharacterMoveVariant(this.id, this.attackVariant || this.attackType || 'light', this.inkBlindTimer || 0);
    }

    // 鉄拳風・方向＋ボタン分岐ヘルパー（無限防止の回数制限＆7段目自動〆込み）
    _pickDirectionalChainTarget(curVariant, type) {
        const route = MOVE_CHAIN_ROUTES[curVariant];
        if (!route) return null;
        if (type === 'super') return route.super || null;

        let target = null;
        if (type === 'heavy') {
            if (this.inputDown && route.downHeavy) target = route.downHeavy;
            else if (this.inputForward && route.fwdHeavy) target = route.fwdHeavy;
            else target = route.heavy || null;
        } else if (type === 'light') {
            if (this.inputDown && route.downLight) target = route.downLight;
            else target = route.light || null;
        }
        if (!target) return null;

        // 無限コンボ防止：6段目以降の次は自動で〆技へ、また同一中継技の過度なループを防止
        const used = this.chainUsedRelays || {};
        const nextStep = (this.chainStepCount || 0) + 1;
        if (nextStep >= 6 && (target === 'chainLight' || target === 'chainLow' || target === 'chainFwd' || target === 'comboHeavy' || target === 'lowLight')) {
            target = (type === 'light') ? 'light3' : 'comboFinish';
        } else if (target === 'chainLow' && (used.chainLow || 0) >= 1) {
            target = 'comboFinish';
        } else if (target === 'chainFwd' && (used.chainFwd || 0) >= 1) {
            target = 'comboFinish';
        } else if (target === 'comboHeavy' && (used.comboHeavy || 0) >= 1) {
            target = 'comboFinish';
        } else if (target === 'chainLight' && (used.chainLight || 0) >= 2) {
            target = 'light3';
        }
        return target;
    }

    // 方向入力 + ボタン（+ 連携中の技 / 直後連携猶予）から技バリエーションを決定する
    resolveAttackVariant(type) {
        if (type === 'special' || type === 'super') return type;
        if (this.state === 'knockdown' || (this.state === 'wakeup' && this.wakeupType === 'stand')) return 'wakeupAtk';
        if (this.state === 'attack') {
            const cur = this.attackVariant || this.attackType;
            const picked = this._pickDirectionalChainTarget(cur, type);
            if (picked) return picked;
            return type;
        }
        const nearGroundForChain = this.isGrounded || (Math.abs(this.y - GROUND_Y) <= 135);
        if (nearGroundForChain && this.chainWindowTimer > 0 && this.lastChainVariant) {
            const picked = this._pickDirectionalChainTarget(this.lastChainVariant, type);
            if (picked && (type === 'light' || type === 'heavy')) return picked;
        }
        if (!this.isGrounded) return type === 'light' ? 'airLight' : 'airHeavy';
        if (this.isGrounded && (this.inputDown || this.state === 'crouch')) return type === 'light' ? 'lowLight' : 'lowHeavy';
        if (type === 'heavy' && this.inputForward && this.isGrounded) return 'fwdHeavy';
        return type;
    }

    _isVariantUsableNow(variant, fromChainGrace = false) {
        if (!isValidMoveVariant(variant)) return false;
        if (variant === 'airLight' || variant === 'airHeavy') return !this.isGrounded;
        if (variant === 'lowLight' || variant === 'lowHeavy' || variant === 'fwdHeavy') return this.isGrounded;
        if (fromChainGrace && ['light2', 'light3', 'comboHeavy', 'chainLight', 'chainLow', 'chainFwd', 'heavy2', 'comboFinish'].includes(variant)) {
            return this.isGrounded || Math.abs(this.y - GROUND_Y) <= 135;
        }
        return NEUTRAL_START_VARIANTS.includes(variant);
    }

    startAttack(type, variantHint = null, cmdMeta = null) {
        if (typeof isOnlineActive === 'function' && isOnlineActive() && gameState === 'playing') {
            return handleOnlineStartAttack(this, type, variantHint);
        }
        return this._executeAttackCore(type, variantHint, false, cmdMeta);
    }

    // forced = オンラインで相手端末が確定させた技をそのまま再現する（連携判定のズレ防止）
    _executeAttackCore(type, variantHint = null, forced = false, cmdMeta = null) {
        if (type === 'light' && this.freezeTimer > 0 && this.freezeMashable && this.freezeSource === 'vending') {
            tryMashBreakFreeze(this);
            return false;
        }
        if (this.timeStopTimer > 0 || this.freezeTimer > 0 || this.zeroGravityTimer > 0 || this.buriedTimer > 0) return false;
        if (this.state === 'hit' || this.state === 'dizzy' || this.state === 'ko') return false;
        if (!forced && this.guardStunTimer > 0) return false;

        if (this.infectionTimer > 0 && this.infectedSealedMove === type) {
            sfx.block();
            const moveLabelMap = { light: '弱', heavy: '強', special: '崩', super: '超必殺' };
            spawnCallout(`🦠 感染封印中!!【${moveLabelMap[type] || type}】使用不可`, this.x, this.y - 145, '#a3e635');
            return false;
        }
        if (type === 'special' && this.breakCooldown > 0) return false;
        if (type === 'super' && this.meter < 100) return false;

        // ダウン中 / 起き上がり中: 弱・強ボタンで起き上がり反撃のみ（無敵なし）
        if (this.state === 'knockdown' || this.state === 'wakeup') {
            if (type !== 'light' && type !== 'heavy') return false;
            if (!forced) {
                if (this.state === 'knockdown' && (!this.isGrounded || this.knockdownElapsed < DOWN_OPTION_DELAY)) return false;
                if (this.state === 'wakeup' && this.wakeupType !== 'stand') return false;
            }
            variantHint = 'wakeupAtk';
        }

        let variant;
        const fromChainGrace = (this.state !== 'attack' && this.chainWindowTimer > 0 && !!this.lastChainVariant);
        if (variantHint && isValidMoveVariant(variantHint) && MOVE_VARIANT_BASE[variantHint] === type) {
            variant = variantHint;
        } else {
            variant = this.resolveAttackVariant(type);
        }

        const wasAttackingChain = (this.state === 'attack');
        let isChainedStart = false;
        if (this.state === 'attack') {
            const cur = this.attackVariant || this.attackType;
            const route = MOVE_CHAIN_ROUTES[cur] || {};
            const routeTargets = Object.values(route);
            const curMove = this.getCurrentMove();
            const contactOk = (this.hasHit && !this.wasEvaded && this.attackFrame >= curMove.startup)
                || (type === 'super' && !this.wasEvaded && this.attackFrame >= curMove.startup);
            const blockedFinisher = this.wasBlocked && ['heavy', 'heavy2', 'comboFinish', 'fwdHeavy', 'lowHeavy', 'light3', 'wakeupAtk'].includes(cur);
            // ガードされた時は中盤以降の多段延長を禁止（攻めっぱなしハメ防止）
            const blockedDeepChain = this.wasBlocked && ['comboHeavy', 'chainLight', 'chainLow', 'chainFwd'].includes(cur) && type !== 'super';
            if (forced) {
                isChainedStart = true;
            } else if ((routeTargets.includes(variant) || ['comboFinish', 'light3', 'heavy2'].includes(variant)) && contactOk && !blockedDeepChain && !(variant === 'super' && blockedFinisher)) {
                isChainedStart = true;
            } else {
                if (!forced && !this.hasHit && this.attackFrame <= curMove.activeEnd && routeTargets.length > 0 && type !== 'special') {
                    this.bufferedAttack = { type, variantHint, timer: 12 };
                }
                return false;
            }
        } else if (variant !== 'wakeupAtk' && !this._isVariantUsableNow(variant, fromChainGrace)) {
            variant = type;
        } else if (fromChainGrace && ['light2', 'light3', 'comboHeavy', 'chainLight', 'chainLow', 'chainFwd', 'heavy2', 'comboFinish'].includes(variant)) {
            isChainedStart = true;
        }

        const wasDown = (this.state === 'knockdown' || this.state === 'wakeup');
        const nowFrameLink = (typeof frameCounter !== 'undefined' ? frameCounter : 0);
        const framesSinceContact = nowFrameLink - (this.lastHitContactAtGlobal || -999);
        const isJustLink = !!(isChainedStart && !forced && type !== 'super' && framesSinceContact >= 2 && framesSinceContact <= 15);
        if (isChainedStart && !this.isGrounded && variant !== 'airLight' && variant !== 'airHeavy' && Math.abs(this.y - GROUND_Y) <= 135) {
            this.y = GROUND_Y;
            this.vy = 0;
            this.isGrounded = true;
        }
        // コンボ〆技（ダウン技）からの超必殺キャンセル・直後追撃：手動でも確実にダウン中の相手へ繋がるよう追撃フラグON
        this._superChaseKnockdown = !!(type === 'super' && (isChainedStart || fromChainGrace || (nowFrameLink - (this.lastHitContactAtGlobal || -999)) <= 32));
        if (isChainedStart) {
            this.chainStepCount = Math.min(8, (this.chainStepCount || 0) + 1);
            this.chainUsedRelays = this.chainUsedRelays || {};
            if (['comboHeavy', 'chainLight', 'chainLow', 'chainFwd'].includes(variant)) {
                this.chainUsedRelays[variant] = (this.chainUsedRelays[variant] || 0) + 1;
            }
        } else {
            this.chainStepCount = 0;
            this.chainUsedRelays = {};
        }
        if (isJustLink) {
            this.justLinkMult = 1.10;
            this.justLinkFlashTimer = 14;
            if (typeof playJustLinkSE === 'function') playJustLinkSE(this.chainStepCount);
            if (typeof spawnHitSparks === 'function') spawnHitSparks(this.x + this.facing * 26, this.y - 105, '#fef08a', 10);
            if (typeof spawnCallout === 'function' && this.chainStepCount >= 2) {
                spawnCallout(`✨ JUST LINK!! (${this.chainStepCount + 1}段目)`, this.x, this.y - 196, '#fef08a');
            }
        } else {
            this.justLinkMult = 1.0;
        }
        this.state = 'attack';
        this.attackType = type;
        this.attackVariant = variant;
        this.attackFrame = isJustLink ? 1 : 0;
        this.attackSerial = (this.attackSerial || 0) + 1;
        this.hasHit = false;
        this.recoveryPenalty = 0;
        this.wasBlocked = false;
        this.wasEvaded = false;
        this.whiffPenaltyApplied = false;
        this.guardHold = false;
        this.chainWindowTimer = 0;
        this.lastChainVariant = null;
        this.bufferedAttack = null;
        const hadDashMomentum = (this.isDashing && this.dashDir === this.facing) || (this.dashMomentumTimer || 0) > 0;
        this._dashAttackBonus = (hadDashMomentum && this.isGrounded && type !== 'super') ? 4.4 : 0;
        this.isDashing = false;
        this.dashDir = 0;
        this.dashMomentumTimer = 0;
        if (cmdMeta && (cmdMeta.dmgMult || 1) > 1.0) {
            this.commandBonusMult = cmdMeta.dmgMult;
            this.commandMeterMult = cmdMeta.mtrMult || 1.0;
            this.commandBonusExpiry = (typeof frameCounter !== 'undefined' ? frameCounter : 0) + (type === 'super' ? 120 : 95);
            this.commandBonusLabel = cmdMeta.label || '⚡ COMMAND!!';
            this.commandFlashTimer = 20;
            this.commandFlashColor = cmdMeta.color || '#fde047';
            if (typeof playSfCommandSE === 'function') {
                playSfCommandSE(cmdMeta.code || 'QCF');
            }
            if (typeof triggerSfCommandBanner === 'function') {
                triggerSfCommandBanner(cmdMeta);
            }
            if (typeof spawnImpactRing === 'function') {
                spawnImpactRing(this.x, this.y - 105, cmdMeta.color || '#fde047', '#ffffff', 125, 6.0, 15);
                spawnImpactRing(this.x, this.y - 105, '#ffffff', cmdMeta.color || '#fde047', 72, 4.0, 11);
            }
            if (typeof spawnHitSparks === 'function') {
                spawnHitSparks(this.x + this.facing * 24, this.y - 105, cmdMeta.color || '#fde047', 18);
            }
            if (typeof spawnCallout === 'function') {
                spawnCallout(this.commandBonusLabel, this.x, this.y - 218, cmdMeta.color || '#fde047');
            }
        } else {
            this.commandBonusMult = 1.0;
            this.commandMeterMult = 1.0;
            this.commandBonusExpiry = 0;
            this.commandBonusLabel = null;
        }

        if (variant === 'wakeupAtk') {
            // 起き上がり反撃は無敵なし
            this.invincibleTimer = 0;
            this.knockdownTimer = 0;
            this.wakeupTimer = 0;
            this.wakeupType = null;
            if (wasDown) spawnCallout('⤴ 起き上がり反撃!!', this.x, this.y - 150, '#fb923c');
        }

        if (type === 'special') {
            this.breakCooldown = BREAK_COOLDOWN_MAX;
        } else if (type === 'super') {
            this.meter = 0;
            sfx.superFlash();
            triggerSuperFreeze(this);
        }

        const opponent = this.isP1 ? player2 : player1;
        if (type === 'super' && this._superChaseKnockdown && opponent && opponent.hp > 0 && opponent.state === 'knockdown' && (opponent.knockdownElapsed || 0) <= 26) {
            opponent.invincibleTimer = 0;
            opponent.state = 'hit';
            opponent.stateTimer = Math.max(opponent.stateTimer || 0, 44);
            opponent.vx *= 0.25;
            opponent.vy = Math.min(opponent.vy || 0, -2.5);
        }
        this._triggerAttackStartAudioAndGimmick(type, opponent);

        if (this.id === 'aiki') {
            if (type === 'super') {
                this.activeSuperSwellLevel = this.eyeSwellLevel;
                this._superLaserHitsDealt = 0;
                this._superLaserNextTickFrame = 0;
                const lv = this.activeSuperSwellLevel;
                if (typeof sfx.aikiEyeBeamSound === 'function') sfx.aikiEyeBeamSound(lv);
                spawnCallout(lv >= 4 ? '🐟⚡ 出目金MAX・極太眼球ビーム!!' : `👁️⚡ 出目金・眼球ビーム (腫れLv.${lv})!!`, this.x, this.y - 215, lv >= 3 ? '#f43f5e' : '#fde047');
            } else if (variant === 'special' || variant === 'fwdHeavy') {
                if (typeof sfx.aikiPhoneRingSound === 'function') sfx.aikiPhoneRingSound();
                if (typeof aikiSummons !== 'undefined') {
                    if (aikiSummons.length >= 4) aikiSummons.shift();
                    aikiSummons.push({
                        kind: 'saunaManager',
                        owner: this,
                        x: this.x - this.facing * 70,
                        targetX: this.x + this.facing * 115,
                        y: GROUND_Y,
                        facing: this.facing,
                        frame: 0,
                        maxFrames: variant === 'special' ? 36 : 28,
                        isBreak: variant === 'special'
                    });
                }
            } else if (variant === 'lowHeavy') {
                if (typeof aikiSummons !== 'undefined') {
                    if (aikiSummons.length >= 4) aikiSummons.shift();
                    aikiSummons.push({
                        kind: 'badFriend',
                        owner: this,
                        x: this.x + this.facing * 78,
                        y: GROUND_Y,
                        facing: this.facing,
                        frame: 0,
                        maxFrames: 30
                    });
                }
            }
        }

        const startedMove = this.getCurrentMove();
        if (startedMove) {
            if (startedMove.hopVy && this.isGrounded) {
                this.vy = startedMove.hopVy;
                this.isGrounded = false;
            }
            if (startedMove.diveVy) {
                if (this.id === 'dragon') this.isFlying = false;
                this.vx = this.facing * (startedMove.diveVx || 9.0);
                this.vy = startedMove.diveVy;
            }
            if (this.id === 'dragon' && variant === 'airHeavy') {
                sfx.dragonRoarBreath();
            }
            this.moveToast = {
                name: startedMove.name,
                variant: variant,
                hitLevel: startedMove.hitLevel || (startedMove.isGuardBreak ? 'mid' : 'high'),
                isGuardBreak: !!startedMove.isGuardBreak,
                causesKnockdown: !!startedMove.causesKnockdown,
                isSuper: !!startedMove.isSuper,
                archetype: startedMove.archetype || getCharacterArchetype(this.id),
                timer: 56,
                maxTimer: 56
            };
            if (this.isP1 && typeof recordChallengeMoveUsed === 'function') recordChallengeMoveUsed(type);
            if (typeof trainingOnMoveStart === 'function') trainingOnMoveStart(this, variant, startedMove);
            if (typeof BABCharRegistry !== 'undefined') {
                BABCharRegistry.runOnAttack(this, opponent, variant, startedMove, type);
            }
        }
        return true;
    }

    // ダウン（吹き飛び）開始
    enterKnockdown(attacker, silent = false) {
        if (this.hp <= 0 || this.state === 'ko') return;
        if ((this.buriedTimer || 0) > 0) {
            this.buriedTimer = 0;
            this.buryImmuneTimer = Math.max(this.buryImmuneTimer || 0, 210);
        }
        this.state = 'knockdown';
        this.attackType = null;
        this.attackVariant = null;
        this.stateTimer = 0;
        this.knockdownTimer = KNOCKDOWN_FRAMES;
        this.knockdownElapsed = 0;
        this.knockdownLanded = false;
        this.wakeupTimer = 0;
        this.wakeupType = null;
        this.invincibleTimer = KNOCKDOWN_FRAMES + WAKEUP_INVULN_FRAMES;
        this.consecutiveHits = 0;
        this.guardStunTimer = 0;
        this.guardPushVx = 0;
        this.guardHold = false;
        this.chainWindowTimer = 0;
        this.lastChainVariant = null;
        this.bufferedAttack = null;
        this.isFlying = false;
        this.cpuDownDecision = null;
        this.downSyncGrace = 15;
        const dir = attacker ? attacker.facing : -this.facing;
        if (Math.abs(this.vx) < 4) this.vx = dir * 8;
        this.vy = Math.min(this.vy, -6.5);
        if (this.y >= GROUND_Y - 0.5) this.y = GROUND_Y - 1;
        if (!silent) {
            spawnCallout('⬇ DOWN!!', this.x, this.y - 150, '#f97316');
        }
    }

    // 起き上がり開始（'stand' = その場起き / 'roll' = 後方受け身）
    startWakeup(type = 'stand', awayDir = null) {
        this.state = 'wakeup';
        this.wallBounceUsed = false;
        this.wallBounceArmed = false;
        this.wallBounceTimer = 0;
        this.wallBounceGraceHits = 0;
        this.wakeupType = type;
        this.knockdownTimer = 0;
        if (type === 'roll') {
            this.wakeupTimer = BACKROLL_FRAMES;
            this.invincibleTimer = BACKROLL_FRAMES;
            const dir = awayDir !== null ? awayDir : -this.facing;
            this.vx = dir * 9.5;
        } else {
            this.wakeupTimer = WAKEUP_FRAMES;
            this.invincibleTimer = WAKEUP_INVULN_FRAMES;
            this.vx = 0;
        }
    }

    // ダウン中に後ろ入力 → 後方受け身
    tryBackRoll(opponent) {
        if (this.state !== 'knockdown' || !this.isGrounded || this.knockdownElapsed < DOWN_OPTION_DELAY) return false;
        if (this.timeStopTimer > 0 || this.freezeTimer > 0 || this.zeroGravityTimer > 0 || this.buriedTimer > 0) return false;
        const awayDir = opponent ? (opponent.x >= this.x ? -1 : 1) : -this.facing;
        this.startWakeup('roll', awayDir);
        sfx.whoosh();
        spawnCallout('↩ 後方受け身!!', this.x, this.y - 140, '#38bdf8');
        return true;
    }

    // ガード開始から6F以内か（ガード連打による乱用は JUST_GUARD_REARM で抑止）
    canJustGuard() {
        if (!this.guardStance) return false;
        if (this.guardHeldFrames === 0) return this.framesSinceGuard >= JUST_GUARD_REARM;
        return this.jgEligible && this.guardHeldFrames <= JUST_GUARD_WINDOW;
    }

    _tickGuardTracking() {
        if (this.guardStance) {
            if (this.guardHeldFrames === 0) {
                this.jgEligible = this.framesSinceGuard >= JUST_GUARD_REARM;
            }
            this.guardHeldFrames++;
            this.framesSinceGuard = 0;
        } else {
            this.guardHeldFrames = 0;
            this.framesSinceGuard = Math.min(999, (this.framesSinceGuard || 0) + 1);
        }
    }

    _triggerAttackStartAudioAndGimmick(type, opponent) {
        const id = this.id;
        if (id === 'musashi') {
            sfx.katanaSlashSound();
        } else if (id === 'father') {
            sfx.godDemonBellSound();
        } else if (id === 'matron') {
            sfx.matronReflectSound();
        } else if (id === 'gensan') {
            sfx.wokSizzleSound();
            if (type === 'special' || type === 'super') {
                const oilX = Math.max(STAGE_LEFT + 60, Math.min(STAGE_RIGHT - 60, this.x + this.facing * 125));
                gensanChiliPools.push({ owner: this, x: oilX, radius: 78, timer: 300 });
                if (gensanChiliPools.length > 2) gensanChiliPools.shift();
                spawnCallout('🌶️ 激辛ラー油スリップ床設置!!', oilX, GROUND_Y - 120, '#f97316');
            }
        } else if (id === 'kraken') {
            sfx.krakenInkSound();
        } else if (id === 'drskull') {
            sfx.boneRattleSound();
        } else if (id === 'totonoi') {
            sfx.saunaSteamSound();
        } else if (id === 'stretcher') {
            sfx.stretcherSirenSound();
        } else if (id === 'roentgen') {
            sfx.xrayFlashSound();
        } else if (id === 'traffic') {
            sfx.trafficBuzzerSound();
            if (type === 'special' || type === 'super') {
                this.trafficColor = 'red';
                this.trafficCycleTimer = 0;
            }
        } else if (id === 'slotjack') {
            sfx.slotSpinSound();
            const roll = Math.random();
            if (type === 'super' || roll < 0.24) {
                this.slotReels = ['7', '7', '7'];
                this.slotFeverTimer = 240;
                sfx.superFlash();
                spawnCallout('🎰 777 JACKPOT!! 4秒間FEVER(攻撃1.6倍)!!', this.x, this.y - 185, '#fde047');
            } else if (roll < 0.50) {
                this.slotReels = ['🍒', '🍒', '🍒'];
                const healHp = Math.min(this.maxHp - this.hp, 48);
                if (healHp > 0) {
                    this.hp += healHp;
                    this.displayHp = Math.max(this.displayHp, this.hp);
                    spawnCallout(`🍒 チェリー揃い!! HP +${Math.round(healHp)}回復!`, this.x, this.y - 175, '#4ade80');
                }
            } else if (roll < 0.76) {
                this.slotReels = ['🔔', '🔔', '🔔'];
                this.meter = Math.min(100, this.meter + 35);
                spawnCallout('🔔 ベル揃い!! 超必殺ゲージ +35%!!', this.x, this.y - 175, '#facc15');
            } else {
                this.slotReels = ['💀', '💀', '💀'];
                if (opponent && opponent.hp > 0) {
                    opponent.burnTimer = 150;
                    spawnCallout('💀 ドクロ揃い!! 敵に呪毒スリップ付与!!', opponent.x, opponent.y - 175, '#c084fc');
                }
            }
        } else if (id === 'abyss') {
            sfx.abyssGravitySound();
            if (opponent && (type === 'heavy' || type === 'special' || type === 'super')) {
                const pullTarget = this.x + this.facing * 85;
                opponent.x += (pullTarget - opponent.x) * 0.55;
                spawnCallout('🕳️ 事象の地平線・超重力吸引!!', opponent.x, opponent.y - 170, '#e879f9');
            }
        } else if (id === 'helios') {
            sfx.heliosFlareSound();
            if (opponent && (type === 'heavy' || type === 'special' || type === 'super')) {
                opponent.vx = this.facing * 16;
                spawnCallout('☀️ 太陽風プラズマバースト!!', opponent.x, opponent.y - 175, '#fde047');
            }
        } else if (id === 'phantom') {
            sfx.phantomWaveSound();
        } else if (id === 'chronos') {
            sfx.chronosBellSound();
        } else if (id === 'pulserobo') {
            sfx.defibShockSound();
            if ((type === 'heavy' || type === 'special' || type === 'super') && opponent) {
                const targetX = this.x + this.facing * 95;
                opponent.x += (targetX - opponent.x) * 0.68;
                spawnCallout('🧲 超磁力マグネット吸引!!', opponent.x, opponent.y - 165, '#2dd4bf');
            }
        } else if (id === 'vending') {
            sfx.vendingClankSound();
        } else if (id === 'doppel') {
            sfx.phantomWaveSound();
            if (type === 'special' && opponent) {
                this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, opponent.x - this.facing * 75));
                spawnCallout('🃏 シャドウ瞬間移動!!', this.x, this.y - 165, '#c084fc');
            }
            if (type !== 'super' && opponent) {
                const moveData = this.getCurrentMove();
                doppelShadowQueue.push({
                    attacker: this,
                    target: opponent,
                    timer: 18,
                    damage: Math.round(moveData.damage * 0.45),
                    range: moveData.range + 25
                });
            }
        } else if (id === 'gigapump') {
            sfx.demonRoar();
        } else if (id === 'venus') {
            sfx.venusSound();
            if (type === 'special' || type === 'super') {
                this.venusBombQueued = true;
            }
        } else if (type === 'special' || type === 'super') {
            if (id === 'gallo') sfx.roosterCrow();
            else if (id === 'hanako') sfx.ghostScream();
            else if (id === 'keita') sfx.horseStampede();
            else if (id === 'ume') sfx.poisonBreath();
            else if (id === 'tyrant') sfx.bioFlop();
            else if (id === 'incho') sfx.moneyCar();
            else if (id === 'baby') sfx.babyZombieScream();
            else if (id === 'dragon') sfx.dragonRoarBreath();
            else if (id === 'bacteria') sfx.bacteriaSound();
            else if (id === 'maou') sfx.demonRoar();
            else if (type === 'special') sfx.whoosh();
        } else {
            if (id === 'incho') sfx.moneyCar();
            else if (id === 'baby') sfx.babyZombieScream();
            else if (id === 'dragon' && type === 'heavy') sfx.dragonRoarBreath();
            else if (id === 'bacteria') sfx.bacteriaSound();
            else sfx.whoosh();
        }
    }

    update(opponent) {
        const onlineActive = (typeof isOnlineActive === 'function' && isOnlineActive() && gameState === 'playing');
        if (onlineActive) {
            syncOnlinePadBeforeUpdate();
        }

        if (this.invincibleTimer > 0) this.invincibleTimer--;
        if (this.justGuardFlash > 0) this.justGuardFlash--;
        if (this.dashMomentumTimer > 0) this.dashMomentumTimer--;
        if (this.commandFlashTimer > 0) this.commandFlashTimer--;
        if (this.justLinkFlashTimer > 0) this.justLinkFlashTimer--;
        if (this.state !== 'walk') { this.isDashing = false; this.dashDir = 0; }
        if (this.downSyncGrace > 0) this.downSyncGrace--;
        if (this.buryImmuneTimer > 0) this.buryImmuneTimer--;
        if (this.buryCooldownTimer > 0) this.buryCooldownTimer--;
        if (this._swallowedTimer > 0) this._swallowedTimer--;
        if (this.customState) {
            if ((this.customState.halfPriceTimer || 0) > 0) this.customState.halfPriceTimer--;
            if ((this.customState.unfilteredTimer || 0) > 0) this.customState.unfilteredTimer--;
            if ((this.customState.overpricedTimer || 0) > 0) this.customState.overpricedTimer--;
        }

        if (typeof BABCharRegistry !== 'undefined' && BABCharRegistry.isRegistered(this.id)) {
            BABCharRegistry.runOnUpdate(this, opponent, 1 / 60);
        }

        if (this.id === 'aiki' && gameState === 'playing' && this.hp > 0) {
            const shurabaOn = (typeof isAikiShurabaMentalActive === 'function' && isAikiShurabaMentalActive(this));
            if (shurabaOn) {
                if (!this._shurabaAnnounced) {
                    this._shurabaAnnounced = true;
                    this._lastAnnouncedSwell = Math.max(1, this._lastAnnouncedSwell || 0);
                    spawnCallout('🔥 修羅場メンタル発動!! (Lv+20 / 5倍特盛鍋 / 腫れLv.1開始)', this.x, this.y - 220, '#fb7185');
                }
                if (this.animTime % 14 === 0 && typeof pushParticle === 'function') {
                    pushParticle({
                        x: this.x + (Math.random() - 0.5) * 44,
                        y: this.y - 35 - Math.random() * 115,
                        vx: (Math.random() - 0.5) * 1.1,
                        vy: -1.6 - Math.random() * 1.1,
                        color: (this.animTime % 28 === 0) ? '#fb7185' : '#fde047',
                        size: 3.4 + Math.random() * 2.2,
                        life: 18,
                        maxLife: 18
                    });
                }
            }
            const curSwell = this.eyeSwellLevel;
            if (curSwell > (this._lastAnnouncedSwell || 0)) {
                this._lastAnnouncedSwell = curSwell;
                if (curSwell === 4) {
                    spawnCallout('🐟💥 出目金MAX (腫れLv.4)!! 眼球ビーム最大出力!!', this.x, this.y - 215, '#f43f5e');
                } else if (curSwell >= 2) {
                    spawnCallout(`👁️ 目の腫れ Lv.${curSwell} (眼球ビーム強化!)`, this.x, this.y - 210, '#fb7185');
                }
            } else if (curSwell < (this._lastAnnouncedSwell || 0)) {
                this._lastAnnouncedSwell = curSwell;
            }
        }

        // Matron is immune to status ailments
        if (this.id === 'matron' && gameState === 'playing' && this.hp > 0) {
            this.timeStopTimer = 0;
            this.freezeTimer = 0;
            this.zeroGravityTimer = 0;
            this.buriedTimer = 0;
            this.infectionTimer = 0;
            this.burnTimer = 0;
            this.xrayExposedTimer = 0;
            this.inkBlindTimer = 0;
            this.saunaHeatStacks = 0;
            if (this.state === 'hit' || this.state === 'dizzy' || this.state === 'knockdown' || this.state === 'wakeup') {
                this.state = 'idle';
                this.stateTimer = 0;
                this.knockdownTimer = 0;
                this.wakeupTimer = 0;
                this.invincibleTimer = 0;
            }
        }

        if ((this.freezeMashShake || 0) > 0) this.freezeMashShake--;
        if (this.timeStopTimer > 0 || this.freezeTimer > 0) {
            const wasTimeStopped = this.timeStopTimer > 0;
            if (this.timeStopTimer > 0) {
                this.timeStopTimer--;
                if (this.state === 'knockdown' || this.state === 'wakeup') {
                    this.state = 'hit';
                    this.knockdownTimer = 0;
                    this.wakeupTimer = 0;
                }
                this.invincibleTimer = 0;
            }
            if (this.freezeTimer > 0) {
                this.freezeTimer--;
                if (this.freezeTimer <= 0) {
                    this.freezeTimer = 0;
                    this.freezeMashable = false;
                    this.freezeSource = null;
                    this.freezeMashShake = 0;
                }
            }
            this.vx = 0;
            this.vy = 0;
            if (wasTimeStopped && this.timeStopTimer === 0 && (this.timeStopStoredDamage || 0) > 0) {
                const storedDmg = Math.round(this.timeStopStoredDamage || 0);
                const storedHits = this.timeStopStoredHits || 0;
                const tsAttacker = this.timeStopAttacker || opponent;
                const storedSuper = !!this.timeStopStoredSuper;
                this.timeStopStoredDamage = 0;
                this.timeStopStoredHits = 0;
                this.timeStopAttacker = null;
                this.timeStopStoredSuper = false;
                if (gameState === 'playing' && this.hp > 0 && this.state !== 'ko') {
                    const prevHp = this.hp;
                    this.hp = Math.max(0, this.hp - storedDmg);
                    if (this.isP1 && storedDmg > 0) { if (typeof recordChallengeP1Damaged === 'function') recordChallengeP1Damaged(); if (typeof recordSurvivalP1Damaged === 'function') recordSurvivalP1Damaged(); }
                    sfx.hitHeavy();
                    if (typeof sfx.chronosBellSound === 'function') sfx.chronosBellSound();
                    shakeTime = Math.max(shakeTime, 20);
                    shakeMag = Math.max(shakeMag, 16);
                    hitStopFrames = Math.max(hitStopFrames, 7);
                    if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fde047', 10);
                    if (typeof spawnImpactRing === 'function') {
                        spawnImpactRing(this.x, this.y - 95, '#fde047', '#ef4444', 175, 8, 20);
                    }
                    spawnHitSparks(this.x, this.y - 95, '#fde047', 30);
                    spawnHitSparks(this.x, this.y - 95, '#ef4444', 18);
                    spawnCallout(`⏱️💥 そして時は動き出す!! (-${storedDmg} HP / ${storedHits}HIT)`, this.x, this.y - 195, '#fde047');
                    if (typeof BABCharRegistry !== 'undefined' && prevHp > this.hp) {
                        BABCharRegistry.runOnDamaged(this, tsAttacker, prevHp - this.hp, { name: 'TIME STOP解放', isSuper: storedSuper }, { isTimeStopRelease: true });
                    }
                    if (this.hp > 0 && this.id !== 'matron') {
                        const pushDir = tsAttacker ? (this.x >= tsAttacker.x ? 1 : -1) : -this.facing;
                        this.vx = pushDir * 15;
                        this.vy = -11.0;
                        this.enterKnockdown(tsAttacker, true);
                    }
                    if (onlineActive && tsAttacker) {
                        sendOnlineHitSync(tsAttacker, this, 24, this.hp > 0 ? 'knockdown' : 'hit');
                    }
                    checkKO(tsAttacker, this, { isSuper: storedSuper });
                }
            } else if (wasTimeStopped && this.timeStopTimer === 0 && this.state === 'hit' && this.hp > 0) {
                this.state = this.isGrounded ? 'idle' : 'jump';
            }
            if (this.displayHp > this.hp) {
                this.displayHp -= Math.max(1.5, (this.displayHp - this.hp) * 0.12);
            }
            if (this.isP1) updateFieldHazards();
            if (onlineActive) handleOnlinePostFighterUpdate(this, opponent, true);
            return;
        }

        if (this.zeroGravityTimer > 0) {
            this.zeroGravityTimer--;
            const targetFloatY = GROUND_Y - 108 + Math.sin(this.animTime * 0.18) * 14;
            this.y += (targetFloatY - this.y) * 0.16;
            this.vy = 0;
            this.vx *= 0.85;
            if (this.displayHp > this.hp) {
                this.displayHp -= Math.max(1.5, (this.displayHp - this.hp) * 0.12);
            }
            if (this.isP1) updateFieldHazards();
            if (onlineActive) handleOnlinePostFighterUpdate(this, opponent, true);
            return;
        }

        if ((this.buriedTimer || 0) > 0) {
            if (this.hp <= 0 || this.state === 'ko' || this.state === 'knockdown') {
                this.buriedTimer = 0;
                this.buryImmuneTimer = Math.max(this.buryImmuneTimer || 0, 210);
            } else {
                this.buriedTimer--;
                this.vx = 0;
                this.vy = 0;
                this.y = GROUND_Y;
                this.guardHold = false;
                this.attackType = null;
                this.attackVariant = null;
                this.guardStunTimer = 0;
                if (this.buriedTimer <= 0) {
                    this.buryImmuneTimer = 210;
                    if (this.hp > 0 && this.state !== 'ko') this.state = 'idle';
                    spawnHitSparks(this.x, GROUND_Y - 14, '#b45309', 10);
                    spawnCallout('💨 生き埋め脱出!! (埋め耐性3.5秒)', this.x, GROUND_Y - 135, '#fcd34d');
                } else {
                    if (this.displayHp > this.hp) {
                        this.displayHp -= Math.max(1.5, (this.displayHp - this.hp) * 0.12);
                    }
                    this.animTime++;
                    if (this.comboTimer > 0) {
                        this.comboTimer--;
                        if (this.comboTimer === 0) {
                            this.comboCount = 0;
                            this.comboDamage = 0;
                        }
                    }
                    if (this.isP1) updateFieldHazards();
                    if (onlineActive) handleOnlinePostFighterUpdate(this, opponent, true);
                    return;
                }
            }
        }

        if (this.xrayExposedTimer > 0) this.xrayExposedTimer--;
        if (this.inkBlindTimer > 0) {
            this.inkBlindTimer--;
            this.vx *= 0.72;
        }

        if (this.slotFeverTimer > 0) {
            this.slotFeverTimer--;
            if (this.baseAtkMult) {
                this.atkMult = Number((this.baseAtkMult * 1.55).toFixed(2));
            }
        } else if (this.id === 'slotjack' && this.baseAtkMult) {
            this.atkMult = this.baseAtkMult;
        }

        if (this.burnTimer > 0) {
            this.burnTimer--;
            if (this.hp > 1 && gameState === 'playing') {
                this.hp = Math.max(1, this.hp - 0.38);
            }
            if (this.animTime % 10 === 0) {
                particles.push({
                    x: this.x + (Math.random() - 0.5) * 40,
                    y: this.y - 50 - Math.random() * 60,
                    vx: (Math.random() - 0.5) * 1.5,
                    vy: -2.2,
                    color: '#f97316',
                    size: 4.5,
                    life: 16
                });
            }
        }

        if (this.id === 'traffic' && gameState === 'playing' && this.hp > 0) {
            this.trafficCycleTimer = (this.trafficCycleTimer || 0) + 1;
            if (this.redLightPenaltyCooldown > 0) this.redLightPenaltyCooldown--;
            const cMod = this.trafficCycleTimer % 420;
            const prevCol = this.trafficColor;
            this.trafficColor = cMod < 160 ? 'green' : (cMod < 290 ? 'yellow' : 'red');
            if (prevCol !== this.trafficColor) {
                sfx.trafficBuzzerSound();
            }
            if (this.trafficColor === 'green' && this.state === 'walk') {
                this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x + this.vx * 0.38));
            } else if (this.trafficColor === 'yellow') {
                this.meter = Math.min(100, this.meter + 0.32);
            } else if (
                this.trafficColor === 'red' &&
                opponent &&
                opponent.hp > 0 &&
                opponent.id !== 'matron' &&
                !opponent.isDown &&
                (opponent.invincibleTimer || 0) <= 0 &&
                this.redLightPenaltyCooldown <= 0
            ) {
                const oppMovingForward = (opponent.state === 'walk' && (opponent.vx * opponent.facing) > 0.5);
                const oppNormalAttacking = (opponent.state === 'attack' && opponent.attackType !== 'super' && opponent.attackFrame === 2);
                if (oppMovingForward || oppNormalAttacking) {
                    this.redLightPenaltyCooldown = 95;
                    sfx.defibShockSound();
                    const penDmg = Math.round(42 * (this.atkMult || 1));
                    opponent.hp = Math.max(1, opponent.hp - penDmg);
                    opponent.state = 'hit';
                    opponent.stateTimer = 18;
                    opponent.vx = -opponent.facing * 10;
                    shakeTime = 10; shakeMag = 9;
                    spawnHitSparks(opponent.x, opponent.y - 100, '#ef4444', 20);
                    spawnCallout(`🚦 赤信号無視!! 違反雷撃カウンター (-${penDmg} HP)`, opponent.x, opponent.y - 185, '#ef4444');
                }
            }
        }

        if (this.id === 'abyss' && gameState === 'playing' && this.hp > 0 && opponent && opponent.hp > 0) {
            const distToOpp = this.x - opponent.x;
            if (Math.abs(distToOpp) > 85) {
                opponent.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, opponent.x + Math.sign(distToOpp) * 1.15));
            }
        }

        if (this.id === 'helios' && gameState === 'playing' && this.hp > 0 && opponent && opponent.hp > 1) {
            const distH = Math.abs(this.x - opponent.x);
            if (distH < 245 && !opponent.isDown && (opponent.invincibleTimer || 0) <= 0) {
                opponent.hp = Math.max(1, opponent.hp - 0.45);
                if (this.animTime % 14 === 0) {
                    particles.push({
                        x: opponent.x + (Math.random() - 0.5) * 44,
                        y: opponent.y - 60 - Math.random() * 60,
                        vx: (Math.random() - 0.5) * 2,
                        vy: -2.6,
                        color: '#fde047',
                        size: 5,
                        life: 16
                    });
                }
            }
        }

        if (this.id === 'gigapump' && this.baseAtkMult) {
            const lostRatio = Math.max(0, Math.min(1, 1 - (this.hp / Math.max(1, this.maxHp))));
            this.atkMult = Number((this.baseAtkMult * (1 + lostRatio * 0.5)).toFixed(2));
        }

        this.animTime++;

        if (!onlineActive) {
            this._tickGuardTracking();
        }

        // Guard Stun & Guardback slide decay
        if (this.guardStunTimer > 0) {
            this.guardStunTimer--;
        }
        if (Math.abs(this.guardPushVx) > 0.2) {
            this.x += this.guardPushVx;
            this.guardPushVx *= 0.78;
            if (Math.abs(this.guardPushVx) <= 0.2) this.guardPushVx = 0;
        }

        // Chain grace window decay (allow idle/crouch/walk AND brief hop-landing 'jump' so 6段目飛び膝→7段目が絶対に切れない)
        const isHopChainLanding = (this.state === 'jump' && this.chainWindowTimer > 0 && Math.abs(this.y - GROUND_Y) <= 135);
        if (this.state === 'idle' || this.state === 'crouch' || this.state === 'walk' || isHopChainLanding) {
            if (this.chainWindowTimer > 0) {
                this.chainWindowTimer--;
                if (this.chainWindowTimer <= 0) {
                    this.lastChainVariant = null;
                    this.chainStepCount = 0;
                    this.chainUsedRelays = {};
                }
            } else {
                this.chainStepCount = 0;
                this.chainUsedRelays = {};
            }
        } else if (this.state !== 'attack') {
            this.chainWindowTimer = 0;
            this.lastChainVariant = null;
            this.bufferedAttack = null;
            this.chainStepCount = 0;
            this.chainUsedRelays = {};
        }

        // Consecutive hit counter resets once out of hitstun
        if (this.state === 'idle' || this.state === 'walk' || this.state === 'jump' || this.state === 'crouch' || this.state === 'attack') {
            this.consecutiveHits = 0;
        }

        // Bacteria Passive: Cell regeneration
        if (this.id === 'bacteria' && gameState === 'playing' && this.hp > 0 && this.hp < this.maxHp && this.state !== 'ko') {
            this.hp = Math.min(this.maxHp, this.hp + 0.24);
            if (this.animTime % 18 === 0) {
                particles.push({
                    x: this.x + (Math.random() - 0.5) * 65,
                    y: this.y - 25 - Math.random() * 90,
                    vx: (Math.random() - 0.5) * 1.2,
                    vy: -1.8 - Math.random() * 1.4,
                    color: '#4ade80',
                    size: 4 + Math.random() * 3.5,
                    life: 20
                });
            }
        }

        // Bacteria Virus Infection Tick & Clean Recovery (no input-global hack!)
        const hadInfection = (this.infectionTimer || 0) > 0;
        if (this.infectionTimer > 0) {
            this.infectionTimer--;
            if (this.hp > 1 && gameState === 'playing') {
                const infDrain = this.isP1 ? 0.25 : 0.40;
                this.hp = Math.max(1, this.hp - infDrain);
            }
            if (this.animTime % 9 === 0) {
                particles.push({
                    x: this.x + (Math.random() - 0.5) * 48,
                    y: this.y - 50 - Math.random() * 75,
                    vx: (Math.random() - 0.5) * 1.8,
                    vy: -2.0 - Math.random() * 1.5,
                    color: (this.animTime % 18 === 0) ? '#a3e635' : '#c084fc',
                    size: 4 + Math.random() * 3.5,
                    life: 18
                });
            }
        }
        if ((this.infectionTimer || 0) <= 0 && (this.infectedSealedMove || hadInfection)) {
            this.infectionTimer = 0;
            this.infectedSealedMove = null;
            if (hadInfection) {
                spawnCallout('✨ ウイルス感染解除！', this.x, this.y - 145, '#38bdf8');
            }
        }

        if (this.breakCooldown > 0) {
            if (gameMode !== 'vs' && this.debuffTimer > 0 && this.activeDebuff === 'blue' && this.animTime % 2 === 0) {
                // Blue aura debuff slows Guard Break cooldown recovery
            } else {
                this.breakCooldown--;
            }
        }

        if (gameMode === 'vs' && !(onlineActive && typeof onlineUseUpgrades !== 'undefined' && onlineUseUpgrades)) {
            this.activeDebuff = null;
            this.debuffTimer = 0;
        } else if (gameMode !== 'vs' && !this.isP1 && equippedAuraId === 'gold') {
            this.activeDebuff = 'gold';
            this.debuffTimer = 10;
        }

        if (this.debuffTimer > 0) {
            this.debuffTimer--;
            if (this.activeDebuff === 'purple') {
                if (this.hp > 1 && gameState === 'playing') {
                    this.hp = Math.max(1, this.hp - 0.32);
                }
                this.meter = Math.max(0, this.meter - 0.16);
                if (this.animTime % 10 === 0) {
                    particles.push({
                        x: this.x + (Math.random() - 0.5) * 44,
                        y: this.y - 60 - Math.random() * 70,
                        vx: (Math.random() - 0.5) * 1.5,
                        vy: -2.2 - Math.random() * 1.5,
                        color: '#c084fc',
                        size: 4 + Math.random() * 3,
                        life: 18
                    });
                }
            } else if (this.activeDebuff === 'blue' && this.animTime % 12 === 0) {
                particles.push({
                    x: this.x + (Math.random() - 0.5) * 40,
                    y: this.y - 50 - Math.random() * 70,
                    vx: (Math.random() - 0.5) * 1.2,
                    vy: 1.5,
                    color: '#38bdf8',
                    size: 3.5 + Math.random() * 3,
                    life: 16
                });
            } else if (this.activeDebuff === 'crimson' && this.animTime % 12 === 0) {
                particles.push({
                    x: this.x + (Math.random() - 0.5) * 42,
                    y: this.y - 50 - Math.random() * 70,
                    vx: (Math.random() - 0.5) * 1.6,
                    vy: -2.0,
                    color: '#ef4444',
                    size: 4 + Math.random() * 3,
                    life: 16
                });
            }
            if (this.debuffTimer <= 0 && !(gameMode !== 'vs' && equippedAuraId === 'gold' && !this.isP1)) {
                this.activeDebuff = null;
            }
        }

        if (this.comboTimer > 0) {
            this.comboTimer--;
            if (this.comboTimer === 0) {
                this.comboCount = 0;
                this.comboDamage = 0;
            }
        }
        if (this.moveToast && this.moveToast.timer > 0) {
            this.moveToast.timer--;
            if (this.moveToast.timer <= 0) this.moveToast = null;
        }
        if (this.displayHp > this.hp) {
            this.displayHp -= Math.max(1.5, (this.displayHp - this.hp) * 0.12);
        }

        if (this.state === 'idle' || this.state === 'walk' || this.state === 'crouch' || this.isFlying) {
            if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
        }

        if ((this.state === 'attack' || this.state === 'knockdown' || (this.state === 'wakeup' && this.wakeupType === 'roll') || Math.abs(this.vx) > 6.5 || !this.isGrounded) && this.animTime % 2 === 0) {
            this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, alpha: 0.42 });
            if (this.afterimages.length > 4) this.afterimages.shift();
        }
        for (let i = this.afterimages.length - 1; i >= 0; i--) {
            this.afterimages[i].alpha -= 0.09;
            if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
        }

        if (this.state === 'dizzy') {
            this.dizzyTimer--;
            this.vx *= 0.8;
            if (this.dizzyTimer <= 0) this.state = 'idle';
        } else if (this.state === 'hit') {
            this.stateTimer--;
            this.vx *= (this.wallBounceTimer > 0 && !this.isGrounded) ? 0.94 : 0.82;
            if (this.stateTimer <= 0 && this.isGrounded) {
                this.state = this.hp <= 0 ? 'ko' : 'idle';
                if (this.state === 'idle') {
                    this.wallBounceUsed = false;
                    this.wallBounceArmed = false;
                    this.wallBounceTimer = 0;
                    this.wallBounceGraceHits = 0;
                }
            }
        } else if (this.state === 'knockdown') {
            this.vx *= this.isGrounded ? 0.78 : 0.95;
            if (this.isGrounded) {
                this.knockdownElapsed++;
                this.knockdownTimer--;
                if (this.knockdownTimer <= 0) {
                    this.startWakeup('stand');
                }
            }
        } else if (this.state === 'wakeup') {
            this.wakeupTimer--;
            if (this.wakeupType === 'roll') {
                if (this.wakeupTimer <= 6) this.vx *= 0.72;
            } else {
                this.vx *= 0.75;
            }
            if (this.wakeupTimer <= 0) {
                this.state = 'idle';
                this.wakeupType = null;
                this.vx = 0;
                if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
            }
        } else if (this.state === 'attack') {
            this.attackFrame++;
            const move = this.getCurrentMove();

            if (move.diveVy && this.attackFrame <= move.activeEnd + 2 && !this.isGrounded) {
                const slowMult = (this.debuffTimer > 0 && this.activeDebuff === 'blue') ? 0.6 : 1.0;
                this.vx = this.facing * (move.diveVx || 9.0) * slowMult;
                this.vy = Math.max(this.vy, move.diveVy);
            } else if (move.hoverAir && this.attackFrame <= move.activeEnd + 4 && !this.isGrounded) {
                this.vx *= 0.78;
                this.vy *= 0.55;
            } else if (this.id === 'aiki' && this.attackType === 'super') {
                this.vx *= 0.55;
            } else if (!move.keepMomentum) {
                if (this.attackFrame >= move.startup && this.attackFrame <= move.activeEnd) {
                    const slowMult = (this.debuffTimer > 0 && this.activeDebuff === 'blue') ? 0.6 : 1.0;
                    const dashBonus = (this._dashAttackBonus || 0);
                    this.vx = this.facing * (move.lungeSpeed + dashBonus) * slowMult;
                } else {
                    if (this.attackFrame < move.startup && (this._dashAttackBonus || 0) > 0) {
                        this.vx = this.facing * (this._dashAttackBonus * 1.15);
                    } else {
                        this.vx *= 0.72;
                    }
                }
            } else if (this.isGrounded) {
                this.vx *= 0.72;
            }

            if ((!this.hasHit || this.wasEvaded) && !this.whiffPenaltyApplied && this.attackFrame > move.activeEnd && (move.whiffRecoveryExtra || 0) > 0) {
                this.recoveryPenalty += move.whiffRecoveryExtra;
                this.whiffPenaltyApplied = true;
            }

            const giantIds = ['maou', 'dragon', 'venus', 'abyss', 'helios'];
            const isEitherGiant = giantIds.includes(this.id) ||
                (opponent && giantIds.includes(opponent.id)) ||
                (typeof BABCharRegistry !== 'undefined' && (BABCharRegistry.isGiant(this.id) || (opponent && BABCharRegistry.isGiant(opponent.id))));
            const baseHitY = isEitherGiant ? 195 : 115;
            const isAirAtk = (move.variant === 'airLight' || move.variant === 'airHeavy');
            let hitYHeight = isAirAtk ? Math.max(baseHitY, 145) : baseHitY;
            if (this.id === 'dragon' && isAirAtk) {
                hitYHeight = 235;
            } else if (move.hopVy) {
                hitYHeight = Math.max(hitYHeight, 150);
            }
            if (this.chainStepCount > 0 || (opponent && opponent.state === 'hit')) {
                hitYHeight = Math.max(hitYHeight, 170);
            }
            if (move.hitY && move.hitY > 0) {
                hitYHeight = move.hitY;
            }

            const superCanChaseDown = !!(this.attackType === 'super' && this._superChaseKnockdown && opponent && opponent.state === 'knockdown' && (opponent.knockdownElapsed || 0) <= 28);
            const targetVulnerable = opponent && opponent.hp > 0 && opponent.state !== 'ko' &&
                (opponent.id === 'matron' || (opponent.timeStopTimer || 0) > 0 || superCanChaseDown || ((opponent.invincibleTimer || 0) <= 0 && opponent.state !== 'knockdown'));

            if (this.id === 'aiki' && this.attackType === 'super') {
                const lv = (typeof this.activeSuperSwellLevel === 'number') ? this.activeSuperSwellLevel : this.eyeSwellLevel;
                const spec = getAikiSuperLaserSpec(lv);
                if (targetVulnerable && this.attackFrame >= spec.startup && this.attackFrame <= 38 && (this._superLaserHitsDealt || 0) < 5) {
                    const beamReach = Math.min(920, (this.attackFrame - spec.startup + 1) * spec.beamSpeed);
                    const beamHitY = Math.max(135, 105 + spec.coreR * 1.2);
                    const dist = Math.abs(opponent.x - this.x);
                    const yDiff = Math.abs(opponent.y - this.y);
                    const facingRightWay = (opponent.x - this.x) * this.facing >= -25;
                    if (facingRightWay && dist <= beamReach && yDiff <= beamHitY && this.attackFrame >= (this._superLaserNextTickFrame || 0)) {
                        this._superLaserHitsDealt = (this._superLaserHitsDealt || 0) + 1;
                        this._superLaserNextTickFrame = this.attackFrame + 3;
                        const isFinalHit = (this._superLaserHitsDealt >= 5) || (this.attackFrame >= 35);
                        const rawBase = isFinalHit ? 115 : 44;
                        this.hasHit = true;
                        resolveHit(this, opponent, {
                            ...move,
                            damage: Math.round(rawBase * spec.dmgMult),
                            pushback: isFinalHit ? (22 + lv * 3) : 5,
                            hitstun: isFinalHit ? 38 : 14,
                            isSuper: isFinalHit,
                            isSuperIntermediate: !isFinalHit,
                            causesKnockdown: isFinalHit
                        });
                        shakeTime = Math.max(shakeTime, 8 + lv * 4);
                        shakeMag = Math.max(shakeMag, spec.shake);
                        if (isFinalHit && typeof triggerScreenFlash === 'function') {
                            triggerScreenFlash(lv >= 3 ? '#fda4af' : '#fef08a', spec.flash);
                        }
                    }
                }
            } else if (this.attackType === 'super' && !move.suppressMeleeHit) {
                const hitFrames = [5, 10, 15, 20, 25];
                if (targetVulnerable && hitFrames.includes(this.attackFrame)) {
                    const dist = Math.abs(opponent.x - this.x);
                    const yDiff = Math.abs(opponent.y - this.y);
                    const facingRightWay = (opponent.x - this.x) * this.facing >= -35;
                    if (facingRightWay && dist <= move.range && yDiff <= hitYHeight) {
                        const isFinalHit = this.attackFrame === 25;
                        resolveHit(this, opponent, {
                            ...move,
                            damage: isFinalHit ? 115 : 44,
                            pushback: isFinalHit ? 26 : 5,
                            hitstun: isFinalHit ? 36 : 14,
                            isSuper: isFinalHit,
                            isSuperIntermediate: !isFinalHit,
                            causesKnockdown: isFinalHit
                        });
                    }
                }
            } else if (this.id === 'aiki' && move.isStewPotThrow) {
                if (this.attackFrame === move.startup && typeof aikiStewPots !== 'undefined') {
                    if (aikiStewPots.length >= 4) aikiStewPots.shift();
                    const isAir = (move.variant === 'airHeavy');
                    const isTokumori = (typeof isAikiShurabaMentalActive === 'function' && isAikiShurabaMentalActive(this));
                    const potMove = Object.assign({}, move, {
                        isStewPotThrow: false,
                        isTokumoriPot: isTokumori,
                        name: isTokumori ? '特盛デミグラス煮込みハンバーグ鍋' : move.name,
                        damage: isTokumori ? Math.round((move.damage || 116) * 1.15) : move.damage
                    });
                    aikiStewPots.push({
                        attacker: this,
                        target: opponent,
                        x: this.x + this.facing * (isTokumori ? 68 : 46),
                        y: this.y - (isAir ? (isTokumori ? 148 : 124) : (isTokumori ? 172 : 140)),
                        vx: this.facing * (isAir ? 11.4 : 13.0),
                        vy: isAir ? 3.2 : (isTokumori ? -2.2 : -1.8),
                        rot: 0,
                        life: 58,
                        scale: isTokumori ? 5.0 : 1.0,
                        isTokumori: isTokumori,
                        move: potMove
                    });
                }
            } else if (!move.suppressMeleeHit && !this.hasHit && targetVulnerable && this.attackFrame >= move.startup && this.attackFrame <= move.activeEnd) {
                const dist = Math.abs(opponent.x - this.x);
                const yDiff = Math.abs(opponent.y - this.y);
                const facingRightWay = (opponent.x - this.x) * this.facing >= -30;
                if (facingRightWay && dist <= move.range && yDiff <= hitYHeight) {
                    this.hasHit = true;
                    resolveHit(this, opponent, move);
                    if (!this.wasEvaded && this.state === 'attack' && MOVE_CHAIN_ROUTES[move.variant]) {
                        this.lastChainVariant = move.variant;
                        this.chainWindowTimer = 26;
                        this.lastHitContactAtGlobal = (typeof frameCounter !== 'undefined' ? frameCounter : 0);
                    }
                }
            }

            if (this.bufferedAttack) {
                this.bufferedAttack.timer--;
                if (this.hasHit && !this.wasEvaded && this.state === 'attack' && !(this.wasBlocked && ['heavy', 'heavy2', 'comboFinish', 'fwdHeavy', 'lowHeavy', 'light3', 'wakeupAtk'].includes(move.variant) && this.bufferedAttack.type === 'super')) {
                    const buf = this.bufferedAttack;
                    this.bufferedAttack = null;
                    this.startAttack(buf.type, buf.variantHint);
                    if (onlineActive) handleOnlinePostFighterUpdate(this, opponent, false);
                    return;
                } else if (this.bufferedAttack.timer <= 0 || this.state !== 'attack') {
                    this.bufferedAttack = null;
                }
            }

            if (this.state === 'attack') {
                const totalDur = move.totalFrames + (this.recoveryPenalty || 0);
                if (this.attackFrame >= totalDur) {
                    this.state = this.isGrounded ? 'idle' : 'jump';
                    this.attackType = null;
                    this.attackVariant = null;
                    this.recoveryPenalty = 0;
                    this._superChaseKnockdown = false;
                }
            }
        } else if (this.state === 'ko') {
            this.vx *= 0.85;
        }

        // Safety dizzy guard
        if (this.state === 'dizzy') {
            if (this.dizzyTimer <= 0) this.state = 'idle';
        }

        const wasAirborne = !this.isGrounded;
        this.x += this.vx;
        this.y += this.vy;

        // Dragon Wing Flight Physics & Fuel Recharge
        if (this.id === 'dragon') {
            if (this.state === 'hit' || this.state === 'dizzy' || this.state === 'ko' || this.state === 'knockdown' || this.state === 'wakeup') {
                this.isFlying = false;
            }
            if (onlineActive && !this.isGrounded && this.flightFuel > 0 && this.state !== 'hit' && this.state !== 'dizzy' && this.state !== 'ko' && this.state !== 'knockdown' && this.state !== 'wakeup' && this.vy <= 0.8) {
                this.isFlying = true;
            }
            if (this.isFlying && this.flightFuel > 0) {
                this.flightFuel = Math.max(0, this.flightFuel - 1);
                const targetHoverY = GROUND_Y - 122 + Math.sin(this.animTime * 0.16) * 8;
                this.vy += (targetHoverY - this.y) * 0.14;
                this.vy *= 0.76;
                if (this.y < GROUND_Y - 155) {
                    this.y = GROUND_Y - 155;
                    this.vy = 0;
                }
                if (this.flightFuel <= 0) {
                    this.isFlying = false;
                }
            } else {
                this.isFlying = false;
                const curAirMv = (this.state === 'attack') ? this.getCurrentMove() : null;
                if (curAirMv && curAirMv.hoverAir && this.attackFrame <= curAirMv.activeEnd + 4) {
                    this.vy *= 0.55;
                } else if (this.y < GROUND_Y) {
                    this.vy += 1.05;
                }
            }
            if (this.isGrounded && this.flightFuel < this.maxFlightFuel) {
                this.flightFuel = Math.min(this.maxFlightFuel, this.flightFuel + 1.4);
            }
        } else if (this.y < GROUND_Y) {
            this.vy += 1.05;
        }

        if (this.y >= GROUND_Y) {
            this.y = GROUND_Y;
            this.vy = 0;
            this.isFlying = false;
            if (wasAirborne && (this.state === 'knockdown' || this.state === 'ko') && !this.knockdownLanded) {
                this.knockdownLanded = true;
                this.wallBounceArmed = false;
                if (typeof sfx.knockdownThud === 'function') sfx.knockdownThud();
                if (typeof spawnLandingDust === 'function') spawnLandingDust(this.x, GROUND_Y);
                if (typeof triggerCameraBounce === 'function') triggerCameraBounce(7);
                if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) renderer3D.spawnEvent('knockdown_land', this.x, GROUND_Y, this.facing);
                shakeTime = Math.max(shakeTime, 7);
                shakeMag = Math.max(shakeMag, 6);
            }
            if (this.state === 'jump') this.state = 'idle';
            if (this.state === 'attack' && (this.attackVariant === 'airLight' || this.attackVariant === 'airHeavy') && this.attackFrame > this.getCurrentMove().activeEnd) {
                this.state = 'idle';
                this.attackType = null;
                this.attackVariant = null;
                this.recoveryPenalty = 0;
            }
            if (this.state === 'hit' && this.hp <= 0) this.state = 'ko';
        }

        if (!Number.isFinite(this.x)) this.x = this.isP1 ? 240 : 660;
        if (!Number.isFinite(this.y)) { this.y = GROUND_Y; this.vy = 0; }
        if ((this.wallBounceTimer || 0) > 0) this.wallBounceTimer--;
        if ((this.state === 'idle' || this.state === 'walk' || this.state === 'crouch' || this.state === 'guard') && this.isGrounded && (this.consecutiveHits || 0) === 0) {
            this.wallBounceUsed = false;
            this.wallBounceArmed = false;
            this.wallBounceGraceHits = 0;
        }

        // 壁バウンド（鉄拳風ウォールバウンド：1コンボにつき1回、画面端激突で跳ね返り追撃チャンス！）
        const wbHitLeft  = (this.x <= STAGE_LEFT + 4 && this.vx <= -7.5);
        const wbHitRight = (this.x >= STAGE_RIGHT - 4 && this.vx >= 7.5);
        if ((wbHitLeft || wbHitRight) && this.wallBounceArmed && !this.wallBounceUsed && this.state !== 'ko' && (this.state === 'knockdown' || this.state === 'hit') && this.id !== 'matron' && (this.hp > 0 || gameMode === 'training')) {
            const wallSide = wbHitLeft ? -1 : 1;
            const wallX = wbHitLeft ? STAGE_LEFT : STAGE_RIGHT;
            const impactY = Math.min(GROUND_Y - 56, Math.max(120, this.y - 88));
            this.x = wbHitLeft ? (STAGE_LEFT + 6) : (STAGE_RIGHT - 6);
            this.wallBounceUsed = true;
            this.wallBounceArmed = false;
            this.wallBounceTimer = 46;
            this.wallBounceGraceHits = 2;
            this.state = 'hit';
            this.stateTimer = 44;
            this.knockdownTimer = 0;
            this.knockdownElapsed = 0;
            this.knockdownLanded = false;
            this.wakeupTimer = 0;
            this.invincibleTimer = 0;
            this.vx = -wallSide * 5.8;
            this.vy = -11.2;
            if (this.y >= GROUND_Y - 2) this.y = GROUND_Y - 4;

            hitStopFrames = Math.max(hitStopFrames, 6);
            shakeTime = Math.max(shakeTime, 13);
            shakeMag = Math.max(shakeMag, 11);
            if (typeof triggerCameraBounce === 'function') triggerCameraBounce(6);
            if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fb923c', 6);
            if (typeof sfx !== 'undefined') {
                if (typeof sfx.knockdownThud === 'function') sfx.knockdownThud();
                if (typeof sfx.hitHeavy === 'function') sfx.hitHeavy();
            }
            if (typeof spawnWallBounceFX === 'function') spawnWallBounceFX(wallX, impactY, wallSide);
            if (typeof spawnHitSparks === 'function') {
                spawnHitSparks(wallX, impactY, '#fde047', 18);
                spawnHitSparks(wallX, impactY, '#fb923c', 14);
            }
            if (typeof spawnCallout === 'function') {
                spawnCallout('🧱 WALL BOUNCE!! (追撃チャンス!)', Math.max(160, Math.min(V_WIDTH - 160, wallX - wallSide * 85)), impactY - 68, '#fde047');
            }
            if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
                renderer3D.spawnEvent('hit_heavy', wallX, impactY, -wallSide);
            }
        }

        if (this.x < STAGE_LEFT) this.x = STAGE_LEFT;
        if (this.x > STAGE_RIGHT) this.x = STAGE_RIGHT;

        // Phantom stealth trigger
        if (this.id === 'phantom' && gameState === 'playing') {
            if (this.hp > 0 && this.hp <= this.maxHp * 0.5) {
                if (!this.isInvisible) {
                    this.isInvisible = true;
                    this.afterimages = [];
                    sfx.phantomVanishSound();
                    spawnHitSparks(this.x, this.y - 95, '#fde047', 20);
                    spawnCallout('👻 INVISIBLE!! (完全透明化・波動のみ可視)', this.x, this.y - 175, '#fde047');
                }
                this.afterimages = [];
            } else {
                this.isInvisible = false;
            }
        }

        // Venus delayed bomb spawn at frame 15
        if (this.id === 'venus' && this.state === 'attack' && (this.attackType === 'special' || this.attackType === 'super')) {
            if (this.venusBombQueued && this.attackFrame === 15 && opponent) {
                this.venusBombQueued = false;
                const isSup = this.attackType === 'super';
                venusDelayedBombs.push({
                    attacker: this,
                    target: opponent,
                    x: opponent.x,
                    y: Math.min(GROUND_Y - 55, opponent.y - 65),
                    timer: 70,
                    maxTimer: 70,
                    baseDamage: isSup ? 95 : 65,
                    isSuper: isSup
                });
                spawnCallout('🪐 惑星コア設置 ➔ 時間差爆発カウント開始!!', opponent.x, opponent.y - 185, '#fde047');
            }
        }

        if (this.isP1) {
            updateFieldHazards();
        }

        processMatronAutoSelfDestruct(this, opponent);

        if (onlineActive) {
            handleOnlinePostFighterUpdate(this, opponent, false);
        }
    }

    draw(ctx) {
        renderFighter(this, ctx);
    }
}


function tryMashBreakFreeze(fighter) {
    if (!fighter || (fighter.freezeTimer || 0) <= 0) return false;
    if (!fighter.freezeMashable || fighter.freezeSource !== 'vending') return false;
    fighter.freezeTimer = Math.max(0, fighter.freezeTimer - 20);
    fighter.freezeMashShake = 6;
    spawnHitSparks(fighter.x, fighter.y - 95, '#bae6fd', 6);
    if (fighter.freezeTimer <= 0) {
        fighter.freezeTimer = 0;
        fighter.freezeMashable = false;
        fighter.freezeSource = null;
        fighter.freezeMashShake = 0;
        if (fighter.state === 'hit' || fighter.state === 'dizzy') {
            fighter.state = fighter.isGrounded ? 'idle' : 'jump';
            fighter.stateTimer = 0;
            fighter.dizzyTimer = 0;
        }
        if (typeof sfx !== 'undefined' && sfx) sfx.hitLight();
        if (typeof spawnImpactRing === 'function') {
            spawnImpactRing(fighter.x, fighter.y - 95, '#bae6fd', '#ffffff', 105, 5, 13);
        }
        spawnHitSparks(fighter.x, fighter.y - 95, '#e0f2fe', 16);
        spawnCallout('❄️💥 弱連打で氷を砕いた!!', fighter.x, fighter.y - 180, '#7dd3fc');
    } else {
        if (typeof sfx !== 'undefined' && sfx) sfx.block();
    }
    return true;
}

let attackClashCooldown = 0;

function playClashMetalSound() {
    let ac = null;
    if (typeof sfx !== 'undefined' && sfx) {
        if (sfx.seEnabled === false) return;
        if (typeof sfx.init === 'function' && !sfx.ctx) {
            try { sfx.init(); } catch (_) {}
        }
        ac = sfx.ctx || null;
    }
    if (!ac) return;
    if (ac.state === 'suspended') {
        try { ac.resume(); } catch (_) {}
    }
    const now = ac.currentTime;
    // 鋭い金属激突音（高次倍音＋重低音ショック）
    const freqs = [920, 1480, 2260, 3140];
    freqs.forEach((f, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.22);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(idx < 2 ? 0.14 : 0.06, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.26);
    });
    const thud = ac.createOscillator();
    const tg = ac.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    tg.gain.setValueAtTime(0.26, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thud.connect(tg);
    tg.connect(ac.destination);
    thud.start(now);
    thud.stop(now + 0.18);
}

function checkAttackClash(p1, p2) {
    if (attackClashCooldown > 0) {
        attackClashCooldown--;
        return false;
    }
    if (!p1 || !p2 || p1.hp <= 0 || p2.hp <= 0) return false;
    if (p1.state !== 'attack' || p2.state !== 'attack') return false;
    if (p1.attackType === 'super' || p2.attackType === 'super') return false;
    if (p1.hasHit || p2.hasHit) return false;
    if ((p1.timeStopTimer || 0) > 0 || (p2.timeStopTimer || 0) > 0) return false;
    if ((p1.freezeTimer || 0) > 0 || (p2.freezeTimer || 0) > 0) return false;
    if ((p1.buriedTimer || 0) > 0 || (p2.buriedTimer || 0) > 0) return false;

    const m1 = p1.getCurrentMove ? p1.getCurrentMove() : null;
    const m2 = p2.getCurrentMove ? p2.getCurrentMove() : null;
    if (!m1 || !m2) return false;
    if (m1.suppressMeleeHit || m2.suppressMeleeHit) return false;

    const inWin1 = p1.attackFrame >= Math.max(1, m1.startup - 1) && p1.attackFrame <= m1.activeEnd;
    const inWin2 = p2.attackFrame >= Math.max(1, m2.startup - 1) && p2.attackFrame <= m2.activeEnd;
    if (!inWin1 || !inWin2) return false;

    // 双方向き合ってリーチ内でぶつかり合ったかチェック
    const dist = Math.abs(p2.x - p1.x);
    const yDiff = Math.abs(p2.y - p1.y);
    const facingEachOther = ((p2.x - p1.x) * p1.facing >= -24) && ((p1.x - p2.x) * p2.facing >= -24);
    const clashRange = Math.min(268, Math.max(m1.range || 165, m2.range || 165) + 18);
    if (!facingEachOther || dist > clashRange || yDiff > 125) return false;

    // 相殺クラッシュ成立!!
    attackClashCooldown = 24;
    playClashMetalSound();
    hitStopFrames = Math.max(hitStopFrames, 10);
    shakeTime = Math.max(shakeTime, 14);
    shakeMag = Math.max(shakeMag, 12);
    if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#ffffff', 8);

    const mx = (p1.x + p2.x) * 0.5;
    const my = Math.min(p1.y, p2.y) - 96;
    spawnHitSparks(mx, my, '#fde047', 22);
    spawnHitSparks(mx, my, '#ffffff', 16);
    if (typeof spawnImpactRing === 'function') {
        spawnImpactRing(mx, my, '#fde047', '#ffffff', 148, 7, 18);
        spawnImpactRing(mx, my, '#38bdf8', '#fde047', 96, 5, 14);
    }
    if (typeof spawnCounterCross === 'function') {
        spawnCounterCross(mx, my, '#ffffff', 112, 16);
    }
    spawnCallout('⚡ CLASH!! 相殺!!', mx, my - 72, '#fde047');

    // 双方をニュートラルへ弾き戻し、ゲージ+12%
    [p1, p2].forEach(f => {
        f.state = f.isGrounded ? 'idle' : 'jump';
        f.attackType = null;
        f.attackVariant = null;
        f.attackFrame = 0;
        f.hasHit = false;
        f.recoveryPenalty = 0;
        f.bufferedAttack = null;
        f.vx = -(f.facing || 1) * 10.5;
        f.meter = Math.min(100, (f.meter || 0) + 12);
    });
    return true;
}

function triggerSuperFreeze(attacker) {
    superFreezeFrames = 24;
    if (typeof superFreezeMax !== 'undefined') superFreezeMax = 24;
    superAttacker = attacker;
    shakeTime = 16;
    shakeMag = 10;
    if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#e0f2fe', 7);
    if (attacker && typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
        renderer3D.spawnEvent('super', attacker.x, attacker.y - 95, attacker.facing);
    }
}

function processMatronAutoSelfDestruct(fighter, opponent) {
    if (!fighter || fighter.id !== 'matron' || gameState !== 'playing' || fighter.hp <= 0) return;

    const drainAmount = fighter.maxHp / (26 * 60);
    fighter.hp = Math.max(0, fighter.hp - drainAmount);

    if (fighter.hp <= 0) {
        fighter.hp = 0;
        fighter.displayHp = 0;
        fighter.state = 'ko';
        sfx.koSound();
        spawnCallout('🏥 激務限界…看護師長・時間経過で自滅KO!!', fighter.x, fighter.y - 185, '#f43f5e');
        const winOpponent = opponent || (fighter.isP1 ? player2 : player1);
        if (winOpponent && gameState === 'playing') {
            handleRoundEnd(winOpponent);
        }
    }
}

function updateFieldHazards() {
    if (gameState !== 'playing') {
        clearBattleFieldHazards();
    } else {
        for (let g = gensanChiliPools.length - 1; g >= 0; g--) {
            const gp = gensanChiliPools[g];
            gp.timer--;
            const targetF = gp.owner.isP1 ? player2 : player1;
            if (targetF && targetF.hp > 0 && targetF.isGrounded && !targetF.isDown && (targetF.invincibleTimer || 0) <= 0 && Math.abs(targetF.x - gp.x) <= gp.radius) {
                targetF.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, targetF.x + targetF.facing * 2.4));
                if (frameCounter % 15 === 0) {
                    targetF.hp = Math.max(1, targetF.hp - 3);
                }
            }
            if (gp.timer <= 0) gensanChiliPools.splice(g, 1);
        }

        for (let s = doppelShadowQueue.length - 1; s >= 0; s--) {
            const sq = doppelShadowQueue[s];
            sq.timer--;
            if (sq.timer <= 0) {
                doppelShadowQueue.splice(s, 1);
                const t = sq.target;
                const canHitTarget = t && t.hp > 0 && t.state !== 'ko' && t.state !== 'knockdown' && (t.invincibleTimer || 0) <= 0;
                if (gameState === 'playing' && sq.attacker.hp > 0 && canHitTarget && Math.abs(t.x - sq.attacker.x) <= sq.range) {
                    sfx.hitLight();
                    const sDmg = Math.round(sq.damage * (sq.attacker.atkMult || 1));
                    t.hp = Math.max(0, t.hp - sDmg);
                    t.state = 'hit';
                    t.stateTimer = 14;
                    sq.attacker.comboCount++;
                    sq.attacker.comboDamage += sDmg;
                    sq.attacker.comboTimer = 55;
                    spawnHitSparks(t.x, t.y - 95, '#c084fc', 14);
                    spawnCallout(`🃏 SHADOW ECHO!! (-${sDmg} HP)`, t.x, t.y - 165, '#c084fc');
                    checkKO(sq.attacker, t, { isSuper: false });
                }
            }
        }

        for (let i = venusDelayedBombs.length - 1; i >= 0; i--) {
            const b = venusDelayedBombs[i];
            b.x += (b.target.x - b.x) * 0.22;
            b.y = Math.min(GROUND_Y - 55, b.target.y - 75);
            b.timer--;
            if (b.timer <= 0) {
                venusDelayedBombs.splice(i, 1);
                const bt = b.target;
                const canExplodeHit = bt && bt.hp > 0 && bt.state !== 'ko' && bt.state !== 'knockdown' && (bt.invincibleTimer || 0) <= 0;
                if (gameState === 'playing' && canExplodeHit) {
                    sfx.planetExplosion();
                    const expDmg = Math.round(b.baseDamage * (b.attacker.atkMult || 1));
                    bt.hp = Math.max(0, bt.hp - expDmg);
                    bt.state = 'hit';
                    bt.stateTimer = 24;
                    bt.vy = -11.5;
                    bt.vx = (bt.x >= b.attacker.x ? 1 : -1) * 14;
                    b.attacker.comboCount++;
                    b.attacker.comboDamage += expDmg;
                    b.attacker.comboTimer = 55;
                    shakeTime = 16; shakeMag = 14; hitStopFrames = 6;
                    venusVisualExplosions.push({ x: b.x, y: b.y, maxRadius: b.isSuper ? 185 : 135, life: 22, maxLife: 22 });
                    spawnHitSparks(b.x, b.y, '#fde047', 28);
                    spawnCallout(`💥 時間差・惑星大爆発!! (-${expDmg} HP)`, bt.x, bt.y - 175, '#f97316');
                    checkKO(b.attacker, bt, { isSuper: b.isSuper });
                }
            }
        }
    }

    for (let j = venusVisualExplosions.length - 1; j >= 0; j--) {
        venusVisualExplosions[j].life--;
        if (venusVisualExplosions[j].life <= 0) venusVisualExplosions.splice(j, 1);
    }

    if (typeof aikiStewPots !== 'undefined') {
        for (let i = aikiStewPots.length - 1; i >= 0; i--) {
            const pot = aikiStewPots[i];
            pot.x += pot.vx;
            pot.y += pot.vy;
            pot.vy += 0.14;
            pot.rot += pot.vx * (pot.isTokumori ? 0.011 : 0.02);
            pot.life--;
            if ((pot.isTokumori ? (pot.life % 2 === 0) : (pot.life % 3 === 0)) && typeof pushParticle === 'function') {
                pushParticle({
                    x: pot.x + (pot.isTokumori ? (Math.random() - 0.5) * 90 : 0),
                    y: pot.y - (pot.isTokumori ? 46 : 10),
                    vx: (Math.random() - 0.5) * (pot.isTokumori ? 3.2 : 1.4),
                    vy: -2.2 - Math.random() * 1.8,
                    color: pot.isTokumori && (pot.life % 4 === 0) ? '#b45309' : 'rgba(255, 255, 255, 0.85)',
                    size: (pot.isTokumori ? 9.5 : 4.0) + Math.random() * 4.2,
                    life: 18,
                    maxLife: 18
                });
            }
            const t = pot.target;
            const potHitX = pot.isTokumori ? 112 : 46;
            const potHitMinY = pot.isTokumori ? -75 : -18;
            const potHitY = pot.isTokumori ? 245 : 198;
            const targetHittable = (gameState === 'playing' && t && t.hp > 0 && t.state !== 'ko' &&
                (t.id === 'matron' || (t.state !== 'knockdown' && !t.isDown && (t.invincibleTimer || 0) <= 0)) &&
                Math.abs(pot.x - t.x) <= potHitX && (t.y - pot.y) >= potHitMinY && (t.y - pot.y) <= potHitY);
            if (targetHittable) {
                if (t.id === 'kokuryu' && t.customState && t.customState.stanceActive) {
                    aikiStewPots.splice(i, 1);
                    if (typeof window.endKokuryuStance === 'function') window.endKokuryuStance(t, 45);
                    t.customState.counterAnimTimer = 18;
                    if (typeof window.kokuryuAudio !== 'undefined') window.kokuryuAudio.playCounterFlash();
                    spawnHitSparks(pot.x, pot.y, '#fde047', 18);
                    const atkOwner = pot.attacker;
                    if (atkOwner && Math.abs(atkOwner.x - t.x) <= 225 && atkOwner.hp > 0) {
                        const cDmg = Math.round(135 * (t.atkMult || 1.18));
                        atkOwner.hp = Math.max(0, atkOwner.hp - cDmg);
                        atkOwner.vx = (t.facing || 1) * 16; atkOwner.vy = -9;
                        if (atkOwner.hp > 0) atkOwner.enterKnockdown(t, true);
                        sfx.counterHit(); sfx.hitHeavy();
                        spawnCallout(`🐉👁️ 帝王の見切りカウンター!! (-${cDmg} HP)`, t.x, t.y - 205, '#fde047');
                        checkKO(t, atkOwner, { isSuper: false });
                    } else {
                        sfx.justGuard();
                        spawnCallout('🐉👁️ 見切り無効化!!（距離が遠く反撃空振り）', t.x, t.y - 205, '#38bdf8');
                    }
                    continue;
                }
                if (t.id === 'masaki' && t.state === 'attack' && t.attackType === 'special' && t.attackFrame >= 1 && t.attackFrame <= 16 && !pot._reflected) {
                    const oldAtk = pot.attacker;
                    pot.attacker = t;
                    pot.target = oldAtk;
                    pot.vx = (t.facing || 1) * Math.max(17, Math.abs(pot.vx) * 1.4);
                    pot.vy = -1.5;
                    pot.life = Math.max(pot.life, 44);
                    pot._reflected = true;
                    if (pot.move) pot.move = Object.assign({}, pot.move, { damage: Math.round((pot.move.damage || 100) * 1.35), isGuardBreak: true, causesKnockdown: true });
                    if (typeof window !== 'undefined' && typeof window.playMasakiBatCrack === 'function') window.playMasakiBatCrack(true);
                    if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fde047', 6);
                    if (typeof spawnImpactRing === 'function') spawnImpactRing(pot.x, pot.y, '#fde047', '#ef4444', 110, 6, 14);
                    spawnHitSparks(pot.x, pot.y, '#fde047', 18);
                    spawnCallout('⚾💥 鍋ごとホームラン打ち返し!!', t.x, t.y - 195, '#fde047');
                    continue;
                }
                aikiStewPots.splice(i, 1);
                if (pot.attacker) pot.attacker.hasHit = true;
                if (typeof sfx !== 'undefined' && typeof sfx.aikiPotSplashSound === 'function') sfx.aikiPotSplashSound();
                if (typeof spawnAikiStewBurst === 'function') spawnAikiStewBurst(pot.x, pot.y, !!pot.isTokumori);
                resolveHit(pot.attacker, t, Object.assign({}, pot.move, { isStewPotSplash: true }));
            } else if (pot.y >= GROUND_Y - (pot.isTokumori ? 68 : 8) || pot.life <= 0 || pot.x < STAGE_LEFT - (pot.isTokumori ? 140 : 70) || pot.x > STAGE_RIGHT + (pot.isTokumori ? 140 : 70)) {
                aikiStewPots.splice(i, 1);
                if (pot.y >= GROUND_Y - (pot.isTokumori ? 68 : 8)) {
                    if (typeof sfx !== 'undefined' && typeof sfx.aikiPotSplashSound === 'function') sfx.aikiPotSplashSound();
                    if (typeof spawnAikiStewBurst === 'function') spawnAikiStewBurst(pot.x, pot.isTokumori ? GROUND_Y - 52 : GROUND_Y - 12, !!pot.isTokumori);
                }
            }
        }
    }

    if (typeof aikiSummons !== 'undefined') {
        for (let i = aikiSummons.length - 1; i >= 0; i--) {
            const s = aikiSummons[i];
            s.frame = (s.frame || 0) + 1;
            const maxF = s.maxFrames || 30;
            if (s.kind === 'saunaManager' && typeof s.targetX === 'number') {
                const strikeEnd = Math.floor(maxF * 0.58);
                const exitStart = Math.floor(maxF * 0.75);
                if (s.frame <= strikeEnd) {
                    s.x += (s.targetX - s.x) * 0.26;
                } else if (s.frame >= exitStart) {
                    s.x += (s.facing || 1) * 10;
                }
                if (s.frame >= 6 && s.frame <= 18 && s.frame % 4 === 0 && typeof pushParticle === 'function') {
                    pushParticle({
                        x: s.x + (s.facing || 1) * 18,
                        y: GROUND_Y - 85 + (Math.random() - 0.5) * 30,
                        vx: (s.facing || 1) * 2.5,
                        vy: -1.8 - Math.random(),
                        color: 'rgba(255, 237, 213, 0.78)',
                        size: 5 + Math.random() * 4,
                        life: 16,
                        maxLife: 16
                    });
                }
            } else if (s.kind === 'badFriend') {
                if (s.frame >= 5 && s.frame <= 18 && s.frame % 3 === 0 && typeof pushParticle === 'function') {
                    pushParticle({
                        x: s.x + (s.facing || 1) * 26,
                        y: GROUND_Y - 12,
                        vx: -(s.facing || 1) * (1.8 + Math.random() * 2.4),
                        vy: -3.2 - Math.random() * 2.8,
                        color: '#92400e',
                        size: 3.5 + Math.random() * 3,
                        life: 16,
                        maxLife: 16
                    });
                }
            }
            if (s.frame >= maxF) aikiSummons.splice(i, 1);
        }
    }

    if (typeof aikiVisualEffects !== 'undefined') {
        for (let i = aikiVisualEffects.length - 1; i >= 0; i--) {
            aikiVisualEffects[i].life--;
            if (aikiVisualEffects[i].life <= 0) aikiVisualEffects.splice(i, 1);
        }
    }

    if (typeof BABCharRegistry !== 'undefined') {
        BABCharRegistry.updateEffects();
    }
}

function applyBacteriaEffects(attacker, defender, dealtDmg, move) {
    if (!attacker || attacker.id !== 'bacteria') return;
    const wasInfected = defender.infectionTimer > 0;
    defender.infectionTimer = 270;
    if (!wasInfected || !defender.infectedSealedMove) {
        const sealChoices = ['light', 'heavy', 'special', 'super'];
        defender.infectedSealedMove = sealChoices[Math.floor(Math.random() * sealChoices.length)];
        const moveMap = { light: '弱', heavy: '強', special: '崩', super: '超必殺' };
        spawnCallout(`🦠感染!! 操作あべこべ＆【${moveMap[defender.infectedSealedMove]}】封印!`, defender.x, defender.y - 205, '#a3e635');
    }
    if (move.isDrain && dealtDmg > 0 && attacker.hp > 0) {
        const healAmount = Math.max(12, Math.round(dealtDmg * 0.72));
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmount);
        attacker.displayHp = Math.max(attacker.displayHp, attacker.hp);
        spawnCallout(`💉 HP吸収回復 +${healAmount}`, attacker.x, attacker.y - 160, '#4ade80');
    }
}

function applyOnHitCharacterGimmicks(attacker, defender, move, isAnySuperHit) {
    if (!attacker || !defender) return;

    if (attacker.id === 'musashi' && defender.hp > 0) {
        if (move.isMusashiBleed) {
            defender.burnTimer = 180;
            spawnCallout('🔥 紅蓮抜刀・劫火!!', defender.x, defender.y - 185, '#f43f5e');
        }
        if (move.isDimensionCut) {
            defender.timeStopTimer = 75;
            defender.timeStopAttacker = attacker;
            defender.state = 'hit';
            defender.knockdownTimer = 0;
            defender.wakeupTimer = 0;
            defender.invincibleTimer = 0;
            defender.vx = 0;
            defender.vy = 0;
            sfx.katanaSlashSound();
            spawnHitSparks(defender.x, defender.y - 95, '#22d3ee', 24);
            spawnHitSparks(defender.x, defender.y - 95, '#f43f5e', 24);
            spawnCallout('⚔️ 秘剣・空間次元斬!! (次元停止)', defender.x, defender.y - 195, '#22d3ee');
        }
    }

    if (attacker.id === 'father' && defender.hp > 0) {
        if (move.isDemonHellfire) {
            defender.burnTimer = 180;
            spawnCallout('😈 魔王獄炎・黒炎上!!', defender.x, defender.y - 185, '#ef4444');
        }
        if (move.isGodAndDemon) {
            defender.burnTimer = 240;
            defender.timeStopTimer = 85;
            defender.timeStopAttacker = attacker;
            defender.state = 'hit';
            defender.knockdownTimer = 0;
            defender.wakeupTimer = 0;
            defender.invincibleTimer = 0;
            defender.vx = 0;
            defender.vy = 0;
            sfx.godDemonBellSound();
            spawnHitSparks(defender.x, defender.y - 95, '#fde047', 26);
            spawnHitSparks(defender.x, defender.y - 95, '#ef4444', 26);
            spawnCallout('✝️😈 神と悪魔の同時裁き!! (聖光停止＆獄炎)', defender.x, defender.y - 195, '#fde047');
        }
    }

    if (attacker.id === 'chronos' && move.isTimeStop && defender.hp > 0) {
        defender.timeStopTimer = 150;
        defender.timeStopAttacker = attacker;
        defender.state = 'hit';
        defender.stateTimer = 20;
        defender.knockdownTimer = 0;
        defender.wakeupTimer = 0;
        defender.invincibleTimer = 0;
        defender.guardHold = false;
        defender.vx = 0;
        defender.vy = 0;
        sfx.chronosBellSound();
        spawnCallout('⏱️ TIME STOP!! (2.5秒間・ダメージ蓄積)', defender.x, defender.y - 195, '#fde047');
    }

    if (attacker.id === 'vending' && move.isThermalCan && defender.hp > 0) {
        attacker.vendingIceHitCount = (attacker.vendingIceHitCount || 0) + 1;
        defender.burnTimer = 210;
        if (attacker.vendingIceHitCount % 2 === 0) {
            defender.freezeTimer = 90;
            defender.freezeMashable = true;
            defender.freezeSource = 'vending';
            defender.freezeMashShake = 0;
            spawnCallout('❄️つめた〜い氷結(弱連打で脱出!) ＆ 🔥火傷!!', defender.x, defender.y - 195, '#38bdf8');
        } else {
            spawnCallout('🔥あったか〜い火傷!! (次ヒットで氷結!)', defender.x, defender.y - 195, '#fb923c');
        }
    }

    if (attacker.id === 'gensan' && move.isFlameWok && defender.hp > 0) {
        defender.burnTimer = 180;
        for (let p = gensanChiliPools.length - 1; p >= 0; p--) {
            const pool = gensanChiliPools[p];
            if (Math.abs(defender.x - pool.x) <= pool.radius + 45) {
                gensanChiliPools.splice(p, 1);
                sfx.planetExplosion();
                const ignDmg = Math.round(55 * (attacker.atkMult || 1));
                defender.hp = Math.max(0, defender.hp - ignDmg);
                defender.vy = -12;
                venusVisualExplosions.push({ x: defender.x, y: GROUND_Y - 40, maxRadius: 125, life: 20, maxLife: 20 });
                spawnCallout(`🔥 激辛ラー油大引火!! (-${ignDmg} HP)`, defender.x, defender.y - 195, '#f97316');
                checkKO(attacker, defender, move);
                break;
            }
        }
    }

    if (attacker.id === 'stretcher' && move.isWallTransport && defender.hp > 0) {
        const cornerX = attacker.facing > 0 ? STAGE_RIGHT - 12 : STAGE_LEFT + 12;
        defender.x = cornerX;
        attacker.x = cornerX - attacker.facing * 95;
        const wallDmg = Math.round(38 * (attacker.atkMult || 1));
        defender.hp = Math.max(0, defender.hp - wallDmg);
        defender.vy = -11;
        defender.vx = -attacker.facing * 8;
        shakeTime = 14; shakeMag = 12;
        spawnHitSparks(cornerX, defender.y - 90, '#38bdf8', 22);
        spawnCallout(`🛏️ 画面端・強制搬送壁クラッシュ!! (-${wallDmg} HP)`, defender.x, defender.y - 190, '#38bdf8');
        checkKO(attacker, defender, move);
    }

    if (attacker.id === 'abyss' && move.isZeroGravity && defender.hp > 0) {
        defender.zeroGravityTimer = 135;
        defender.y = Math.min(defender.y, GROUND_Y - 75);
        sfx.abyssGravitySound();
        spawnCallout('🕳️ ZERO GRAVITY!! (無重力浮遊・行動不能)', defender.x, defender.y - 195, '#e879f9');
    }

    if (attacker.id === 'kraken' && move.isKrakenInk && defender.hp > 0) {
        defender.inkBlindTimer = 240;
        sfx.krakenInkSound();
        spawnCallout('🦑 イカスミ視界不良!! (速度＆リーチ低下)', defender.x, defender.y - 195, '#f472b6');
    }

    if (attacker.id === 'totonoi' && defender.hp > 0) {
        if (move.isSaunaHeat) {
            defender.saunaHeatStacks = Math.min(3, (defender.saunaHeatStacks || 0) + 1);
            defender.burnTimer = 120;
            spawnCallout(`♨️ ロウリュ熱波蓄積 (x${defender.saunaHeatStacks})!!`, defender.x, defender.y - 185, '#fb923c');
        } else if (move.isColdBath && (defender.saunaHeatStacks || 0) >= 2) {
            defender.saunaHeatStacks = 0;
            defender.state = 'hit';
            defender.stateTimer = 75;
            defender.dizzyTimer = 75;
            defender.vx = 0;
            sfx.superFlash();
            spawnCallout('🧖‍♂️ 温度差ショック!! 『ととのい昇天スタン』!!', defender.x, defender.y - 200, '#38bdf8');
        }
    }

    if (attacker.id === 'roentgen' && move.isXrayFlash && defender.hp > 0) {
        defender.xrayExposedTimer = 240;
        sfx.xrayFlashSound();
        spawnCallout('🩻 X線骨格透視!! (4秒間・被ダメージ+35%)', defender.x, defender.y - 195, '#22d3ee');
    }

    if (attacker.id === 'helios' && move.isSolarFlare && defender.hp > 0) {
        defender.burnTimer = 240;
        if (move.isGuardBreak || isAnySuperHit) {
            venusVisualExplosions.push({ x: defender.x, y: defender.y - 80, maxRadius: 155, life: 22, maxLife: 22 });
        }
    }

    if (attacker.id === 'aiki' && defender.hp > 0) {
        if (move.isSaunaSummon) {
            spawnHitSparks(defender.x, defender.y - 95, '#fb923c', 18);
            spawnHitSparks(defender.x, defender.y - 95, '#ffffff', 10);
            spawnCallout('🧖‍♂️ 熱波店長の一撃!!', defender.x, defender.y - 185, '#fb923c');
        }
        if (move.isStewPotSplash) {
            const tokumori = !!move.isTokumoriPot;
            spawnHitSparks(defender.x, defender.y - 90, '#b45309', tokumori ? 24 : 16);
            spawnHitSparks(defender.x, defender.y - 105, '#fef08a', tokumori ? 16 : 10);
            if (tokumori && typeof spawnImpactRing === 'function') {
                spawnImpactRing(defender.x, defender.y - 92, '#f59e0b', '#fb7185', 115, 5.5, 14);
            }
            spawnCallout(tokumori ? '🍲🔥 5倍特盛!! 巨大煮込みハンバーグ鍋着弾!!' : '🍲 熱々煮込みハンバーグ着弾!!', defender.x, defender.y - 180, tokumori ? '#fb7185' : '#f59e0b');
        }
        if (move.isPitfallBury && defender.id !== 'matron') {
            if ((defender.buryImmuneTimer || 0) <= 0 && (attacker.buryCooldownTimer || 0) <= 0 && (defender.buriedTimer || 0) <= 0) {
                defender.buriedTimer = 120;
                attacker.buryCooldownTimer = 180;
                defender.y = GROUND_Y;
                defender.isGrounded = true;
                defender.vx = 0;
                defender.vy = 0;
                defender.state = 'idle';
                defender.stateTimer = 0;
                defender.guardHold = false;
                defender.attackType = null;
                defender.attackVariant = null;
                if (typeof triggerCameraBounce === 'function') triggerCameraBounce(6);
                spawnHitSparks(defender.x, GROUND_Y - 18, '#92400e', 20);
                spawnCallout('🕳️ 悪友の穴掘り生き埋め!! (2.0秒拘束)', defender.x, GROUND_Y - 175, '#f59e0b');
            } else {
                spawnCallout('🛡️ 生き埋め耐性中!!', defender.x, defender.y - 165, '#94a3b8');
            }
        }
    }
}

function resolveHit(attacker, defender, move) {
    if (!attacker || !defender) return;
    if (defender.state === 'ko') return;
    const superChasingDown = !!(move && (move.isSuper || move.isSuperIntermediate) && attacker && attacker._superChaseKnockdown && defender.state === 'knockdown' && (defender.knockdownElapsed || 0) <= 28);
    if (superChasingDown) {
        defender.invincibleTimer = 0;
        defender.state = 'hit';
    }
    if (defender.id !== 'matron' && (defender.timeStopTimer || 0) <= 0 && (defender.state === 'knockdown' || (defender.invincibleTimer || 0) > 0)) {
        return;
    }
    if (move && move.isPitfallBury && (defender.buriedTimer || 0) > 0) {
        attacker.wasEvaded = true;
        return;
    }

    const onlineActive = (typeof isOnlineActive === 'function' && isOnlineActive());

    // 1. Matron Absolute Reflection
    if (defender.id === 'matron' && attacker !== defender) {
        sfx.matronReflectSound();
        sfx.hitHeavy();
        const reflectDmg = Math.max(28, Math.round((move.damage || 65) * (attacker.atkMult || 1)));
        attacker.hp = Math.max(0, attacker.hp - reflectDmg);
        attacker.state = (attacker.hp <= 0) ? 'ko' : 'hit';
        attacker.stateTimer = 20;
        attacker.attackType = null;
        attacker.attackVariant = null;
        attacker.vx = -attacker.facing * 12;
        attacker.vy = -5;
        defender.meter = Math.min(100, (defender.meter || 0) + 14);
        shakeTime = 12; shakeMag = 10;

        spawnHitSparks(defender.x, defender.y - 95, '#38bdf8', 18);
        spawnHitSparks(attacker.x, attacker.y - 95, '#f43f5e', 24);
        spawnCallout(`👓 師長の絶対指導反射!! (-${reflectDmg} HP跳ね返し!)`, attacker.x, attacker.y - 185, '#f472b6');

        if (onlineActive) {
            sendOnlineHitSync(defender, attacker, 20, 'hit');
        }

        if (attacker.hp <= 0 && gameState === 'playing') {
            handleRoundEnd(defender);
        }
        return;
    }

    // 2. Dragon Aerial Invincibility (skip while already in hitstun juggle)
    if (defender.id === 'dragon' && defender.state !== 'hit' && (defender.isFlying || !defender.isGrounded)) {
        attacker.wasEvaded = true;
        sfx.whoosh();
        if (!move.isSuper || attacker.attackFrame === 5) {
            spawnCallout('🪽 飛行無敵!! (NO DAMAGE)', defender.x, defender.y - 165, '#38bdf8');
        }
        return;
    }

    const isAnySuperHit = !!(move.isSuper || move.isSuperIntermediate || (attacker.state === 'attack' && attacker.attackType === 'super'));

    // 2.5. 黒龍『帝王の見切り構え（▼＋崩し長押し）』：構え中に攻撃を受けるとノーダメ無効化＆225px以内なら反撃掌底（遠距離は空振り！）
    if (defender.id === 'kokuryu' && !isAnySuperHit && attacker !== defender &&
        defender.customState && defender.customState.stanceActive) {
        if (typeof window.endKokuryuStance === 'function') window.endKokuryuStance(defender, 50);
        else defender.customState.stanceActive = false;
        defender.customState.counterAnimTimer = 18;
        defender.meter = Math.min(100, (defender.meter || 0) + 16);
        const counterDist = Math.abs(attacker.x - defender.x);
        if (counterDist <= 225) {
            const cDmg = Math.round(145 * (defender.atkMult || 1.18));
            attacker.hp = Math.max(0, attacker.hp - cDmg);
            attacker.attackType = null;
            attacker.attackVariant = null;
            attacker.recoveryPenalty = 0;
            attacker.vx = (defender.facing || 1) * 16;
            attacker.vy = -9.5;
            if (attacker.hp > 0) attacker.enterKnockdown(defender, true);
            sfx.counterHit();
            sfx.hitHeavy();
            hitStopFrames = 10;
            shakeTime = 16;
            shakeMag = 14;
            if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fde047', 8);
            if (typeof spawnImpactRing === 'function') spawnImpactRing(defender.x + (defender.facing || 1) * 35, defender.y - 105, '#fde047', '#ffffff', 155, 7, 16);
            spawnHitSparks(attacker.x, attacker.y - 95, '#fde047', 24);
            spawnCallout(`🐉👁️ 甘いぞ！帝王の見切り!! (-${cDmg} HP)`, defender.x, defender.y - 205, '#fde047');
            if (onlineActive) sendOnlineHitSync(defender, attacker, 24, attacker.hp > 0 ? 'knockdown' : 'hit');
            checkKO(defender, attacker, { isSuper: false });
        } else {
            // 遠距離攻撃はノーダメージで弾くが、反撃掌底は相手まで届かず空振り！
            sfx.justGuard();
            hitStopFrames = 5;
            shakeTime = 7;
            shakeMag = 6;
            if (typeof spawnImpactRing === 'function') spawnImpactRing(defender.x + (defender.facing || 1) * 28, defender.y - 105, '#38bdf8', '#fde047', 110, 5, 13);
            spawnHitSparks(defender.x + (defender.facing || 1) * 28, defender.y - 105, '#38bdf8', 14);
            spawnCallout('🐉👁️ 見切り無効化!!（距離が遠く反撃空振り）', defender.x, defender.y - 205, '#38bdf8');
        }
        return;
    }
    const hitX = (attacker.x + defender.x) / 2;
    const hitY = defender.y - 95;

    // 3. ⚡ JUST GUARD（弾き：ガード開始から6F以内の被弾）
    if (!isAnySuperHit && defender.canJustGuard()) {
        sfx.justGuard();
        defender.justGuardFlash = 18;
        defender.guardStunTimer = 0;
        defender.guardPushVx = 0;
        defender.meter = Math.min(100, defender.meter + 18);

        attacker.state = 'hit';
        attacker.stateTimer = JUST_GUARD_STAGGER;
        attacker.attackType = null;
        attacker.attackVariant = null;
        attacker.recoveryPenalty = 0;
        attacker.chainWindowTimer = 0;
        attacker.lastChainVariant = null;
        attacker.bufferedAttack = null;
        attacker.vx = -attacker.facing * 9.5;

        if (defender.isP1 && !onlineActive) {
            awardBP(25, 'JUST GUARD');
            if (typeof recordChallengeJustGuard === 'function') recordChallengeJustGuard();
            if (typeof recordChallengeGuard === 'function') recordChallengeGuard();
        }
        hitStopFrames = 7;
        shakeTime = 9;
        shakeMag = 9;
        spawnHitSparks(hitX, hitY, '#e0f2fe', 22);
        spawnHitSparks(hitX, hitY, '#38bdf8', 16);
        if (typeof spawnImpactRing === 'function') {
            spawnImpactRing(hitX, hitY, '#e0f2fe', '#38bdf8', 120, 6, 15);
            spawnImpactRing(hitX, hitY, '#fde047', '#ffffff', 68, 3, 10);
        }
        if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#e0f2fe', 5);
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) renderer3D.spawnEvent('just_guard', hitX, hitY, attacker.facing);
        spawnCallout(`⚡ JUST GUARD!! (弾き+${JUST_GUARD_STAGGER}F)`, defender.x, defender.y - 170, '#fde047');
        if (defender.id === 'hakuryu' && typeof window.triggerHakuryuSilverFollowup === 'function') {
            window.triggerHakuryuSilverFollowup(defender, attacker, 'just_guard');
        }

        if (onlineActive) {
            sendOnlineHitSync(attacker, defender, JUST_GUARD_STAGGER, 'just_guard');
        }
        return;
    }

    // 4. Dr. Skull Crouch Bone-Split Evasion (avoids High attacks; Low hits crouch-guard, Mid overhead lands)
    const modifiedMove = Object.assign({}, move);
    if (isAnySuperHit && !modifiedMove.isSuperIntermediate) modifiedMove.isSuper = true;
    const hitLevel = modifiedMove.hitLevel || 'high';

    if (defender.id === 'drskull' && defender.state === 'crouch' && hitLevel === 'high' && !modifiedMove.isGuardBreak && !isAnySuperHit) {
        attacker.wasEvaded = true;
        sfx.boneRattleSound();
        spawnCallout('🦴 骨分離・極小化回避!! (MISS)', defender.x, defender.y - 95, '#e2e8f0');
        return;
    }

    const isCounterHit = defender.isVulnerableToCounter && !move.isGuardBreak;
    defender.lastHitWasCounter = !!isCounterHit;

    const xrayMult = (defender.xrayExposedTimer || 0) > 0 ? 1.35 : 1.0;
    const auraDebuffEnabled = (gameMode !== 'vs');
    const goldAtkPenalty = (auraDebuffEnabled && !attacker.isP1 && equippedAuraId === 'gold') ? 0.80 : 1.0;
    const crimsonVulnBonus = (auraDebuffEnabled && defender.debuffTimer > 0 && defender.activeDebuff === 'crimson') ? 1.25 : 1.0;
    const emeraldStunBonus = (auraDebuffEnabled && attacker.isP1 && equippedAuraId === 'emerald') ? 7 : 0;
    const emeraldDizzyBonus = (auraDebuffEnabled && attacker.isP1 && equippedAuraId === 'emerald') ? 32 : 0;

    const kouramaruNakedVuln = (defender.id === 'kouramaru' && defender.customState && defender.customState.shellBroken) ? 1.15 : 1.0;
    const sachikoHalfPriceVuln = (defender.customState && (defender.customState.halfPriceTimer || 0) > 0) ? 1.25 : 1.0;
    const miraShameVuln = (defender.customState && (defender.customState.unfilteredTimer || 0) > 0) ? 1.20 : 1.0;
    const megaOverpricedVuln = (defender.customState && (defender.customState.overpricedTimer || 0) > 0) ? 1.20 : 1.0;
    const nowFrameCmd = (typeof frameCounter !== 'undefined' ? frameCounter : 0);
    const hasCmdBonus = !!(attacker && (attacker.commandBonusMult || 1) > 1.0 && (attacker.commandBonusExpiry || 0) >= nowFrameCmd);
    const cmdDmgMult = hasCmdBonus ? attacker.commandBonusMult : 1.0;
    const cmdMtrMult = hasCmdBonus ? (attacker.commandMeterMult || 1.0) : 1.0;
    const justLinkBonus = (attacker && attacker.justLinkMult > 1.0) ? attacker.justLinkMult : 1.0;
    const curComboIdx = (attacker && attacker.comboCount) ? attacker.comboCount : 0;
    const rawComboScale = curComboIdx <= 1 ? 1.0 : Math.max(isAnySuperHit ? 0.65 : 0.40, 1.0 - (curComboIdx - 1) * 0.10);
    const scaledMoveDamage = Math.round(modifiedMove.damage * xrayMult * (attacker.atkMult || 1) * cmdDmgMult * justLinkBonus * rawComboScale * goldAtkPenalty * crimsonVulnBonus * kouramaruNakedVuln * sachikoHalfPriceVuln * miraShameVuln * megaOverpricedVuln);
    const scaledMeterGain = Math.round(modifiedMove.meterGain * (attacker.mtrMult || 1) * cmdMtrMult);

    const applyAuraDebuffToDefender = () => {
        if (auraDebuffEnabled && attacker.isP1 && equippedAuraId !== 'none') {
            const wasAlreadyActive = (defender.debuffTimer > 0 && defender.activeDebuff === equippedAuraId);
            defender.activeDebuff = equippedAuraId;
            defender.debuffTimer = 240;
            if (equippedAuraId === 'gold') {
                defender.meter = Math.max(0, defender.meter - 8);
            }
            if (!wasAlreadyActive) {
                const auraInfo = AURA_CATALOG.find(a => a.id === equippedAuraId);
                if (auraInfo) {
                    spawnCallout(`${auraInfo.debuffLabel}!!`, defender.x, defender.y - 195, auraInfo.color2);
                }
            }
        }
    };

    const prevDefHp = defender.hp;
    const prevDefState = defender.state;
    const prevDefComboable = (prevDefState === 'hit' || prevDefState === 'dizzy' || (defender.timeStopTimer || 0) > 0 || (defender.freezeTimer || 0) > 0 || (defender.buriedTimer || 0) > 0 || (defender.zeroGravityTimer || 0) > 0);
    const stance = defender.guardStance; // 'stand' | 'crouch' | null

    // 4.5. 甲羅丸：殻こもり鉄壁ガード（殻がある状態で↓しゃがみ中は全攻撃を殻が肩代わり・本体ダメージ完全0！）
    if (defender.id === 'kouramaru' && defender.state === 'crouch' && defender.customState && !defender.customState.shellBroken && (defender.customState.shellHp || 0) > 0) {
        const cs = defender.customState;
        const shellDmg = Math.max(12, Math.round(scaledMoveDamage * (modifiedMove.isGuardBreak ? 1.35 : 1.0)));
        cs.shellHp = Math.max(0, cs.shellHp - shellDmg);
        cs.shellHitFlash = 10;
        defender.guardStunTimer = Math.min(10, modifiedMove.blockstun || 8);
        defender.guardPushVx = attacker.facing * Math.max(4, (modifiedMove.pushback || 10) * 0.45);
        attacker.vx = -attacker.facing * 7.5;
        attacker.meter = Math.min(100, attacker.meter + 5);
        defender.meter = Math.min(100, defender.meter + 10);
        if (defender.isP1 && !onlineActive && typeof recordChallengeGuard === 'function') recordChallengeGuard();
        const brokeNow = cs.shellHp <= 0;
        hitStopFrames = brokeNow ? 11 : 4;
        shakeTime = Math.max(shakeTime, brokeNow ? 16 : 6);
        shakeMag = Math.max(shakeMag, brokeNow ? 13 : 5);
        if (typeof BABCharRegistry !== 'undefined') {
            BABCharRegistry.runOnDamaged(defender, attacker, shellDmg, modifiedMove, { isShellGuard: true, shellBrokenNow: brokeNow });
        }
        if (brokeNow) {
            cs.shellBroken = true;
            defender.state = 'dizzy';
            defender.dizzyTimer = 42;
            defender.guardHold = false;
            defender.vx = attacker.facing * 10;
            if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fde047', 8);
            spawnHitSparks(hitX, hitY, '#4ade80', 26);
            spawnHitSparks(hitX, hitY, '#fde047', 16);
            spawnCallout('💥🐢 甲羅大破!! 中身の人間(赤ふんどし一丁)露出!!', defender.x, defender.y - 266, '#f43f5e');
        } else {
            sfx.block();
            spawnHitSparks(hitX, hitY, '#4ade80', 14);
            if (typeof spawnImpactRing === 'function') spawnImpactRing(hitX, hitY, '#4ade80', '#fef08a', 76, 4.5, 11);
            const pct = Math.round((cs.shellHp / Math.max(1, cs.shellMaxHp || 450)) * 100);
            spawnCallout(`🐢🛡️ 鉄壁甲羅ガード!! 本体ダメ0 (殻残 ${cs.shellHp} / ${pct}%)`, defender.x, defender.y - 178, pct <= 30 ? '#facc15' : '#4ade80');
        }
        if (onlineActive) {
            sendOnlineHitSync(attacker, defender, defender.guardStunTimer || 8, 'guard');
        }
        return;
    }

    // 5. Guard Crush (崩 vs ガード)
    if (stance !== null && modifiedMove.isGuardBreak) {
        sfx.guardCrush();
        applyAuraDebuffToDefender();
        defender.state = 'dizzy';
        defender.dizzyTimer = 75 + emeraldDizzyBonus;
        defender.guardStunTimer = 0;
        defender.guardPushVx = 0;
        const crushDmg = Math.floor(scaledMoveDamage * 0.75);
        defender.hp = Math.max(0, defender.hp - crushDmg);
        applyBacteriaEffects(attacker, defender, crushDmg, modifiedMove);
        defender.vx = attacker.facing * 12;
        attacker.meter = Math.min(100, attacker.meter + scaledMeterGain);
        if (attacker.isP1 && !onlineActive) {
            lifetimeStats.guardCrushes++;
            awardBP(25, 'GUARD CRUSH');
            if (typeof recordChallengeGuardBreak === 'function') recordChallengeGuardBreak();
            if (typeof recordChallengeHit === 'function') recordChallengeHit();
            if (typeof recordCharCombatRecord === 'function') recordCharCombatRecord(attacker.id, attacker.comboCount || 1, crushDmg);
        }
        hitStopFrames = 9;
        shakeTime = 14; shakeMag = 12;
        spawnHitSparks(hitX, hitY, '#ec4899', 24);
        if (typeof spawnImpactRing === 'function') spawnImpactRing(hitX, hitY, '#f43f5e', '#f472b6', 130, 6.5, 16);
        if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#f472b6', 7);
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) renderer3D.spawnEvent('guard_crush', hitX, hitY, attacker.facing);
        spawnCallout('💥 GUARD CRUSH!!', defender.x, defender.y - 165, '#f472b6');
        if (typeof trainingOnHit === 'function') {
            trainingOnHit(attacker, defender, crushDmg, modifiedMove, {
                wasInHitstun: prevDefComboable,
                isJustLink: (attacker.justLinkMult || 1) > 1.0,
                isCmd: hasCmdBonus,
                isGuardCrush: true,
                isSuper: false
            });
        }

        applyOnHitCharacterGimmicks(attacker, defender, modifiedMove, isAnySuperHit);
        if (typeof BABCharRegistry !== 'undefined') {
            BABCharRegistry.runOnHit(attacker, defender, prevDefHp - defender.hp, modifiedMove, { isGuardCrush: true });
            BABCharRegistry.runOnDamaged(defender, attacker, prevDefHp - defender.hp, modifiedMove, { isGuardCrush: true });
        }
        if (onlineActive && defender.hp < prevDefHp) {
            sendOnlineHitSync(attacker, defender, defender.dizzyTimer || 75, 'crush');
        }
        checkKO(attacker, defender, modifiedMove);
        return;
    }

    // 6. Directional Hit Level Check vs Guard Stance
    let guardOpenedMsg = null;
    if (stance !== null && !modifiedMove.isGuardBreak && !isAnySuperHit) {
        const isBlocked =
            (hitLevel === 'high') ||
            (hitLevel === 'mid' && stance === 'stand') ||
            (hitLevel === 'low' && stance === 'crouch');

        if (isBlocked) {
            if (typeof trainingOnBlocked === 'function') trainingOnBlocked(attacker, defender);
            sfx.block();
            applyAuraDebuffToDefender();
            const baseChipMult = (auraDebuffEnabled && attacker.isP1 && equippedAuraId === 'crimson') ? 0.42 : 0.14;
            let chip = Math.max(4, Math.floor(scaledMoveDamage * baseChipMult * (modifiedMove.chipMult || 1.0)));
            if (defender.id === 'kraken') {
                chip = Math.max(1, Math.round(chip * 0.2));
                spawnCallout('🗑️ ドラム缶装甲!! (削り80%軽減)', defender.x, defender.y - 140, '#94a3b8');
            } else if (defender.id === 'musashi') {
                chip = Math.max(1, Math.round(chip * 0.25));
                spawnCallout('⚔️ 心眼・見切り!! (削り75%軽減)', defender.x, defender.y - 145, '#22d3ee');
            }
            defender.hp = Math.max(1, defender.hp - chip);
            if (defender.isP1 && !onlineActive && typeof recordChallengeGuard === 'function') recordChallengeGuard();
            if (defender.isP1 && chip > 0) { if (typeof recordChallengeP1Damaged === 'function') recordChallengeP1Damaged(); if (typeof recordSurvivalP1Damaged === 'function') recordSurvivalP1Damaged(); }
            defender.guardStunTimer = modifiedMove.blockstun || 11;

            // ガードバック（密着連打の防止）
            const gPush = Math.max(8.5, modifiedMove.pushback * (modifiedMove.guardPushMult || 1.0) * 1.15);
            defender.guardPushVx = attacker.facing * gPush;
            if (defender.x <= STAGE_LEFT + 22 || defender.x >= STAGE_RIGHT - 22) {
                attacker.vx = -attacker.facing * (gPush * 1.15);
            } else {
                attacker.vx = -attacker.facing * Math.max(6.5, gPush * 0.55);
            }

            // 強攻撃・足払い・突進・フィニッシュをガードされた時の硬直差ペナルティ
            attacker.wasBlocked = true;
            const extraRec = modifiedMove.blockRecoveryExtra || 0;
            if (extraRec > 0) {
                attacker.recoveryPenalty = (attacker.recoveryPenalty || 0) + extraRec;
            }

            attacker.meter = Math.min(100, attacker.meter + 5);
            defender.meter = Math.min(100, defender.meter + 9);
            hitStopFrames = extraRec >= 12 ? 4 : 2;
            spawnHitSparks(hitX, hitY, '#38bdf8', extraRec >= 12 ? 12 : 9);
            if (typeof spawnImpactRing === 'function') {
                spawnImpactRing(hitX, hitY, '#38bdf8', '#bae6fd', extraRec >= 12 ? 70 : 54, 3.5, 10);
            }
            if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
                renderer3D.spawnEvent('guard', hitX, hitY, attacker.facing);
            }
            spawnCallout(extraRec >= 12 ? '🛡️ GUARD!! (反撃チャンス!)' : '🛡️ GUARD', defender.x, defender.y - 150, '#38bdf8');
            if (typeof BABCharRegistry !== 'undefined' && prevDefHp > defender.hp) {
                BABCharRegistry.runOnDamaged(defender, attacker, prevDefHp - defender.hp, modifiedMove, { isBlocked: true });
            }
            if (onlineActive) {
                sendOnlineHitSync(attacker, defender, defender.guardStunTimer || 11, 'guard');
            }
            return;
        } else {
            guardOpenedMsg = hitLevel === 'low'
                ? '⚡ LOW HIT!! (下段崩し!)'
                : '⚡ OVERHEAD!! (中段崩し!)';
        }
    }

    // 7. Clean / Counter / Super Hit
    applyAuraDebuffToDefender();

    let finalDamage = scaledMoveDamage;
    if (isCounterHit) {
        finalDamage = Math.floor(finalDamage * 1.35);
        sfx.counterHit();
        if (attacker.isP1 && !onlineActive) {
            lifetimeStats.counterHits++;
            awardBP(20, 'COUNTER');
            if (typeof recordChallengeCounterHit === 'function') recordChallengeCounterHit();
        }
        spawnCallout('⚡ COUNTER HIT!!', defender.x, defender.y - 170, '#fde047');
        if (attacker.id === 'hakuryu' && typeof window.triggerHakuryuSilverFollowup === 'function') {
            window.triggerHakuryuSilverFollowup(attacker, defender, 'counter');
        }
        hitStopFrames = 8; shakeTime = 11; shakeMag = 11;
        if (typeof spawnCounterCross === 'function') spawnCounterCross(hitX, hitY, '#fde047', 94, 16);
        if (typeof spawnImpactRing === 'function') spawnImpactRing(hitX, hitY, '#facc15', '#ffffff', 108, 5, 14);
        if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fef08a', 7);
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
            renderer3D.spawnEvent('counter', hitX, hitY, attacker.facing);
        }
    } else if (modifiedMove.isSuper) {
        sfx.hitHeavy();
        spawnCallout('🔥 SUPER FINISH!!', defender.x, defender.y - 170, '#ef4444');
        hitStopFrames = 9; shakeTime = 16; shakeMag = 14;
        if (typeof spawnImpactRing === 'function') spawnImpactRing(hitX, hitY, '#ef4444', '#fde047', 145, 7, 18);
        if (typeof triggerScreenFlash === 'function') triggerScreenFlash('#fde047', 8);
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
            renderer3D.spawnEvent('super_hit', hitX, hitY, attacker.facing);
        }
    } else if (modifiedMove.damage >= 90 || modifiedMove.causesKnockdown) {
        sfx.hitHeavy();
        hitStopFrames = 5; shakeTime = 8; shakeMag = 8;
        if (typeof spawnImpactRing === 'function') spawnImpactRing(hitX, hitY, '#fb923c', '#fef08a', 82, 4.5, 12);
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
            renderer3D.spawnEvent('hit_heavy', hitX, hitY, attacker.facing);
        }
    } else {
        sfx.hitLight();
        hitStopFrames = 2; shakeTime = 3; shakeMag = 4;
        if (typeof renderer3D !== 'undefined' && renderer3D.spawnEvent) {
            renderer3D.spawnEvent('hit_light', hitX, hitY, attacker.facing);
        }
    }

    if (guardOpenedMsg && !isCounterHit && !modifiedMove.isSuper) {
        spawnCallout(guardOpenedMsg, defender.x, defender.y - 165, '#facc15');
    }

    if (attacker.isP1 && !onlineActive && modifiedMove.isGuardBreak && typeof recordChallengeGuardBreak === 'function') {
        recordChallengeGuardBreak();
    }

    // ザ・ワールド式：時間停止中の相手への追撃はダメージを蓄積し、時間再開時に一気に解放！
    const wasAlreadyTimeStopped = (defender.timeStopTimer || 0) > 0;
    if (wasAlreadyTimeStopped) {
        defender.timeStopStoredDamage = (defender.timeStopStoredDamage || 0) + finalDamage;
        defender.timeStopStoredHits = (defender.timeStopStoredHits || 0) + 1;
        defender.timeStopAttacker = attacker;
        if (isAnySuperHit) defender.timeStopStoredSuper = true;
        defender.state = 'hit';
        defender.vx = 0;
        defender.vy = 0;
        attacker.comboCount++;
        attacker.comboDamage += finalDamage;
        attacker.comboTimer = Math.max(attacker.comboTimer || 0, (defender.timeStopTimer || 0) + 45);
        if (attacker.isP1 && typeof recordChallengeCombo === 'function') recordChallengeCombo(attacker.comboCount);
        if (attacker.isP1 && typeof recordChallengeHit === 'function') recordChallengeHit();
        if (typeof trainingOnHit === 'function') {
            trainingOnHit(attacker, defender, finalDamage, modifiedMove, {
                wasInHitstun: true,
                isJustLink: (attacker.justLinkMult || 1) > 1.0,
                isCmd: hasCmdBonus,
                isSuper: isAnySuperHit
            });
        }
        if (attacker.isP1 && gameMode !== 'training' && attacker.comboCount > lifetimeStats.maxCombo) {
            lifetimeStats.maxCombo = attacker.comboCount;
        }
        if (attacker.isP1 && typeof recordCharCombatRecord === 'function') {
            recordCharCombatRecord(attacker.id, attacker.comboCount, finalDamage);
        }
        attacker.meter = Math.min(100, attacker.meter + scaledMeterGain);
        spawnHitSparks(hitX, hitY, '#fde047', 16);
        spawnCallout(`⏱️ 蓄積 +${finalDamage} (計 ${Math.round(defender.timeStopStoredDamage)} / ${defender.timeStopStoredHits}HIT)`, defender.x, defender.y - 165, '#fde047');
        if (typeof BABCharRegistry !== 'undefined') {
            BABCharRegistry.runOnHit(attacker, defender, finalDamage, modifiedMove, { isCounter: isCounterHit, isSuper: !!modifiedMove.isSuper });
        }
        return;
    }

    defender.hp = Math.max(0, defender.hp - finalDamage);
    applyBacteriaEffects(attacker, defender, finalDamage, modifiedMove);
    defender.guardStunTimer = 0;
    defender.guardPushVx = 0;
    defender.attackType = null;
    defender.attackVariant = null;
    defender.recoveryPenalty = 0;
    defender.state = 'hit';
    defender.stateTimer = modifiedMove.hitstun + (isCounterHit ? 6 : 0) + emeraldStunBonus;
    defender.vx = attacker.facing * modifiedMove.pushback;
    if (modifiedMove.isSuper || modifiedMove.isGuardBreak) defender.vy = -10.5;

    // Giga-Pump (HP<=50%), Matryona Stage 0 (HP>80%) & Senju Kannon (常時軽打撃アーマー) Super Armor against Light hits
    let armored = false;
    const isAmaArmorReady = (defender.id === 'amaterasu' && defender.hp > 0 && ((defender.customState && defender.customState.sunArmorCd) || 0) <= 0);
    const isPestArmorReady = (defender.id === 'drpest' && defender.hp > 0 && ((defender.customState && defender.customState.pestArmorCd) || 0) <= 0);
    const isMegaArmorReady = (defender.id === 'megamart' && defender.hp > 0 && ((defender.customState && defender.customState.megamartArmorCd) || 0) <= 0);
    const isBsodArmorReady = (defender.id === 'bsodzero' && defender.hp > 0 && ((defender.customState && defender.customState.bsodArmorCd) || 0) <= 0);
    const isVulcanArmorReady = (defender.id === 'vulcan' && defender.hp > 0 && ((defender.customState && defender.customState.vulcanArmorCd) || 0) <= 0);
    const isHakuryuArmorReady = (defender.id === 'hakuryu' && defender.hp > 0 && ((defender.customState && defender.customState.hakuryuArmorCd) || 0) <= 0);
    const isLeakArmorReady = (defender.id === 'brokerleak' && defender.hp > 0 && ((defender.customState && defender.customState.leakArmorCd) || 0) <= 0);
    const isRingArmorReady = (defender.id === 'ringmaster' && defender.hp > 0 && ((defender.customState && defender.customState.ringArmorCd) || 0) <= 0);
    const isGoldArmorReady = (defender.id === 'eldorado' && defender.hp > 0 && ((defender.customState && defender.customState.eldoradoArmorCd) || 0) <= 0);
    const isHyakkiArmor = (defender.id === 'hyakki' && defender.hp > 0);
    if ((defender.id === 'gigapump' && defender.hp > 0 && defender.hp <= defender.maxHp * 0.5) ||
        (defender.id === 'matryona' && defender.hp > defender.maxHp * 0.8) ||
        (defender.id === 'senju' && defender.hp > 0) ||
        isHyakkiArmor ||
        isAmaArmorReady ||
        isPestArmorReady ||
        isMegaArmorReady ||
        isBsodArmorReady ||
        isVulcanArmorReady ||
        isHakuryuArmorReady ||
        isLeakArmorReady ||
        isRingArmorReady ||
        isGoldArmorReady) {
        const armorThreshold = isHyakkiArmor ? 85 : 80;
        if (!modifiedMove.isGuardBreak && !isAnySuperHit && !modifiedMove.causesKnockdown && modifiedMove.damage < armorThreshold) {
            armored = true;
            defender.state = prevDefState === 'ko' ? 'idle' : prevDefState;
            defender.stateTimer = 0;
            defender.vx *= 0.15;
            if (isAmaArmorReady && defender.customState) {
                defender.customState.sunArmorCd = 150;
            }
            if (isPestArmorReady && defender.customState) {
                defender.customState.pestArmorCd = 160;
            }
            if (isMegaArmorReady && defender.customState) {
                defender.customState.megamartArmorCd = 150;
            }
            if (isBsodArmorReady && defender.customState) {
                defender.customState.bsodArmorCd = 150;
            }
            if (isVulcanArmorReady && defender.customState) {
                defender.customState.vulcanArmorCd = 135;
            }
            if (isHakuryuArmorReady && defender.customState) {
                defender.customState.hakuryuArmorCd = 145;
            }
            if (isLeakArmorReady && defender.customState) {
                defender.customState.leakArmorCd = 150;
            }
            if (isRingArmorReady && defender.customState) {
                defender.customState.ringArmorCd = 150;
            }
            if (isGoldArmorReady && defender.customState) {
                defender.customState.eldoradoArmorCd = 150;
            }
            spawnCallout(
                defender.id === 'hyakki'
                    ? '👹 百鬼外殻!! (怪異アーマー)'
                    : (defender.id === 'eldorado'
                        ? '🏴‍☠️ 純金海賊鎧アーマー!! (財宝の重み!)'
                        : (defender.id === 'ringmaster'
                        ? '🎩 団長の威厳アーマー!! (ショーは止まらない!)'
                        : (defender.id === 'brokerleak'
                        ? '🕵️ 情報保護アーマー!! (闇の防壁)'
                        : (defender.id === 'hakuryu'
                        ? '🐉 白龍の不屈!! (初代覇気アーマー)'
                        : (defender.id === 'vulcan'
                            ? '🌋 黒曜石マッスル!! (溶岩パンプアーマー)'
                            : (defender.id === 'bsodzero'
                                ? '💻 カーネル保護!! (アクセス拒否アーマー)'
                                : (defender.id === 'megamart'
                                    ? '🛒 鉄カート装甲!! (定価死守アーマー)'
                                    : (defender.id === 'drpest'
                                        ? '🐦‍⬛ 外科医の冷徹!! (手術継続アーマー)'
                                        : (defender.id === 'senju'
                                            ? '🙏 不動の慈悲!! (巨像アーマー)'
                                            : (defender.id === 'amaterasu'
                                                ? '☀️ 太陽神の威厳!! (ライブ継続アーマー)'
                                                : (defender.id === 'matryona' ? '🪆 SUPER ARMOR!! (特大外殻ガード)' : '💪 SUPER ARMOR!! (パンプアップ耐性)'))))))))))),
                defender.x, defender.y - (defender.id === 'senju' || defender.id === 'hyakki' || defender.id === 'megamart' || defender.id === 'bsodzero' || defender.id === 'vulcan' || defender.id === 'brokerleak' || defender.id === 'ringmaster' || defender.id === 'eldorado' ? 240 : (defender.id === 'amaterasu' || defender.id === 'drpest' || defender.id === 'hakuryu' ? 215 : 180)),
                defender.id === 'eldorado' ? '#fef08a' : (defender.id === 'ringmaster' ? '#fde047' : (defender.id === 'brokerleak' ? '#f472b6' : (defender.id === 'hakuryu' ? '#e0f2fe' : (defender.id === 'vulcan' ? '#fb923c' : (defender.id === 'megamart' || defender.id === 'bsodzero' ? '#7dd3fc' : (defender.id === 'drpest' ? '#6ee7b7' : (defender.id === 'hyakki' ? '#fca5a5' : (defender.id === 'senju' || defender.id === 'amaterasu' ? '#fef08a' : (defender.id === 'matryona' ? '#fde047' : '#fb923c')))))))))
            );
        }
    }

    if (!armored && !modifiedMove.isSuperIntermediate) {
        defender.consecutiveHits = (defender.consecutiveHits || 0) + 1;
    }

    attacker.comboCount++;
    attacker.comboDamage += finalDamage;
    attacker.comboTimer = 55;
    if (attacker.isP1 && typeof recordChallengeCombo === 'function') recordChallengeCombo(attacker.comboCount);
    if (attacker.isP1 && typeof recordChallengeHit === 'function') recordChallengeHit();
    if (defender.isP1 && finalDamage > 0) { if (typeof recordChallengeP1Damaged === 'function') recordChallengeP1Damaged(); if (typeof recordSurvivalP1Damaged === 'function') recordSurvivalP1Damaged(); }
    if (typeof trainingOnHit === 'function') {
        trainingOnHit(attacker, defender, finalDamage, modifiedMove, {
            wasInHitstun: prevDefComboable,
            isJustLink: (attacker.justLinkMult || 1) > 1.0,
            isCmd: hasCmdBonus,
            isSuper: isAnySuperHit,
            isSuperIntermediate: !!modifiedMove.isSuperIntermediate
        });
    }
    if (attacker.isP1 && gameMode !== 'training' && attacker.comboCount > lifetimeStats.maxCombo) {
        lifetimeStats.maxCombo = attacker.comboCount;
    }
    if (attacker.isP1 && typeof recordCharCombatRecord === 'function') {
        recordCharCombatRecord(attacker.id, attacker.comboCount, finalDamage);
    }
    attacker.meter = Math.min(100, attacker.meter + scaledMeterGain);
    defender.meter = Math.min(100, defender.meter + Math.floor(scaledMeterGain * 0.65));

    spawnHitSparks(hitX, hitY, isCounterHit ? '#fde047' : '#fb923c', 16);

    applyOnHitCharacterGimmicks(attacker, defender, modifiedMove, isAnySuperHit);
    if (typeof BABCharRegistry !== 'undefined') {
        BABCharRegistry.runOnHit(attacker, defender, finalDamage, modifiedMove, { isCounter: isCounterHit, isSuper: !!modifiedMove.isSuper });
        BABCharRegistry.runOnDamaged(defender, attacker, finalDamage, modifiedMove, { isCounter: isCounterHit, isSuper: !!modifiedMove.isSuper });
    }

    const gimmickImmobilized = (defender.timeStopTimer > 0) || (!isAnySuperHit && (
        defender.freezeTimer > 0 ||
        defender.zeroGravityTimer > 0 ||
        defender.dizzyTimer > 0 ||
        (defender.buriedTimer || 0) > 0
    ));

    let hitResult = 'hit';
    const aliveOrTraining = (defender.hp > 0 || gameMode === 'training');
    const inWallChase = (defender.wallBounceTimer || 0) > 0 && (defender.wallBounceGraceHits || 0) > 0;
    const isWallEnderMove = !!(modifiedMove.isSuper || modifiedMove.isGuardBreak || modifiedMove.causesKnockdown);
    if (!armored && aliveOrTraining && !gimmickImmobilized && !modifiedMove.isSuperIntermediate) {
        if (gameMode === 'training' && defender.hp <= 0) defender.hp = 1;
        const reachedChainCap = ((attacker && attacker.chainStepCount) || 0) >= 6 || defender.consecutiveHits >= KNOCKDOWN_HIT_COUNT;
        if (inWallChase && !isWallEnderMove) {
            // 壁バウンド追撃中：最大2発まで浮かせを維持して超必殺や強〆へ繋げる！
            defender.wallBounceGraceHits = Math.max(0, (defender.wallBounceGraceHits || 0) - 1);
            defender.vy = Math.min(defender.vy, -6.4);
            defender.vx = attacker.facing * Math.min(5.2, Math.max(2.4, (modifiedMove.pushback || 8) * 0.35));
            defender.stateTimer = Math.max(defender.stateTimer, 36);
            defender.wallBounceTimer = Math.max(defender.wallBounceTimer || 0, 28);
        } else if (modifiedMove.causesKnockdown || reachedChainCap) {
            const strongWallCarry = !!(
                !defender.wallBounceUsed &&
                !modifiedMove.isSuper &&
                (modifiedMove.causesKnockdown || modifiedMove.variant === 'comboFinish' || modifiedMove.variant === 'heavy2' || (modifiedMove.damage || 0) >= 95 || reachedChainCap)
            );
            defender.vx = attacker.facing * Math.max(strongWallCarry ? 15.8 : 12, modifiedMove.pushback || 12);
            defender.vy = modifiedMove.launchVy || -9.2;
            defender.enterKnockdown(attacker, false);
            if (strongWallCarry) {
                defender.wallBounceArmed = true;
            }
            hitResult = 'knockdown';
        } else if (modifiedMove.popVy && modifiedMove.popVy < 0) {
            defender.vy = modifiedMove.popVy;
            defender.stateTimer = Math.max(defender.stateTimer, 36);
        }
    }

    if (typeof trainingOnHitResult === 'function') {
        trainingOnHitResult(attacker, defender, hitResult, isAnySuperHit && !modifiedMove.isSuperIntermediate);
    }
    if (onlineActive && defender.hp < prevDefHp) {
        sendOnlineHitSync(attacker, defender, defender.stateTimer || 18, hitResult);
    }

    checkKO(attacker, defender, modifiedMove);
}

function checkKO(attacker, defender, move = null) {
    if (!defender) return;
    // 練習モード：KO・ラウンド終了なし（HP0は1で踏みとどまる。人形はダルマのように転がって復帰）
    if (gameMode === 'training') {
        if (defender.hp <= 0) {
            defender.hp = 1;
            if (defender.id === SMILE_DUMMY_ID && defender.state !== 'knockdown' && attacker) {
                defender.vx = attacker.facing * 12;
                defender.vy = -8.5;
                defender.enterKnockdown(attacker, false);
            }
        }
        return;
    }
    if ((defender.id === 'dragon' && (defender.isFlying || !defender.isGrounded)) || defender.id === 'matron') {
        return;
    }

    if (defender.id === 'pulserobo' && defender.hp <= 0 && !defender.hasAutoRevived && gameState === 'playing') {
        defender.hasAutoRevived = true;
        defender.hp = Math.round(defender.maxHp * 0.30);
        defender.displayHp = defender.hp;
        defender.state = 'idle';
        defender.stateTimer = 0;
        defender.dizzyTimer = 0;
        defender.knockdownTimer = 0;
        defender.wakeupTimer = 0;
        defender.invincibleTimer = WAKEUP_INVULN_FRAMES;

        sfx.defibShockSound();
        sfx.superFlash();
        shakeTime = 16; shakeMag = 14;
        spawnHitSparks(defender.x, defender.y - 90, '#2dd4bf', 28);
        spawnHitSparks(defender.x, defender.y - 90, '#fde047', 20);
        spawnCallout('⚡ 360J AUTO-SHOCK!! 自動蘇生 (HP30%回復)', defender.x, defender.y - 185, '#2dd4bf');

        if (attacker && Math.abs(attacker.x - defender.x) < 260) {
            attacker.vx = -attacker.facing * 16;
            attacker.vy = -8;
        }
        return;
    }

    if (defender.id === 'bitbraver' && defender.hp <= 0 && !(defender.customState && defender.customState.reviveUsed) && gameState === 'playing') {
        if (typeof BABCharRegistry !== 'undefined') {
            BABCharRegistry.runOnDamaged(defender, attacker, 1, move || {}, { isLethalSave: true });
            if (defender.hp > 0) return;
        }
    }

    if (defender.hp <= 0 && gameState === 'playing') {
        defender.hp = 0;
        defender.state = 'ko';
        defender.buriedTimer = 0;
        defender.knockdownTimer = 0;
        defender.wakeupTimer = 0;
        defender.invincibleTimer = 0;
        defender.knockdownLanded = false;
        defender.vy = -10;
        defender.vx = attacker ? attacker.facing * 12 : 0;
        const isSuperKill = !!((move && (move.isSuper || move.key === 'super')) || (typeof isAnySuperHit !== 'undefined' && isAnySuperHit) || (attacker && attacker.attackType === 'super'));
        const mvVariant = (move && move.variant) || (attacker && attacker.attackVariant) || '';
        const isComboFinishKill = (mvVariant === 'comboFinish' || mvVariant === 'heavy2' || (attacker && (attacker.chainStepCount || 0) >= 5));
        const isWallBounceKill = ((defender.wallBounceTimer || 0) > 0);
        const isCounterKill = !!defender.lastHitWasCounter;
        const isComebackKill = !!(attacker && attacker.maxHp > 0 && attacker.hp > 0 && (attacker.hp / attacker.maxHp) <= 0.25);
        const curMoveRef = (attacker && typeof attacker.getCurrentMove === 'function') ? attacker.getCurrentMove() : null;
        const finishMoveName = (move && move.name) || (curMoveRef && curMoveRef.name) || '';
        if (attacker && attacker.isP1 && isSuperKill) {
            lifetimeStats.superFinishes++;
        }
        if (typeof recordChallengeRoundFinish === 'function') {
            recordChallengeRoundFinish(!!(attacker && attacker.isP1 && isSuperKill));
        }
        handleRoundEnd(attacker, {
            isSuperKill,
            isComboFinishKill,
            isWallBounceKill,
            isCounterKill,
            isComebackKill,
            moveName: finishMoveName,
            variant: mvVariant,
            hitX: defender.x,
            hitY: Math.min(GROUND_Y - 72, Math.max(140, defender.y - 96)),
            attackerName: attacker ? attacker.name : ''
        });
    }
}

// 共通の方向入力マッピング（感染中のあべこべ変換込みで inputDown / inputForward / inputBack を更新）
function syncFighterDirectionalInputs(fighter, pad, useOnlineInversion = false) {
    if (!fighter || !pad) return { effUp: false, effDown: false, effLeft: false, effRight: false };
    const isInfected = (fighter.infectionTimer || 0) > 0;
    let effUp, effDown, effLeft, effRight;
    if (isInfected) {
        if (useOnlineInversion) {
            effLeft  = !!pad.right;
            effRight = !!pad.left;
            effUp    = !!pad.down;
            effDown  = !!pad.up;
        } else {
            effUp    = !!(pad.left || pad.right);
            effLeft  = !!pad.up;
            effRight = !!pad.down;
            effDown  = false;
        }
    } else {
        effUp    = !!pad.up;
        effDown  = !!pad.down;
        effLeft  = !!pad.left;
        effRight = !!pad.right;
    }
    fighter.inputDown = effDown;
    fighter.inputForward = (fighter.facing === 1 && effRight) || (fighter.facing === -1 && effLeft);
    fighter.inputBack = (fighter.facing === 1 && effLeft) || (fighter.facing === -1 && effRight);
    return { effUp, effDown, effLeft, effRight };
}

function updateCPU() {
    if (typeof isOnlineActive === 'function' && isOnlineActive()) return;
    if (typeof isOnlineMode !== 'undefined' && isOnlineMode) return;
    if (gameState !== 'playing') return;

    const cpu = player2;
    const p1 = player1;
    if (!cpu || !p1 || cpu.hp <= 0) return;

    if (cpu.timeStopTimer > 0 || cpu.freezeTimer > 0 || cpu.zeroGravityTimer > 0 || (cpu.buriedTimer || 0) > 0) {
        cpu.guardHold = false;
        if (cpu.freezeTimer > 0 && cpu.freezeMashable && cpu.freezeSource === 'vending') {
            const mashDiff = cpuDifficulty === 'easy' ? 0.35 : (cpuDifficulty === 'hard' ? 0.90 : 0.65);
            if (Math.random() < 0.048 * mashDiff) {
                tryMashBreakFreeze(cpu);
            }
        }
        return;
    }

    cpu.inputDown = false;
    cpu.inputForward = false;
    cpu.inputBack = false;

    const dist = Math.abs(p1.x - cpu.x);
    let diffRate = cpuDifficulty === 'easy' ? 0.35 : cpuDifficulty === 'normal' ? 0.68 : 0.92;
    if (gameMode === 'challenge') {
        const effIdx = (typeof intrusionState !== 'undefined' && intrusionState.active && typeof intrusionState.stageIdx === 'number')
            ? intrusionState.stageIdx
            : (typeof getActiveChallengeStageIndex === 'function' ? getActiveChallengeStageIndex() : challengeStageIndex);
        const st = (typeof getActiveChallengeScaling === 'function')
            ? getActiveChallengeScaling(effIdx)
            : CHALLENGE_STAGE_SCALING[Math.min(effIdx, CHALLENGE_STAGE_SCALING.length - 1)];
        const diffMod = cpuDifficulty === 'easy' ? -0.14 : (cpuDifficulty === 'hard' ? 0.10 : 0);
        diffRate = Math.max(0.28, Math.min(0.98, st.aiRate + diffMod));
    } else if (gameMode === 'survival') {
        diffRate = Math.min(0.95, 0.45 + survivalStreak * 0.05);
    } else if (gameMode === 'scenario' && typeof BABScenario !== 'undefined') {
        const scEp = BABScenario.getActiveEpisode();
        const baseAi = (scEp && typeof scEp.aiRate === 'number') ? scEp.aiRate : 0.72;
        const diffMod = cpuDifficulty === 'easy' ? -0.14 : (cpuDifficulty === 'hard' ? 0.10 : 0);
        diffRate = Math.max(0.32, Math.min(0.96, baseAi + diffMod));
    }

    // 1. 空中ジャンプ中の飛び込み攻撃
    if (cpu.state === 'jump' && !cpu.isGrounded && !(cpu.id === 'dragon' && cpu.isFlying)) {
        if (cpu.vy > -2 && dist < 175 && Math.random() < 0.25 * diffRate) {
            cpu.startAttack(Math.random() < 0.72 ? 'heavy' : 'light', Math.random() < 0.72 ? 'airHeavy' : 'airLight');
        }
        return;
    }

    // 2. ダウン中の起き上がり読み合い（後方受け身 / 起き上がり反撃 / 通常無敵起き）
    if (cpu.state === 'knockdown') {
        cpu.guardHold = false;
        cpu.cpuStringPlan = null;
        if (cpu.isGrounded && cpu.knockdownElapsed >= DOWN_OPTION_DELAY + 2 && !cpu.cpuDownDecision) {
            const awaySpace = cpu.facing === 1 ? (cpu.x - STAGE_LEFT) : (STAGE_RIGHT - cpu.x);
            const r = Math.random();
            if (awaySpace > 95 && r < 0.36 * diffRate + 0.12) {
                cpu.cpuDownDecision = 'roll';
                cpu.tryBackRoll(p1);
            } else if (dist < 145 && r < 0.52) {
                cpu.cpuDownDecision = 'wakeupAtk';
                cpu.startAttack('light', 'wakeupAtk');
            } else {
                cpu.cpuDownDecision = 'stand';
            }
        }
        return;
    }
    if (cpu.state === 'wakeup') {
        cpu.guardHold = false;
        return;
    }

    // 3. 連携コンボの継続（ヒットした時のみ2段・3段目を繋ぐ／ガードされたら無理打ちしない）
    if (cpu.state === 'attack') {
        if (cpu.hasHit && cpu.cpuStringPlan && cpu.cpuStringPlan.length > 0) {
            const curMove = cpu.getCurrentMove();
            if (cpu.attackFrame >= curMove.startup + 1) {
                if (cpu.wasBlocked && cpuDifficulty !== 'easy' && Math.random() < diffRate * 0.75) {
                    cpu.cpuStringPlan = null;
                } else {
                    const nextVariant = cpu.cpuStringPlan.shift();
                    const baseBtn = getMoveVariantBaseType(nextVariant);
                    cpu.startAttack(baseBtn, nextVariant);
                }
            }
        }
        return;
    }

    if (cpu.state === 'hit' || cpu.state === 'dizzy' || cpu.state === 'ko') {
        cpu.guardHold = false;
        cpu.cpuStringPlan = null;
        return;
    }

    if (cpu.guardStunTimer > 0) {
        cpu.guardHold = true;
        cpu.vx = 0;
        return;
    }

    // 4. バクテリア感染時の混乱挙動
    if (cpu.infectionTimer > 0 && Math.random() < 0.22) {
        cpu.guardHold = false;
        if (cpu.isGrounded && Math.random() < 0.45) {
            cpu.vy = -16.5;
            cpu.state = 'jump';
        } else {
            cpu.vx = -cpu.facing * 5.0;
            cpu.state = 'walk';
        }
        return;
    }

    if (cpu.id === 'dragon') {
        if (!cpu.isFlying && cpu.isGrounded && cpu.flightFuel > 110 && Math.random() < 0.035 * diffRate) {
            cpu.isFlying = true;
            cpu.y -= 6;
            cpu.vy = -10;
            cpu.state = 'jump';
        } else if (cpu.isFlying && (cpu.flightFuel < 20 || Math.random() < 0.02)) {
            cpu.isFlying = false;
        }
    }

    // 5. 確定反撃（プレイヤーが強攻撃・足払い・崩しを空振り or ガードされて大隙中）
    if (p1.state === 'attack' && cpu.isGrounded) {
        const p1Move = p1.getCurrentMove();
        const p1RemFrames = (p1Move.totalFrames + (p1.recoveryPenalty || 0)) - p1.attackFrame;
        if (p1.attackFrame > p1Move.activeEnd && p1RemFrames >= 10 && dist < 185 && Math.random() < diffRate * 0.85) {
            cpu.guardHold = false;
            cpu.cpuGuardTimer = 0;
            if (cpu.meter >= 100 && Math.random() < 0.45) {
                cpu.startAttack('super');
            } else if (dist < 145) {
                cpu.cpuStringPlan = ['light2', Math.random() < 0.5 ? 'light3' : 'comboHeavy'];
                cpu.startAttack('light', 'light');
            } else {
                cpu.startAttack('heavy', 'lowHeavy');
            }
            return;
        }
    }

    // Specialist CPU AI behaviors
    if (cpu.id === 'drskull' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (p1.state === 'attack' && p1.attackType !== 'special' && p1.attackType !== 'super' && dist < 215 && Math.random() < 0.35) {
            cpu.state = 'crouch';
            cpu.guardHold = false;
            cpu.vx = 0;
            return;
        }
    }

    if (cpu.id === 'kouramaru' && cpu.isGrounded && cpu.customState && !cpu.customState.shellBroken && (cpu.customState.shellHp || 0) > 0 && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (p1.state === 'attack' && dist < 230 && Math.random() < 0.42) {
            cpu.state = 'crouch';
            cpu.guardHold = false;
            cpu.vx = 0;
            return;
        }
    }

    if (cpu.id === 'kraken' && cpu.isGrounded && ((p1.state === 'attack' && dist < 210 && Math.random() < 0.32))) {
        if (cpu.state === 'idle' || cpu.state === 'walk') {
            cpu.state = 'crouch';
            cpu.guardHold = false;
            cpu.vx = 0;
            return;
        }
    }

    if (cpu.id === 'senju' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 440 && Math.random() < 0.14 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 165 && dist <= 375 && Math.random() < 0.068 * diffRate) {
            cpu.guardHold = false;
            const rS = Math.random();
            if (rS < 0.34) cpu.startAttack('heavy', 'fwdHeavy');       // 天罰・巨大霊体掌プレス
            else if (rS < 0.64) cpu.startAttack('heavy', 'lowHeavy');  // 地中蓮華・千手拘束
            else cpu.startAttack('heavy', 'heavy');                    // 六道法具3WAY弾幕
            return;
        }
        if (dist <= 290 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.15 * diffRate : Math.random() < 0.045 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special'); // 大慈悲の万手握殺
            return;
        }
    }

    if (cpu.id === 'amaterasu' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 480 && Math.random() < 0.14 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 155 && dist <= 385 && Math.random() < 0.065 * diffRate) {
            cpu.guardHold = false;
            const rA = Math.random();
            if (rA < 0.36) cpu.startAttack('heavy', 'lowHeavy');
            else if (rA < 0.70) cpu.startAttack('heavy', 'heavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 265 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.14 * diffRate : Math.random() < 0.042 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'hyakki' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 490 && Math.random() < 0.16 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 390 && Math.random() < 0.075 * diffRate) {
            cpu.guardHold = false;
            const rH = Math.random();
            if (rH < 0.35) cpu.startAttack('heavy', 'fwdHeavy');       // がしゃどくろ・大頭蓋圧殺
            else if (rH < 0.67) cpu.startAttack('heavy', 'lowHeavy');  // 黄泉の鬼火・怨念這い手
            else cpu.startAttack('heavy', 'heavy');                    // 百鬼大行進・三妖弾幕
            return;
        }
        if (dist <= 295 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.17 * diffRate : Math.random() < 0.052 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special'); // 大百鬼・丸呑み怨嗟
            return;
        }
    }

    if (cpu.id === 'drpest' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 480 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 375 && Math.random() < 0.068 * diffRate) {
            cpu.guardHold = false;
            const rP = Math.random();
            if (rP < 0.36) cpu.startAttack('heavy', 'heavy');          // 疫病カラス群3WAY
            else if (rP < 0.68) cpu.startAttack('heavy', 'lowHeavy');  // 禁忌アンプル毒霧
            else cpu.startAttack('heavy', 'fwdHeavy');                 // 骨鋸ジェット突貫
            return;
        }
        if (dist <= 275 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.15 * diffRate : Math.random() < 0.045 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special'); // 外科用クランプ・強制摘出
            return;
        }
    }

    if (cpu.id === 'megamart' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 500 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 385 && Math.random() < 0.068 * diffRate) {
            cpu.guardHold = false;
            const rM = Math.random();
            if (rM < 0.38) cpu.startAttack('heavy', 'heavy');          // 定価3倍バーコード砲
            else if (rM < 0.70) cpu.startAttack('heavy', 'lowHeavy');  // 特売缶詰アバランチ
            else cpu.startAttack('heavy', 'fwdHeavy');                 // 暴走カート戦車プレス
            return;
        }
        if (dist <= 282 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.15 * diffRate : Math.random() < 0.045 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special'); // 自動ドア挟みプレス
            return;
        }
    }

    if (cpu.id === 'bsodzero' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 500 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 385 && Math.random() < 0.070 * diffRate) {
            cpu.guardHold = false;
            const rB = Math.random();
            if (rB < 0.38) cpu.startAttack('heavy', 'heavy');          // エラーウィンドウ嵐
            else if (rB < 0.70) cpu.startAttack('heavy', 'lowHeavy');  // 砂時計フリーズ
            else cpu.startAttack('heavy', 'fwdHeavy');                 // フレームスキップ突進
            return;
        }
        if (dist <= 280 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.15 * diffRate : Math.random() < 0.045 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special'); // ドラッグ＆ドロップ強制移動
            return;
        }
    }

    if (cpu.id === 'vulcan' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 500 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 385 && Math.random() < 0.070 * diffRate) {
            cpu.guardHold = false;
            const rV = Math.random();
            if (rV < 0.36) cpu.startAttack('heavy', 'heavy');          // 大地割り溶岩波
            else if (rV < 0.68) cpu.startAttack('heavy', 'lowHeavy');  // 極熱ロウリュ噴泉柱
            else cpu.startAttack('heavy', 'fwdHeavy');                 // 火砕流ショルダータックル
            return;
        }
        if (dist <= 280 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.16 * diffRate : Math.random() < 0.048 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special'); // 1000トン・マグマベアハッグ
            return;
        }
    }

    if (cpu.id === 'unko' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 480 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 145 && dist <= 345 && Math.random() < 0.068 * diffRate) {
            cpu.guardHold = false;
            const rUn = Math.random();
            if (rUn < 0.42) cpu.startAttack('heavy', 'heavy');
            else if (rUn < 0.74) cpu.startAttack('heavy', 'fwdHeavy');
            else cpu.startAttack('heavy', 'lowHeavy');
            return;
        }
        if (dist <= 245 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.16 * diffRate : Math.random() < 0.048 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'drkirameki' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 460 && Math.random() < 0.14 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 145 && dist <= 355 && Math.random() < 0.068 * diffRate) {
            cpu.guardHold = false;
            const rDk = Math.random();
            if (rDk < 0.42) cpu.startAttack('heavy', 'heavy');
            else if (rDk < 0.74) cpu.startAttack('heavy', 'lowHeavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 245 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.15 * diffRate : Math.random() < 0.044 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'brokerleak' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 500 && Math.random() < 0.16 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 385 && Math.random() < 0.072 * diffRate) {
            cpu.guardHold = false;
            const rBl = Math.random();
            if (rBl < 0.40) cpu.startAttack('heavy', 'heavy');
            else if (rBl < 0.72) cpu.startAttack('heavy', 'lowHeavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 268 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.17 * diffRate : Math.random() < 0.050 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'eldorado' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 540 && Math.random() < 0.16 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 400 && Math.random() < 0.072 * diffRate) {
            cpu.guardHold = false;
            const rEl = Math.random();
            if (rEl < 0.38) cpu.startAttack('heavy', 'heavy');
            else if (rEl < 0.72) cpu.startAttack('heavy', 'lowHeavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 275 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.17 * diffRate : Math.random() < 0.050 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'roulettequeen' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 490 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 145 && dist <= 365 && Math.random() < 0.072 * diffRate) {
            cpu.guardHold = false;
            const rRq = Math.random();
            if (rRq < 0.42) cpu.startAttack('heavy', 'heavy');
            else if (rRq < 0.74) cpu.startAttack('heavy', 'lowHeavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 260 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.16 * diffRate : Math.random() < 0.048 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'ringmaster' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 520 && Math.random() < 0.16 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 150 && dist <= 390 && Math.random() < 0.072 * diffRate) {
            cpu.guardHold = false;
            const rRm = Math.random();
            if (rRm < 0.36) cpu.startAttack('heavy', 'lowHeavy');
            else if (rRm < 0.72) cpu.startAttack('heavy', 'heavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 275 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.17 * diffRate : Math.random() < 0.050 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'puppetmaestro' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 470 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 145 && dist <= 360 && Math.random() < 0.070 * diffRate) {
            cpu.guardHold = false;
            const rPm = Math.random();
            if (rPm < 0.42) cpu.startAttack('heavy', 'heavy');
            else if (rPm < 0.74) cpu.startAttack('heavy', 'lowHeavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 260 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.16 * diffRate : Math.random() < 0.048 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'circusjoker' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 460 && Math.random() < 0.15 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 145 && dist <= 360 && Math.random() < 0.072 * diffRate) {
            cpu.guardHold = false;
            const rCj = Math.random();
            if (rCj < 0.44) cpu.startAttack('heavy', 'heavy');
            else if (rCj < 0.74) cpu.startAttack('heavy', 'lowHeavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 255 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.16 * diffRate : Math.random() < 0.048 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'sanpachi' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 440 && Math.random() < 0.14 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 145 && dist <= 320 && Math.random() < 0.068 * diffRate) {
            cpu.guardHold = false;
            const rSp = Math.random();
            if (rSp < 0.40) cpu.startAttack('heavy', 'heavy');
            else if (rSp < 0.72) cpu.startAttack('heavy', 'fwdHeavy');
            else cpu.startAttack('heavy', 'lowHeavy');
            return;
        }
        if (dist <= 255 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.15 * diffRate : Math.random() < 0.042 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'yamakage' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 440 && Math.random() < 0.14 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 140 && dist <= 345 && Math.random() < 0.068 * diffRate) {
            cpu.guardHold = false;
            const rYk = Math.random();
            if (rYk < 0.38) cpu.startAttack('heavy', 'heavy');
            else if (rYk < 0.72) cpu.startAttack('heavy', 'lowHeavy');
            else cpu.startAttack('heavy', 'fwdHeavy');
            return;
        }
        if (dist <= 245 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.15 * diffRate : Math.random() < 0.044 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
    }

    if (cpu.id === 'hakuryu' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && dist < 500 && Math.random() < 0.16 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist >= 145 && dist <= 375 && Math.random() < 0.072 * diffRate) {
            cpu.guardHold = false;
            const rHk = Math.random();
            if (rHk < 0.36) cpu.startAttack('heavy', 'heavy');          // 白銀真空波・龍牙掌
            else if (rHk < 0.72) cpu.startAttack('heavy', 'fwdHeavy');  // 白龍・瞬歩剛拳
            else cpu.startAttack('heavy', 'lowHeavy');                  // 路地裏流・白銀足払い
            return;
        }
        if (dist <= 276 && cpu.breakCooldown <= 0 && (p1.isBlocking ? Math.random() < 0.17 * diffRate : Math.random() < 0.050 * diffRate)) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special'); // 初代極意・白龍崩拳
            return;
        }
    }








    if (cpu.id === 'zeta00' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        const ufoX = (cpu.customState && typeof cpu.customState.ufoX === 'number') ? cpu.customState.ufoX : (cpu.x + cpu.facing * 110);
        const underUfo = Math.abs(p1.x - ufoX) <= 95;
        if (cpu.meter >= 100 && !p1.isDown && dist < 390 && Math.random() < 0.11 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (underUfo && !p1.isDown && Math.random() < 0.14 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('heavy', 'lowHeavy');
            return;
        }
        if (!underUfo && dist <= 250 && cpu.breakCooldown <= 0 && Math.random() < 0.065 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
        if (dist >= 170 && dist <= 320 && Math.random() < 0.055 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('heavy', Math.random() < 0.45 ? 'lowHeavy' : 'heavy');
            return;
        }
    }

    if (cpu.id === 'totonoi' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if ((p1.saunaHeatStacks || 0) >= 2 && dist < 235 && Math.random() < 0.14) {
            cpu.guardHold = false;
            cpu.startAttack('special');
            return;
        }
    }

    if (cpu.id === 'aiki' && cpu.isGrounded && (cpu.state === 'idle' || cpu.state === 'walk')) {
        if (cpu.meter >= 100 && !p1.isDown && (cpu.eyeSwellLevel >= 2 || dist > 190) && Math.random() < 0.14 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('super');
            return;
        }
        if (dist < 145 && (p1.buriedTimer || 0) <= 0 && (p1.buryImmuneTimer || 0) <= 0 && (cpu.buryCooldownTimer || 0) <= 0 && Math.random() < 0.08 * diffRate) {
            cpu.inputDown = true;
            cpu.guardHold = false;
            cpu.startAttack('heavy', 'lowHeavy');
            return;
        }
        if ((p1.guardStance ? Math.random() < 0.12 * diffRate : Math.random() < 0.04 * diffRate) && dist < 175) {
            cpu.guardHold = false;
            cpu.startAttack('special', 'special');
            return;
        }
        if (dist >= 165 && dist <= 440 && Math.random() < 0.045 * diffRate) {
            cpu.guardHold = false;
            cpu.startAttack('heavy', 'heavy');
            return;
        }
    }

    // 6. 崩しカウンター / スタン追撃 / 崩し対ガード
    if (p1.isVulnerableToCounter && dist < 165 && Math.random() < diffRate * 0.85) {
        cpu.guardHold = false;
        cpu.startAttack('light', 'light');
        return;
    }
    if (p1.state === 'dizzy' && dist < 165) {
        cpu.guardHold = false;
        if (cpu.meter >= 100) cpu.startAttack('super');
        else cpu.startAttack('heavy', 'heavy');
        return;
    }
    if (p1.isBlocking && dist < 165 && cpu.breakCooldown <= 0 && Math.random() < 0.09 * diffRate) {
        cpu.guardHold = false;
        cpu.startAttack('special');
        return;
    }

    // 7. 相手攻撃へのガード＆ジャストガード反応（上段・中段・下段を意識して立ちG / しゃがみG）
    if (cpu.cpuGuardTimer > 0) {
        cpu.cpuGuardTimer--;
        cpu.vx = 0;
        if (cpu.cpuGuardCrouch) {
            cpu.state = 'crouch';
            cpu.guardHold = false;
        } else {
            cpu.state = 'idle';
            cpu.guardHold = true;
        }
        return;
    }

    if (p1.state === 'attack' && p1.attackType !== 'special' && dist < 200 && cpu.cpuReactedSerial !== p1.attackSerial) {
        cpu.cpuReactedSerial = p1.attackSerial;
        const blockRoll = Math.random();
        if (blockRoll < 0.25 + diffRate * 0.55) {
            const p1Move = p1.getCurrentMove();
            const isLowAtk = (p1Move.hitLevel === 'low');
            const isMidAtk = (p1Move.hitLevel === 'mid');
            const correctRead = Math.random() < (0.45 + diffRate * 0.40);
            cpu.cpuGuardCrouch = correctRead ? isLowAtk : (isMidAtk ? true : Math.random() < 0.5);
            cpu.cpuGuardTimer = 14 + Math.floor(Math.random() * 8);
            // 高難度では自然にタイミングが合えば Just Guard が発動しやすい
            if (Math.random() < 0.14 * diffRate) {
                cpu.framesSinceGuard = JUST_GUARD_REARM;
            }
            cpu.vx = 0;
            if (cpu.cpuGuardCrouch) {
                cpu.state = 'crouch';
                cpu.guardHold = false;
            } else {
                cpu.state = 'idle';
                cpu.guardHold = true;
            }
            return;
        }
    }

    cpu.guardHold = false;

    const cpuArchetype = getCharacterArchetype(cpu.id);
    const isCelestialBoss = (cpu.id === 'venus' || cpu.id === 'abyss' || cpu.id === 'helios');
    const stopDist = isCelestialBoss ? 185
        : (cpu.id === 'maou' ? 165
        : (cpuArchetype === 'boss' ? 162
        : (cpuArchetype === 'weapon' ? 156
        : (cpuArchetype === 'tricky' ? 142 : 118))));
    const cpuWalkSlow = (cpu.debuffTimer > 0 && cpu.activeDebuff === 'blue') ? 0.6 : 1.0;
    const cpuReactionPenalty = (cpu.debuffTimer > 0 && cpu.activeDebuff === 'emerald') ? 0.65 : 1.0;
    const addonCpuWalk = (typeof BABCharRegistry !== 'undefined') ? BABCharRegistry.getWalkSpeed(cpu.id, true) : null;
    const baseCpuWalk = addonCpuWalk !== null
        ? addonCpuWalk
        : (cpu.id === 'baby' ? 7.6 : (cpuArchetype === 'striker' ? 5.9 : 5.4));

    // ドラゴン飛行中の空中ブレス / 急降下爪斬り判断
    if (cpu.id === 'dragon' && !cpu.isGrounded) {
        if (dist > 220) {
            cpu.vx = cpu.facing * baseCpuWalk * cpuWalkSlow;
            cpu.state = 'jump';
        } else if (Math.random() < 0.085 * diffRate * cpuReactionPenalty) {
            const useBreath = Math.random() < 0.58;
            cpu.startAttack(useBreath ? 'heavy' : 'light', useBreath ? 'airHeavy' : 'airLight');
        }
        return;
    }

    if (dist > stopDist) {
        // 中距離からの踏み込み突進（前＋強）やジャンプ中段飛び込みを混ぜる
        if (cpu.isGrounded && dist < 245 && Math.random() < 0.024 * diffRate * cpuReactionPenalty) {
            if (Math.random() < 0.65) {
                cpu.startAttack('heavy', 'fwdHeavy');
            } else if (cpu.id !== 'dragon') {
                cpu.vy = cpu.id === 'baby' ? -18.0 : -17.0;
                cpu.vx = cpu.facing * 5.8;
                cpu.state = 'jump';
            }
            return;
        }
        cpu.vx = cpu.facing * baseCpuWalk * cpuWalkSlow;
        cpu.state = 'walk';
    } else {
        cpu.vx = 0;
        cpu.state = 'idle';
        if (cpu.meter >= 100 && Math.random() < (isCelestialBoss ? 0.08 : 0.07 * diffRate * cpuReactionPenalty)) {
            cpu.startAttack('super');
        } else if (Math.random() < (isCelestialBoss ? 0.12 : 0.095 * diffRate * cpuReactionPenalty)) {
            // 相手のガード姿勢や状況を見て連携・下段・中段を使い分け
            const p1Stance = p1.guardStance;
            const r = Math.random();
            if (p1Stance === 'stand' && r < 0.55) {
                if (Math.random() < 0.62) {
                    cpu.cpuStringPlan = ['lowHeavy'];
                    cpu.startAttack('light', 'lowLight');
                } else {
                    cpu.startAttack('heavy', 'lowHeavy');
                }
            } else if (p1Stance === 'crouch' && r < 0.55) {
                if (Math.random() < 0.6 && cpu.id !== 'dragon') {
                    cpu.vy = -16.8;
                    cpu.vx = cpu.facing * 4.0;
                    cpu.state = 'jump';
                } else {
                    cpu.cpuStringPlan = ['light2', 'comboHeavy'];
                    cpu.startAttack('light', 'light');
                }
            } else if (r < 0.48) {
                // 3連コンボ始動（弱➔弱➔弱 または 弱➔弱➔強）
                const finisher = Math.random() < 0.55 ? 'light3' : 'comboHeavy';
                cpu.cpuStringPlan = ['light2', finisher];
                cpu.startAttack('light', 'light');
            } else if (r < 0.70) {
                cpu.startAttack('light', 'lowLight');
            } else if (r < 0.86) {
                cpu.startAttack('heavy', 'lowHeavy');
            } else {
                cpu.startAttack('heavy', 'heavy');
            }
        }
    }
}

