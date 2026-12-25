// ============================================================================
// ドットクエスト!! ～星屑の勇者と境界の門～ — メインRPGエンジン (engine.js)
// 見下ろし探索・屋内進入・ツボ押し隠し階段・家具調査・宿屋/食事処/店/教会・黒枠コマンドバトル・セーブ＆BP連動
// ============================================================================
(function () {
    'use strict';

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const V_W = 960;
    const V_H = 540;
    const TILE = 40;

    const MAIN_SAVE_KEY = 'back_alley_brawl_save_v2';
    const SECRET_PASS_KEY = 'rojiura_brawl_secret_pass_chars_v2';
    const DQ_SAVE_PREFIX = 'back_alley_dq_slot_';
    const DQ_META_KEY = 'back_alley_bitbraver_quest_meta_v1';
    const DQ_UNLOCK_KEY = 'back_alley_bitbraver_quest_unlocked_v1';

    const CORE = window.DQ_CORE;
    const ALL_MAPS = Object.assign({}, (window.DQ_MAPS_CH1 && window.DQ_MAPS_CH1.MAPS) || {}, (window.DQ_MAPS_CH23 && window.DQ_MAPS_CH23.MAPS) || {}, (window.DQ_MAPS_CH45 && window.DQ_MAPS_CH45.MAPS) || {}, (window.DQ_MAPS_CH67 && window.DQ_MAPS_CH67.MAPS) || {}, (window.DQ_MAPS_DESERT_EX && window.DQ_MAPS_DESERT_EX.MAPS) || {}, (window.DQ_MAPS_FROST_EX && window.DQ_MAPS_FROST_EX.MAPS) || {}, (window.DQ_MAPS_ASTRAL_EX && window.DQ_MAPS_ASTRAL_EX.MAPS) || {}, (window.DQ_MAPS_VULCAN_EX && window.DQ_MAPS_VULCAN_EX.MAPS) || {}, (window.DQ_MAPS_ABYSS_EX && window.DQ_MAPS_ABYSS_EX.MAPS) || {}, (window.DQ_MAPS_KINOKO_EX && window.DQ_MAPS_KINOKO_EX.MAPS) || {});
    const SOLID_TILES = new Set(['#', '~', '^', 'W', 'R', 'X', 'B', 'K', 'T', 'L', 'C', 'H', 'P', 'A', 'I', 'G', 'O', 'M', 'V', 'J', 'Z', 'N', 'o']);

    // =========================================================================
    // 1. RETRO 8-BIT WEBAUDIO (BGM + INN LULLABY + SECRET CHIME + LEVEL UP!)
    // =========================================================================
    const audio = (() => {
        let actx = null;
        let bgmOn = true;
        let bgmTimer = null;
        let curTrack = null;
        let step = 0;

        function ensure() {
            if (!actx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) actx = new AC();
            }
            if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
            return actx;
        }

        // Musical note frequency helper (e.g. 'C4', 'F#5', 'Bb3')
        const SEMI = { C:0, 'C#':1, Db:1, D:2, 'D#':3, Eb:3, E:4, F:5, 'F#':6, Gb:6, G:7, 'G#':8, Ab:8, A:9, 'A#':10, Bb:10, B:11 };
        function n2f(name) {
            if (!name || name === '-' || name === '.') return 0;
            const m = /^([A-G][#b]?)(\d)$/.exec(name);
            if (!m) return 0;
            const midi = (parseInt(m[2], 10) + 1) * 12 + SEMI[m[1]];
            return 440 * Math.pow(2, (midi - 69) / 12);
        }

        function tone(freq, dur, type = 'square', vol = 0.05, slide = null, delay = 0) {
            const c = ensure(); if (!c || !freq) return;
            const now = c.currentTime + delay;
            const osc = c.createOscillator(), g = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), now + dur);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(vol, now + 0.014);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            osc.connect(g); g.connect(c.destination);
            osc.start(now); osc.stop(now + dur + 0.025);
        }

        function drum(kind) {
            const c = ensure(); if (!c) return;
            const now = c.currentTime;
            if (kind === 'K') {
                // Soft retro kick drum
                const osc = c.createOscillator(), g = c.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(135, now);
                osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);
                g.gain.setValueAtTime(0.065, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.connect(g); g.connect(c.destination);
                osc.start(now); osc.stop(now + 0.10);
            } else if (kind === 'S') {
                // Crisp marching snare
                const len = Math.floor(c.sampleRate * 0.065);
                const buf = c.createBuffer(1, len, c.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
                const src = c.createBufferSource(), g = c.createGain();
                src.buffer = buf;
                g.gain.setValueAtTime(0.028, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
                src.connect(g); g.connect(c.destination);
                src.start(now);
            }
        }

        const parseSeq = (str) => str.trim().split(/\s+/).map(n2f);

        // ★6曲すべて64〜96ステップの本格多重和音レトロRPGサウンドトラック!!
        const TRACKS = {
            // 1. 村・城下町：心温まる木漏れ日の牧歌的メロディ（ハ長調・64ステップ）
            town: {
                tempo: 205, leadWave: 'triangle', leadVol: 0.044, arpWave: 'sine', arpVol: 0.020, bassVol: 0.032,
                mel: parseSeq(
                    'E5 - G5 - A5 - G5 E5 D5 - E5 - C5 - - - ' +
                    'D5 - E5 - F5 - A5 G5 E5 - D5 - E5 - - - ' +
                    'E5 - G5 - A5 - C6 B5 A5 - G5 - E5 - - - ' +
                    'F5 - E5 - D5 - G5 E5 D5 - B4 - C5 - - -'
                ),
                arp: parseSeq(
                    'C4 E4 G4 E4 A3 C4 E4 C4 F3 A3 C4 A3 C4 E4 G4 E4 ' +
                    'G3 B3 D4 B3 F3 A3 C4 A3 C4 E4 G4 E4 G3 B3 D4 B3 ' +
                    'C4 E4 G4 E4 A3 C4 E4 C4 E3 G3 B3 G3 A3 C4 E4 C4 ' +
                    'F3 A3 C4 A3 G3 B3 D4 B3 G3 B3 D4 G4 C4 E4 G4 E4'
                ),
                bas: parseSeq(
                    'C3 - - - A2 - - - F2 - - - C3 - - - ' +
                    'G2 - - - F2 - - - C3 - - - G2 - - - ' +
                    'C3 - - - A2 - - - E2 - - - A2 - - - ' +
                    'F2 - - - G2 - - - G2 - - - C3 - - -'
                ),
                drm: null
            },

            // 2. アルカディア城：荘厳な王宮バロックマーチ（ト長調・64ステップ）
            castle: {
                tempo: 195, leadWave: 'square', leadVol: 0.020, arpWave: 'triangle', arpVol: 0.026, bassVol: 0.036,
                mel: parseSeq(
                    'G4 - B4 - D5 - - B4 C5 - A4 - B4 - G4 - ' +
                    'A4 - B4 C5 D5 - E5 - D5 - C5 B4 A4 - - - ' +
                    'B4 - D5 - G5 - F#5 E5 D5 - B4 - C5 - A4 - ' +
                    'B4 - G4 - A4 - F#4 - G4 - - - - - - -'
                ),
                arp: parseSeq(
                    'G3 B3 D4 B3 G3 B3 D4 B3 A3 C4 E4 C4 G3 B3 D4 B3 ' +
                    'D3 F#3 A3 F#3 G3 B3 D4 B3 D3 F#3 A3 F#3 D3 F#3 A3 D4 ' +
                    'G3 B3 D4 B3 E3 G3 B3 G3 B3 D4 G4 D4 C3 E3 A3 E3 ' +
                    'G3 B3 D4 B3 D3 F#3 A3 F#3 G3 B3 D4 G4 G3 B3 D4 -'
                ),
                bas: parseSeq(
                    'G2 - G2 - G2 - G2 - A2 - D2 - G2 - - - ' +
                    'D2 - D2 - G2 - C3 - D2 - D2 - D2 - - - ' +
                    'G2 - G2 - E2 - E2 - B2 - G2 - C3 - A2 - ' +
                    'D2 - G2 - D2 - D2 - G2 - D2 - G2 - - -'
                ),
                drm: 'K . . . S . . . K . . . S . . . '.repeat(4).trim().split(/\s+/)
            },

            // 3. 始まりの草原フィールド：胸が高鳴る王道大冒険マーチ!!（ハ長調〜ヘ長調・96ステップ）
            field: {
                tempo: 158, leadWave: 'square', leadVol: 0.024, arpWave: 'triangle', arpVol: 0.030, bassVol: 0.038,
                mel: parseSeq(
                    // Aメロ：広大な草原へ踏み出す勇壮なテーマ
                    'G4 - C5 - E5 - - D5 C5 D5 E5 G5 E5 - - - ' +
                    'A5 - G5 E5 F5 - E5 D5 E5 - C5 - D5 - - - ' +
                    'G4 - C5 - E5 - - F5 G5 - A5 G5 E5 - C5 - ' +
                    'D5 - E5 F5 G5 - B4 - C5 - - - - - - - ' +
                    // Bメロ：空へ駆け上がる高揚サビ！
                    'A5 - - G5 F5 - A5 - G5 - - E5 C5 - E5 - ' +
                    'F5 - G5 A5 G5 - E5 C5 D5 - E5 D5 G4 - B4 D5'
                ),
                arp: parseSeq(
                    'E4 - G4 - C5 - - B4 A4 B4 C5 E5 C5 - - - ' +
                    'F5 - E5 C5 D5 - C5 B4 C5 - G4 - B4 - - - ' +
                    'E4 - G4 - C5 - - D5 E5 - F5 E5 C5 - G4 - ' +
                    'B4 - C5 D5 E5 - G4 - G4 - - - E4 - - - ' +
                    'F5 - - E5 D5 - F5 - E5 - - C5 G4 - C5 - ' +
                    'D5 - E5 F5 E5 - C5 G4 B4 - C5 B4 D4 - G4 B4'
                ),
                bas: parseSeq(
                    'C3 - G2 - C3 - G2 - C3 - G2 - C3 - E2 - ' +
                    'F2 - C3 - F2 - G2 - C3 - G2 - G2 - D2 - ' +
                    'C3 - G2 - C3 - D3 - E3 - C3 - A2 - E2 - ' +
                    'F2 - D2 - G2 - G2 - C3 - G2 - C3 - G2 - ' +
                    'F2 - C3 - F2 - C3 - C3 - G2 - C3 - G2 - ' +
                    'F2 - D2 - C3 - A2 - G2 - D2 - G2 - B2 -'
                ),
                drm: 'K . S . K K S . K . S . K . S S '.repeat(6).trim().split(/\s+/)
            },

            // 4. 試練の洞窟・地下室：神秘と緊張のマイナーダンジョン曲（ニ短調・64ステップ）
            dungeon: {
                tempo: 195, leadWave: 'triangle', leadVol: 0.036, arpWave: 'sine', arpVol: 0.022, bassVol: 0.036,
                mel: parseSeq(
                    'D4 - F4 - A4 - Bb4 A4 G4 - F4 - E4 - - - ' +
                    'F4 - A4 - C5 - Bb4 A4 G4 - E4 - A4 - - - ' +
                    'D5 - C5 - Bb4 - A4 G4 A4 - F4 - G4 - E4 - ' +
                    'F4 - E4 - D4 - C#4 - D4 - - - - - - -'
                ),
                arp: parseSeq(
                    'D3 A3 F4 A3 D3 A3 F4 A3 G3 Bb3 D4 Bb3 A3 C#4 E4 C#4 ' +
                    'F3 A3 C4 A3 G3 Bb3 D4 Bb3 E3 G3 Bb3 G3 A3 C#4 E4 A3 ' +
                    'D3 A3 F4 A3 Bb2 F3 D4 F3 F3 A3 C4 A3 G3 Bb3 E4 Bb3 ' +
                    'A2 E3 A3 E3 A2 E3 G3 C#4 D3 A3 F4 A3 D3 A3 D4 -'
                ),
                bas: parseSeq(
                    'D2 - - - D2 - - - G2 - - - A2 - - - ' +
                    'F2 - - - G2 - - - E2 - - - A2 - - - ' +
                    'D2 - - - Bb1 - - - F2 - - - G2 - - - ' +
                    'A2 - - - A2 - - - D2 - - - D2 - - -'
                ),
                drm: null
            },

            // 5. 通常戦闘：疾走感のある王道RPGバトル曲（ホ短調・64ステップ）
            battle: {
                tempo: 118, leadWave: 'square', leadVol: 0.022, arpWave: 'sawtooth', arpVol: 0.012, bassVol: 0.038,
                mel: parseSeq(
                    'E5 E5 G5 F#5 E5 - B4 - E5 F#5 G5 A5 B5 - - - ' +
                    'A5 G5 F#5 E5 D5 - F#5 - G5 F#5 E5 D5 B4 - - - ' +
                    'C5 - E5 - G5 - F#5 E5 D5 - F#5 - A5 - G5 F#5 ' +
                    'G5 A5 B5 G5 F#5 - D#5 - E5 - - - - - - -'
                ),
                arp: parseSeq(
                    'E4 G4 B4 G4 E4 G4 B4 G4 E4 G4 B4 G4 B4 G4 E4 G4 ' +
                    'D4 F#4 A4 F#4 D4 F#4 A4 F#4 G4 B4 D5 B4 B3 D#4 F#4 D#4 ' +
                    'C4 E4 G4 E4 C4 E4 G4 E4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 ' +
                    'E4 G4 B4 G4 B3 D#4 F#4 B4 E4 G4 B4 E5 E4 B4 G4 E4'
                ),
                bas: parseSeq(
                    'E2 E3 E2 E3 E2 E3 E2 E3 E2 E3 E2 E3 E2 D2 C2 B1 ' +
                    'D2 D3 D2 D3 D2 D3 D2 D3 G2 G3 G2 G3 B1 B2 B1 B2 ' +
                    'C2 C3 C2 C3 C2 C3 C2 C3 D2 D3 D2 D3 D2 D3 D2 D3 ' +
                    'E2 E3 E2 E3 B1 B2 B1 B2 E2 E3 E2 E3 E2 - - -'
                ),
                drm: 'K . S . K . S . K K S . K . S S '.repeat(4).trim().split(/\s+/)
            },


            // 7. 港町ポルト：潮風と陽気な港町ワルツ（ト長調・64ステップ）
            port: {
                tempo: 185, leadWave: 'triangle', leadVol: 0.044, arpWave: 'sine', arpVol: 0.022, bassVol: 0.034,
                mel: parseSeq(
                    'D5 - B4 - G4 - A4 B4 C5 - E5 - D5 - - - ' +
                    'E5 - G5 - F#5 - E5 D5 C5 - B4 - A4 - - - ' +
                    'D5 - B4 - G4 - B4 D5 G5 - F#5 - E5 - - - ' +
                    'C5 - E5 - D5 - B4 A4 G4 - - - - - - -'
                ),
                arp: parseSeq(
                    'G3 B3 D4 B3 G3 B3 D4 B3 C4 E4 G4 E4 G3 B3 D4 B3 ' +
                    'C4 E4 G4 E4 D4 F#4 A4 F#4 A3 C4 E4 C4 D3 F#3 A3 F#3 ' +
                    'G3 B3 D4 B3 G3 B3 D4 B3 E3 G3 B3 G3 C4 E4 G4 E4 ' +
                    'C4 E4 G4 E4 D4 F#4 A4 F#4 G3 B3 D4 G4 G3 B3 D4 -'
                ),
                bas: parseSeq(
                    'G2 - - - G2 - - - C3 - - - G2 - - - ' +
                    'C3 - - - D2 - - - A2 - - - D2 - - - ' +
                    'G2 - - - G2 - - - E2 - - - C3 - - - ' +
                    'C3 - - - D2 - - - G2 - - - G2 - - -'
                ),
                drm: null
            },

            // 8. 熱砂の砂漠＆バザール・サハラ：アラビアン旋法（ハーモニックマイナー増2度！）
            desert: {
                tempo: 162, leadWave: 'square', leadVol: 0.022, arpWave: 'triangle', arpVol: 0.026, bassVol: 0.036,
                mel: parseSeq(
                    'E5 - F5 - G#5 - F5 E5 D5 - E5 - F5 - - - ' +
                    'G#5 - A5 - B5 - A5 G#5 F5 - E5 - D5 - - - ' +
                    'E5 - F5 G#5 A5 - G#5 F5 E5 - D5 - C5 - B4 - ' +
                    'C5 - D5 - F5 - E5 D5 E5 - - - - - - -'
                ),
                arp: parseSeq(
                    'E4 G#4 B4 G#4 E4 G#4 B4 G#4 F4 A4 C5 A4 F4 A4 C5 A4 ' +
                    'E4 G#4 B4 G#4 E4 G#4 B4 G#4 D4 F4 A4 F4 E4 G#4 B4 G#4 ' +
                    'A3 C4 E4 C4 F4 A4 C5 A4 E4 G#4 B4 G#4 A3 C4 E4 C4 ' +
                    'D4 F4 A4 F4 E4 G#4 B4 G#4 E4 G#4 B4 E5 E4 B4 G#4 -'
                ),
                bas: parseSeq(
                    'E2 - E2 - E2 - E2 - F2 - F2 - F2 - F2 - ' +
                    'E2 - E2 - E2 - E2 - D2 - D2 - E2 - E2 - ' +
                    'A2 - A2 - F2 - F2 - E2 - E2 - A2 - A2 - ' +
                    'D2 - D2 - E2 - E2 - E2 - B1 - E2 - - -'
                ),
                drm: 'K . . S K . S . K . . S K S . S '.repeat(4).trim().split(/\s+/)
            },

            // 9. 水没の古神殿＆盗賊王のピラミッド：神秘的な古代遺跡メロディ
            temple: {
                tempo: 192, leadWave: 'triangle', leadVol: 0.038, arpWave: 'sine', arpVol: 0.024, bassVol: 0.036,
                mel: parseSeq(
                    'A4 - C5 - E5 - D5 C5 B4 - G#4 - A4 - - - ' +
                    'C5 - E5 - G5 - F5 E5 D5 - B4 - E5 - - - ' +
                    'F5 - E5 - D5 - C5 B4 C5 - A4 - B4 - G#4 - ' +
                    'A4 - B4 - C5 - G#4 - A4 - - - - - - -'
                ),
                arp: parseSeq(
                    'A3 E4 C5 E4 A3 E4 C5 E4 E3 B3 G#4 B3 A3 E4 C5 E4 ' +
                    'C4 G4 E5 G4 G3 D4 B4 D4 D3 A3 F4 A3 E3 B3 G#4 B3 ' +
                    'F3 C4 A4 C4 D3 A3 F4 A3 A3 E4 C5 E4 E3 B3 G#4 B3 ' +
                    'A3 E4 C5 E4 E3 B3 G#4 B3 A3 E4 C5 E4 A3 E4 A4 -'
                ),
                bas: parseSeq(
                    'A2 - - - A2 - - - E2 - - - A2 - - - ' +
                    'C3 - - - G2 - - - D2 - - - E2 - - - ' +
                    'F2 - - - D2 - - - A2 - - - E2 - - - ' +
                    'A2 - - - E2 - - - A2 - - - A2 - - -'
                ),
                drm: null
            },


            // 10. 雪山の隠れ里フロスト：澄み渡る雪結晶のワルツ（イ長調・64ステップ）
            snow: {
                tempo: 196, leadWave: 'sine', leadVol: 0.052, arpWave: 'triangle', arpVol: 0.022, bassVol: 0.030,
                mel: parseSeq(
                    'E5 - C#5 - A4 - B4 C#5 D5 - F#5 - E5 - - - ' +
                    'A5 - G#5 - F#5 - E5 D5 C#5 - B4 - E5 - - - ' +
                    'E5 - C#5 - A4 - C#5 E5 F#5 - A5 - G#5 - - - ' +
                    'E5 - D5 - C#5 - B4 - A4 - - - - - - -'
                ),
                arp: parseSeq(
                    'A4 C#5 E5 C#5 A4 C#5 E5 C#5 D4 F#4 A4 F#4 A4 C#5 E5 C#5 ' +
                    'D4 F#4 A4 F#4 E4 G#4 B4 G#4 A3 C#4 E4 C#4 E4 G#4 B4 G#4 ' +
                    'A4 C#5 E5 C#5 F#4 A4 C#5 A4 D4 F#4 A4 F#4 E4 G#4 B4 G#4 ' +
                    'D4 F#4 A4 F#4 E4 G#4 B4 E5 A4 C#5 E5 A5 A4 C#5 E5 -'
                ),
                bas: parseSeq(
                    'A2 - - - A2 - - - D2 - - - A2 - - - ' +
                    'D2 - - - E2 - - - A2 - - - E2 - - - ' +
                    'A2 - - - F#2 - - - D2 - - - E2 - - - ' +
                    'D2 - - - E2 - - - A2 - - - A2 - - -'
                ),
                drm: null
            },

            // 11. 古代遺跡の谷＆星屑の塔：神秘の星屑アルペジオ（ロ短調・64ステップ）
            ruins: {
                tempo: 186, leadWave: 'triangle', leadVol: 0.040, arpWave: 'sine', arpVol: 0.028, bassVol: 0.034,
                mel: parseSeq(
                    'B4 - D5 - F#5 - E5 D5 C#5 - A4 - B4 - - - ' +
                    'D5 - F#5 - A5 - G5 F#5 E5 - C#5 - F#5 - - - ' +
                    'G5 - F#5 - E5 - D5 C#5 D5 - B4 - C#5 - A#4 - ' +
                    'B4 - D5 - C#5 - A#4 - B4 - - - - - - -'
                ),
                arp: parseSeq(
                    'B3 F#4 D5 F#4 B3 F#4 D5 F#4 A3 E4 C#5 E4 B3 F#4 D5 F#4 ' +
                    'D4 A4 F#5 A4 G3 D4 B4 D4 E3 B3 G4 B3 F#3 C#4 A#4 C#4 ' +
                    'G3 D4 B4 D4 E3 B3 G4 B3 B3 F#4 D5 F#4 F#3 C#4 A#4 C#4 ' +
                    'G3 D4 B4 D4 F#3 C#4 A#4 C#4 B3 F#4 D5 F#5 B3 F#4 B4 -'
                ),
                bas: parseSeq(
                    'B2 - - - B2 - - - A2 - - - B2 - - - ' +
                    'D3 - - - G2 - - - E2 - - - F#2 - - - ' +
                    'G2 - - - E2 - - - B2 - - - F#2 - - - ' +
                    'G2 - - - F#2 - - - B2 - - - B2 - - -'
                ),
                drm: null
            },

            // 6. ボス戦：緊迫感と威厳あふれる重厚ボスバトル曲（ハ短調・64ステップ）
            // 12. 火山大陸・鍛冶里バルカン＆灼熱の熔岩洞（ニ短調・灼熱マーチ）
            volcano: {
                tempo: 150, leadWave: 'sawtooth', leadVol: 0.020, arpWave: 'square', arpVol: 0.012, bassVol: 0.040,
                mel: parseSeq(
                    'D5 - F5 - E5 - D5 C5 D5 - A4 - Bb4 - A4 - ' +
                    'G4 - Bb4 - A4 - G4 F4 E4 - G4 - A4 - - - ' +
                    'D5 E5 F5 G5 A5 - G5 F5 E5 - D5 C5 D5 - A4 - ' +
                    'Bb4 - A4 - G4 - E4 - D4 - - - - - - -'
                ),
                arp: parseSeq(
                    'D4 F4 A4 F4 D4 F4 A4 F4 Bb3 D4 F4 D4 A3 C#4 E4 C#4 ' +
                    'G3 Bb3 D4 Bb3 G3 Bb3 D4 Bb3 A3 C#4 E4 C#4 A3 C#4 E4 G4 ' +
                    'D4 F4 A4 F4 C4 E4 G4 E4 Bb3 D4 F4 D4 A3 C#4 E4 C#4 ' +
                    'G3 Bb3 D4 Bb3 A3 C#4 E4 C#4 D4 F4 A4 F4 D4 - - -'
                ),
                bas: parseSeq(
                    'D2 - D3 D2 D2 - D3 D2 Bb1 - Bb2 Bb1 A1 - A2 A1 ' +
                    'G1 - G2 G1 G1 - G2 G1 A1 - A2 A1 A1 - A2 A1 ' +
                    'D2 - D3 D2 C2 - C3 C2 Bb1 - Bb2 Bb1 A1 - A2 A1 ' +
                    'G1 - G2 G1 A1 - A2 A1 D2 - D3 D2 D2 - - -'
                ),
                drm: 'K . S . K K S . K . S . K K S S '.repeat(4).trim().split(/\s+/)
            },

            // 13. 漆黒の魔王城（ホ短調・荘厳＆威圧のラスダン曲）
            demon_castle: {
                tempo: 165, leadWave: 'sawtooth', leadVol: 0.020, arpWave: 'square', arpVol: 0.012, bassVol: 0.042,
                mel: parseSeq(
                    'E5 - G5 - F#5 - E5 D#5 E5 - B4 - C5 - B4 - ' +
                    'A4 - C5 - B4 - A4 G4 F#4 - B4 - D#5 - - - ' +
                    'E5 F#5 G5 A5 B5 - C6 B5 A5 G5 F#5 E5 D#5 - B4 - ' +
                    'C5 - B4 - A4 - F#4 - E4 - - - - - - -'
                ),
                arp: parseSeq(
                    'E4 G4 B4 G4 D#4 F#4 B4 F#4 E4 G4 B4 G4 C4 E4 G4 E4 ' +
                    'A3 C4 E4 C4 B3 D#4 F#4 D#4 A3 C4 E4 C4 B3 D#4 F#4 B4 ' +
                    'E4 G4 B4 G4 D4 F#4 A4 F#4 C4 E4 G4 E4 B3 D#4 F#4 D#4 ' +
                    'C4 E4 G4 E4 B3 D#4 F#4 D#4 E4 G4 B4 G4 E4 - - -'
                ),
                bas: parseSeq(
                    'E2 - E3 E2 D#2 - D#3 D#2 E2 - E3 E2 C2 - C3 C2 ' +
                    'A1 - A2 A1 B1 - B2 B1 A1 - A2 A1 B1 - B2 B1 ' +
                    'E2 - E3 E2 D2 - D3 D2 C2 - C3 C2 B1 - B2 B1 ' +
                    'C2 - C3 C2 B1 - B2 B1 E2 - E3 E2 E2 - - -'
                ),
                drm: 'K . . . S . . . K K . . S . S . '.repeat(4).trim().split(/\s+/)
            },

            // 14. 滅砂の禁忌迷宮（専用新曲：フリジアン・ドミナントの神秘と危機感あふれる古代冥宮曲！）
            desert_labyrinth: {
                tempo: 148, leadWave: 'square', leadVol: 0.021, arpWave: 'triangle', arpVol: 0.024, bassVol: 0.040,
                mel: parseSeq(
                    'D5 - Eb5 - F#5 - G5 F#5 Eb5 - D5 - C5 - D5 - ' +
                    'G5 - A5 - Bb5 - A5 G5 F#5 - Eb5 - D5 - - - ' +
                    'A5 - Bb5 - A5 G5 F#5 Eb5 D5 - F#5 - G5 - A5 - ' +
                    'Bb5 - A5 - G5 F#5 Eb5 - D5 - - - - - - -'
                ),
                arp: parseSeq(
                    'D4 F#4 A4 F#4 Eb4 G4 Bb4 G4 D4 F#4 A4 F#4 C4 Eb4 G4 Eb4 ' +
                    'G3 Bb3 D4 Bb3 A3 C4 Eb4 C4 D4 F#4 A4 F#4 D4 F#4 A4 D5 ' +
                    'D4 F#4 A4 F#4 Eb4 G4 Bb4 G4 D4 F#4 A4 F#4 G3 Bb3 D4 Bb3 ' +
                    'Eb4 G4 Bb4 G4 D4 F#4 A4 F#4 D4 F#4 A4 D5 D4 A4 F#4 -'
                ),
                bas: parseSeq(
                    'D2 - D3 D2 Eb2 - Eb3 Eb2 D2 - D3 D2 C2 - C3 C2 ' +
                    'G1 - G2 G1 A1 - A2 A1 D2 - D3 D2 D2 - A1 - ' +
                    'D2 - D3 D2 Eb2 - Eb3 Eb2 D2 - D3 D2 G1 - G2 G1 ' +
                    'Eb2 - Eb3 Eb2 D2 - A1 - D2 - D3 D2 D2 - - -'
                ),
                drm: 'K . . S K . S . K . K S K . S S '.repeat(4).trim().split(/\s+/)
            },

            // 15. ラスボス＆超裏ボス『アヌビス・ラー』戦：超高速・緊迫感MAXの最終決戦曲!!
            last_boss: {
                tempo: 102, leadWave: 'sawtooth', leadVol: 0.024, arpWave: 'square', arpVol: 0.014, bassVol: 0.044,
                mel: parseSeq(
                    'E5 E5 G5 - F#5 E5 D#5 E5 B5 - A5 G5 F#5 - - - ' +
                    'C6 - B5 A5 G5 F#5 E5 D#5 E5 G5 B5 E6 D#6 - - - ' +
                    'E6 D6 C6 B5 A5 G5 F#5 E5 G5 A5 B5 C6 B5 - A5 G5 ' +
                    'F#5 G5 A5 B5 D#5 F#5 A5 B5 E5 - - - - - - -'
                ),
                arp: parseSeq(
                    'E4 B4 G4 B4 E4 B4 G4 B4 D#4 B4 F#4 B4 D#4 B4 F#4 B4 ' +
                    'C4 G4 E4 G4 A3 E4 C4 E4 B3 F#4 D#4 F#4 B3 F#4 A4 B4 ' +
                    'E4 B4 G4 B4 C4 G4 E4 G4 A3 E4 C4 E4 G3 D4 B3 D4 ' +
                    'F#3 C4 A3 C4 B3 F#4 D#4 F#4 E4 B4 G4 B4 E4 - - -'
                ),
                bas: parseSeq(
                    'E2 E2 E3 E2 E2 E2 E3 E2 D#2 D#2 D#3 D#2 B1 B1 B2 B1 ' +
                    'C2 C2 C3 C2 A1 A1 A2 A1 B1 B1 B2 B1 B1 B1 B2 B1 ' +
                    'E2 E2 E3 E2 C2 C2 C3 C2 A1 A1 A2 A1 G1 G1 G2 G1 ' +
                    'F#1 F#1 F#2 F#1 B1 B1 B2 B1 E2 E2 E3 E2 E2 - - -'
                ),
                drm: 'K . S . K K S . K . S K K S S S '.repeat(4).trim().split(/\s+/)
            },

            // 16. グランドフィナーレ・エンディング：星明かりの感動バラード（ハ長調・ゆったりテンポ）
            ending: {
                tempo: 220, leadWave: 'triangle', leadVol: 0.042, arpWave: 'sine', arpVol: 0.020, bassVol: 0.032,
                mel: parseSeq(
                    'C5 - E5 - G5 - C6 - B5 - G5 - E5 - - - ' +
                    'F5 - A5 - G5 - E5 - D5 - E5 - G5 - - - ' +
                    'C5 - E5 - G5 - C6 - D6 - C6 - B5 - G5 - ' +
                    'A5 - G5 - F5 - E5 - D5 - C5 - C5 - - -'
                ),
                arp: parseSeq(
                    'C4 E4 G4 C5 C4 E4 G4 C5 G3 B3 D4 G4 E3 G3 B3 E4 ' +
                    'F3 A3 C4 F4 C4 E4 G4 C5 G3 B3 D4 G4 G3 B3 D4 G4 ' +
                    'C4 E4 G4 C5 C4 E4 G4 C5 G3 B3 D4 G4 E3 G3 B3 E4 ' +
                    'F3 A3 C4 F4 C4 E4 G4 C5 G3 B3 D4 G4 C4 E4 G4 C5'
                ),
                bas: parseSeq(
                    'C2 - - - C2 - - - G1 - - - E1 - - - ' +
                    'F1 - - - C2 - - - G1 - - - G1 - - - ' +
                    'C2 - - - C2 - - - G1 - - - E1 - - - ' +
                    'F1 - - - C2 - - - G1 - - - C2 - - -'
                ),
                drm: null
            },
            // 17. 零度の蒼鏡宮：氷晶の哀歌（イ短調・切なく透き通るオルゴール哀歌）
            frost_palace: {
                tempo: 215, leadWave: 'sine', leadVol: 0.052, arpWave: 'triangle', arpVol: 0.020, bassVol: 0.032,
                mel: parseSeq(
                    'A5 - - E5 G5 - F5 - E5 - - D5 C5 - - - ' +
                    'D5 - - A4 C5 - B4 - A4 - - G#4 A4 - B4 - ' +
                    'C6 - - B5 A5 - G5 - F5 - - E5 D5 - - - ' +
                    'E5 - - F5 E5 - D5 - B4 - - C5 A4 - - -'
                ),
                arp: parseSeq(
                    'A3 E4 C5 E4 A3 E4 C5 E4 F3 C4 A4 C4 F3 C4 A4 C4 ' +
                    'D3 A3 F4 A3 D3 A3 F4 A3 E3 B3 G#4 B3 E3 B3 G#4 B3 ' +
                    'A3 E4 C5 E4 G3 D4 B4 D4 F3 C4 A4 C4 D3 A3 F4 A3 ' +
                    'E3 B3 G#4 B3 D3 A3 F4 A3 E3 B3 G#4 B3 A3 E4 C5 -'
                ),
                bas: parseSeq(
                    'A2 - - - A2 - - - F2 - - - F2 - - - ' +
                    'D2 - - - D2 - - - E2 - - - E2 - - - ' +
                    'A2 - - - G2 - - - F2 - - - D2 - - - ' +
                    'E2 - - - D2 - - - E2 - - - A2 - - -'
                ),
                drm: null
            },

            // 18. 蒼鏡の戦神 セラフィナ戦：哀愁と神威が交錯する泣ける決戦曲（ニ短調・ラメント進行）
            seraphina_boss: {
                tempo: 122, leadWave: 'square', leadVol: 0.023, arpWave: 'triangle', arpVol: 0.017, bassVol: 0.042,
                mel: parseSeq(
                    'D5 - - F5 E5 - D5 - C5 - - E5 D5 - A4 - ' +
                    'Bb4 - - D5 C5 - Bb4 - A4 - G4 - A4 - - - ' +
                    'G5 - - F5 E5 - D5 - F5 - - E5 D5 - C5 - ' +
                    'Bb4 - C5 - D5 - E5 - F5 - E5 - D5 - - -'
                ),
                arp: parseSeq(
                    'D4 F4 A4 F4 D4 F4 A4 F4 C4 E4 G4 E4 C4 E4 G4 E4 ' +
                    'Bb3 D4 F4 D4 Bb3 D4 F4 D4 A3 C#4 E4 C#4 A3 C#4 E4 C#4 ' +
                    'G3 Bb3 D4 Bb3 F3 A3 C4 A3 D4 F4 A4 F4 C4 E4 G4 E4 ' +
                    'Bb3 D4 F4 D4 C4 E4 G4 E4 A3 C#4 E4 C#4 D4 F4 A4 -'
                ),
                bas: parseSeq(
                    'D2 D3 D2 D3 D2 D3 D2 D3 C2 C3 C2 C3 C2 C3 C2 C3 ' +
                    'Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 A1 A2 A1 A2 A1 A2 A1 A2 ' +
                    'G1 G2 G1 G2 F1 F2 F1 F2 D2 D3 D2 D3 C2 C3 C2 C3 ' +
                    'Bb1 Bb2 Bb1 Bb2 C2 C3 C2 C3 A1 A2 A1 A2 D2 - - -'
                ),
                drm: 'K . . . S . . . K . K . S . S . '.repeat(4).trim().split(/\s+/)
            },
            // 19. 虚空の星暦神殿：悠久の天球儀（ホ短調・神秘的な星海オルゴール曲）
            astral_ark: {
                tempo: 184, leadWave: 'triangle', leadVol: 0.042, arpWave: 'sine', arpVol: 0.024, bassVol: 0.034,
                mel: parseSeq(
                    'E5 - - B4 G5 - F#5 - E5 - - D5 B4 - - - ' +
                    'C5 - - G4 B4 - A4 - G4 - - F#4 E4 - - - ' +
                    'B5 - - A5 G5 - F#5 - E5 - - G5 A5 - B5 - ' +
                    'C6 - - B5 A5 - G5 - F#5 - - D#5 E5 - - -'
                ),
                arp: parseSeq(
                    'E4 B4 G5 B4 E4 B4 G5 B4 D4 A4 F#5 A4 D4 A4 F#5 A4 ' +
                    'C4 G4 E5 G4 B3 F#4 D#5 F#4 E4 B4 G5 B4 E4 B4 G5 B4 ' +
                    'G4 D5 B5 D5 F#4 C#5 A5 C#5 E4 B4 G5 B4 A4 E5 C6 E5 ' +
                    'C4 G4 E5 G4 A3 E4 C5 E4 B3 F#4 D#5 F#4 E4 B4 G5 -'
                ),
                bas: parseSeq(
                    'E2 - - - E2 - - - D2 - - - D2 - - - ' +
                    'C2 - - - B1 - - - E2 - - - E2 - - - ' +
                    'G2 - - - F#2 - - - E2 - - - A2 - - - ' +
                    'C2 - - - A1 - - - B1 - - - E2 - - -'
                ),
                drm: null
            },

            // 20. 虚空星神 クロノ＝エターナル戦：荘厳な天球パイプオルガン＆高速創世決戦曲（ハ短調）
            chrono_boss: {
                tempo: 112, leadWave: 'sawtooth', leadVol: 0.024, arpWave: 'square', arpVol: 0.015, bassVol: 0.044,
                mel: parseSeq(
                    'C5 C5 G5 - F5 Eb5 D5 C5 G5 - Ab5 G5 F5 - - - ' +
                    'Ab5 - G5 F5 Eb5 D5 C5 B4 C5 Eb5 G5 C6 B5 - - - ' +
                    'C6 Bb5 Ab5 G5 F5 Eb5 D5 C5 Eb5 F5 G5 Ab5 G5 - F5 Eb5 ' +
                    'D5 Eb5 F5 G5 B4 D5 F5 G5 C5 - - - - - - -'
                ),
                arp: parseSeq(
                    'C4 G4 Eb4 G4 C4 G4 Eb4 G4 B3 G4 D4 G4 B3 G4 D4 G4 ' +
                    'Ab3 Eb4 C4 Eb4 F3 C4 Ab3 C4 G3 D4 B3 D4 G3 D4 F4 G4 ' +
                    'C4 G4 Eb4 G4 Ab3 Eb4 C4 Eb4 F3 C4 Ab3 C4 Eb4 Bb4 G4 Bb4 ' +
                    'D4 Ab4 F4 Ab4 G3 D4 B3 D4 C4 G4 Eb4 G4 C4 - - -'
                ),
                bas: parseSeq(
                    'C2 C2 C3 C2 C2 C2 C3 C2 B1 B1 B2 B1 G1 G1 G2 G1 ' +
                    'Ab1 Ab1 Ab2 Ab1 F1 F1 F2 F1 G1 G1 G2 G1 G1 G1 G2 G1 ' +
                    'C2 C2 C3 C2 Ab1 Ab1 Ab2 Ab1 F1 F1 F2 F1 Eb1 Eb1 Eb2 Eb1 ' +
                    'D1 D1 D2 D1 G1 G1 G2 G1 C2 C2 C3 C2 C2 - - -'
                ),
                drm: 'K . S . K K S . K . S K K S S S '.repeat(4).trim().split(/\s+/)
            },
            // 21. 紅蓮の鍛冶神殿：鉄槌と原初の神炉（ニ短調・金床を打つ重厚リズム＆勇壮メロディ）
            crimson_forge: {
                tempo: 154, leadWave: 'square', leadVol: 0.022, arpWave: 'triangle', arpVol: 0.024, bassVol: 0.044,
                mel: parseSeq(
                    'D5 - F5 - G5 - A5 - G5 - F5 - E5 - D5 - ' +
                    'F5 - G5 - A5 - Bb5 - A5 - G5 - E5 - - - ' +
                    'D5 - A4 - D5 - F5 - G5 - A5 - Bb5 - A5 - ' +
                    'G5 - F5 - E5 - C#5 - D5 - - - - - - -'
                ),
                arp: parseSeq(
                    'D4 A4 F4 A4 D4 A4 F4 A4 G3 D4 Bb3 D4 A3 E4 C#4 E4 ' +
                    'F3 C4 A3 C4 G3 D4 Bb3 D4 A3 E4 C#4 E4 A3 E4 G4 E4 ' +
                    'D4 A4 F4 A4 D4 A4 F4 A4 G3 D4 Bb3 D4 F3 C4 A3 C4 ' +
                    'G3 D4 Bb3 D4 A3 E4 C#4 E4 D4 A4 F4 A4 D4 - - -'
                ),
                bas: parseSeq(
                    'D2 - D2 - D2 - D2 - G1 - G1 - A1 - A1 - ' +
                    'F1 - F1 - G1 - G1 - A1 - A1 - A1 - A1 - ' +
                    'D2 - D2 - D2 - D2 - G1 - G1 - F1 - F1 - ' +
                    'G1 - G1 - A1 - A1 - D2 - D2 - D2 - - -'
                ),
                drm: 'K . . . S . K . K . . . S . S . '.repeat(4).trim().split(/\s+/)
            },

            // 22. 紅蓮の阿修羅鍛冶神 ヴルカヌス戦：灼熱ハードロック＆超高速メタル決戦曲（ホ短調）
            vulcan_boss: {
                tempo: 98, leadWave: 'sawtooth', leadVol: 0.025, arpWave: 'square', arpVol: 0.015, bassVol: 0.046,
                mel: parseSeq(
                    'E5 E5 G5 A5 B5 - A5 G5 F#5 G5 A5 B5 E6 - D6 - ' +
                    'C6 B5 A5 G5 F#5 E5 D#5 F#5 B5 - A5 G5 F#5 - - - ' +
                    'E5 G5 B5 E6 D6 C6 B5 A5 G5 A5 B5 C6 B5 - A5 G5 ' +
                    'F#5 A5 G5 F#5 D#5 F#5 B4 D#5 E5 - - - - - - -'
                ),
                arp: parseSeq(
                    'E4 B4 G4 B4 E4 B4 G4 B4 D4 A4 F#4 A4 D4 A4 F#4 A4 ' +
                    'C4 G4 E4 G4 B3 F#4 D#4 F#4 B3 F#4 D#4 F#4 B3 F#4 A4 B4 ' +
                    'E4 B4 G4 B4 C4 G4 E4 G4 A3 E4 C4 E4 G3 D4 B3 D4 ' +
                    'F#3 C4 A3 C4 B3 F#4 D#4 F#4 E4 B4 G4 B4 E4 - - -'
                ),
                bas: parseSeq(
                    'E2 E2 E3 E2 E2 E2 E3 E2 D2 D2 D3 D2 D2 D2 D3 D2 ' +
                    'C2 C2 C3 C2 B1 B1 B2 B1 B1 B1 B2 B1 B1 B1 B2 B1 ' +
                    'E2 E2 E3 E2 C2 C2 C3 C2 A1 A1 A2 A1 G1 G1 G2 G1 ' +
                    'F#1 F#1 F#2 F#1 B1 B1 B2 B1 E2 E2 E3 E2 E2 - - -'
                ),
                drm: 'K K S . K K S K K . S K K S S S '.repeat(4).trim().split(/\s+/)
            },
            // 23. 終焉の境界聖域：深淵と星光の鎮魂歌（ハ短調・荘厳で神秘的な最終聖域テーマ）
            abyss_sanctuary: {
                tempo: 192, leadWave: 'triangle', leadVol: 0.044, arpWave: 'sine', arpVol: 0.022, bassVol: 0.036,
                mel: parseSeq(
                    'C5 - - G4 Ab4 - G4 - F4 - - Eb4 D4 - - - ' +
                    'Eb5 - - D5 C5 - B4 - C5 - - G4 Ab4 - G4 - ' +
                    'F5 - - Eb5 D5 - C5 - B4 - - C5 D5 - Eb5 - ' +
                    'G5 - - F5 Eb5 - D5 - C5 - - B4 C5 - - -'
                ),
                arp: parseSeq(
                    'C4 G4 Eb5 G4 C4 G4 Eb5 G4 Ab3 Eb4 C5 Eb4 G3 D4 B4 D4 ' +
                    'F3 C4 Ab4 C4 G3 D4 B4 D4 C4 G4 Eb5 G4 C4 G4 Eb5 G4 ' +
                    'F3 C4 Ab4 C4 D3 A3 F4 A3 G3 D4 B4 D4 G3 D4 B4 D4 ' +
                    'Ab3 Eb4 C5 Eb4 F3 C4 Ab4 C4 G3 D4 B4 D4 C4 G4 Eb5 -'
                ),
                bas: parseSeq(
                    'C2 - - - C2 - - - Ab1 - - - G1 - - - ' +
                    'F1 - - - G1 - - - C2 - - - C2 - - - ' +
                    'F1 - - - D1 - - - G1 - - - G1 - - - ' +
                    'Ab1 - - - F1 - - - G1 - - - C2 - - -'
                ),
                drm: null
            },

            // 24. 終焉の境界神獣 ウロボロス＝オメガ戦：集大成・超高速プログレッシブ決戦曲（嬰ヘ短調）
            ouroboros_boss: {
                tempo: 94, leadWave: 'sawtooth', leadVol: 0.025, arpWave: 'square', arpVol: 0.016, bassVol: 0.046,
                mel: parseSeq(
                    'F#5 F#5 A5 B5 C#6 - B5 A5 G#5 A5 B5 C#6 F#6 - E6 - ' +
                    'D6 C#6 B5 A5 G#5 F#5 E#5 G#5 C#6 - B5 A5 G#5 - - - ' +
                    'F#5 A5 C#6 F#6 E6 D6 C#6 B5 A5 B5 C#6 D6 C#6 - B5 A5 ' +
                    'G#5 B5 A5 G#5 E#5 G#5 C#5 E#5 F#5 - - - - - - -'
                ),
                arp: parseSeq(
                    'F#4 C#5 A4 C#5 F#4 C#5 A4 C#5 E4 B4 G#4 B4 E4 B4 G#4 B4 ' +
                    'D4 A4 F#4 A4 C#4 G#4 E#4 G#4 C#4 G#4 E#4 G#4 C#4 G#4 B4 C#5 ' +
                    'F#4 C#5 A4 C#5 D4 A4 F#4 A4 B3 F#4 D4 F#4 A3 E4 C#4 E4 ' +
                    'G#3 D4 B3 D4 C#4 G#4 E#4 G#4 F#4 C#5 A4 C#5 F#4 - - -'
                ),
                bas: parseSeq(
                    'F#2 F#2 F#3 F#2 F#2 F#2 F#3 F#2 E2 E2 E3 E2 E2 E2 E3 E2 ' +
                    'D2 D2 D3 D2 C#2 C#2 C#3 C#2 C#2 C#2 C#3 C#2 C#2 C#2 C#3 C#2 ' +
                    'F#2 F#2 F#3 F#2 D2 D2 D3 D2 B1 B1 B2 B1 A1 A1 A2 A1 ' +
                    'G#1 G#1 G#2 G#1 C#2 C#2 C#3 C#2 F#2 F#2 F#3 F#2 F#2 - - -'
                ),
                drm: 'K K S K K . S K K K S . K S S S '.repeat(4).trim().split(/\s+/)
            },
            // 25. 腐蝕の菌糸宝庫：不気味に輝く地下宝物迷宮ワルツ（ト短調）
            kinoko_vault: {
                tempo: 178, leadWave: 'triangle', leadVol: 0.044, arpWave: 'sine', arpVol: 0.022, bassVol: 0.036,
                mel: parseSeq(
                    'G4 - Bb4 - D5 - C#5 - D5 - Bb4 - A4 - G4 - ' +
                    'F#4 - A4 - D5 - C5 - Bb4 - A4 - G4 - - - ' +
                    'Bb4 - D5 - G5 - F#5 - G5 - Eb5 - D5 - C5 - ' +
                    'A4 - C5 - F#5 - E5 - D5 - A4 - G4 - - -'
                ),
                arp: parseSeq(
                    'G3 D4 Bb4 D4 G3 D4 Bb4 D4 Eb3 Bb3 G4 Bb3 D3 A3 F#4 A3 ' +
                    'D3 A3 F#4 A3 C3 G3 Eb4 G3 D3 A3 F#4 A3 G3 D4 Bb4 D4 ' +
                    'G3 D4 Bb4 D4 C4 G4 Eb5 G4 Eb3 Bb3 G4 Bb3 C3 G3 Eb4 G3 ' +
                    'D3 A3 F#4 A3 D3 A3 F#4 A3 D3 A3 F#4 A3 G3 D4 Bb4 -'
                ),
                bas: parseSeq(
                    'G2 - - - G2 - - - Eb2 - - - D2 - - - ' +
                    'D2 - - - C2 - - - D2 - - - G2 - - - ' +
                    'G2 - - - C2 - - - Eb2 - - - C2 - - - ' +
                    'D2 - - - D2 - - - D2 - - - G2 - - -'
                ),
                drm: null
            },

            // 26. 腐蝕の始祖菌母 マザー・キノコ婆戦：狂気のキノコワルツ＆真・最終決戦メタル（嬰ハ短調）
            kinoko_mother_boss: {
                tempo: 92, leadWave: 'sawtooth', leadVol: 0.026, arpWave: 'square', arpVol: 0.017, bassVol: 0.046,
                mel: parseSeq(
                    'C#5 C#5 E5 F#5 G5 F#5 E5 D#5 C#5 E5 G5 B5 A5 - G5 - ' +
                    'F#5 E5 D#5 C#5 B4 C#5 D#5 F#5 G#5 - F#5 E5 D#5 - - - ' +
                    'C#5 E5 G#5 C#6 B5 A5 G#5 F#5 E5 F#5 G#5 A5 G#5 - F#5 E5 ' +
                    'D#5 F#5 E5 D#5 B4 D#5 G#4 B4 C#5 - - - - - - -'
                ),
                arp: parseSeq(
                    'C#4 G#4 E4 G#4 C#4 G#4 E4 G#4 B3 F#4 D#4 F#4 B3 F#4 D#4 F#4 ' +
                    'A3 E4 C#4 E4 G#3 D#4 B3 D#4 G#3 D#4 B3 D#4 G#3 D#4 F#4 G#4 ' +
                    'C#4 G#4 E4 G#4 A3 E4 C#4 E4 F#3 C#4 A3 C#4 E3 B3 G#3 B3 ' +
                    'D#3 A3 F#3 A3 G#3 D#4 B3 D#4 C#4 G#4 E4 G#4 C#4 - - -'
                ),
                bas: parseSeq(
                    'C#2 C#2 C#3 C#2 C#2 C#2 C#3 C#2 B1 B1 B2 B1 B1 B1 B2 B1 ' +
                    'A1 A1 A2 A1 G#1 G#1 G#2 G#1 G#1 G#1 G#2 G#1 G#1 G#1 G#2 G#1 ' +
                    'C#2 C#2 C#3 C#2 A1 A1 A2 A1 F#1 F#1 F#2 F#1 E1 E1 E2 E1 ' +
                    'D#1 D#1 D#2 D#1 G#1 G#1 G#2 G#1 C#2 C#2 C#3 C#2 C#2 - - -'
                ),
                drm: 'K K S K K S K S K K S K K S S S '.repeat(4).trim().split(/\s+/)
            },
            boss: {
                tempo: 110, leadWave: 'sawtooth', leadVol: 0.024, arpWave: 'square', arpVol: 0.014, bassVol: 0.042,
                mel: parseSeq(
                    'C5 - Eb5 - D5 - C5 B4 C5 - G4 - Ab4 - G4 - ' +
                    'F4 - Ab4 - G4 - F4 E4 F4 - G4 - B4 - - - ' +
                    'C5 D5 Eb5 F5 G5 - Ab5 G5 F5 Eb5 D5 C5 B4 - G4 - ' +
                    'Ab4 - G4 - F4 - D4 - C4 - - - - - - -'
                ),
                arp: parseSeq(
                    'C4 Eb4 G4 Eb4 B3 D4 G4 D4 C4 Eb4 G4 Eb4 Ab3 C4 Eb4 C4 ' +
                    'F3 Ab3 C4 Ab3 G3 B3 D4 B3 F3 Ab3 C4 Ab3 G3 B3 D4 G4 ' +
                    'C4 Eb4 G4 C5 C4 Eb4 Ab4 C5 F3 Ab3 D4 F4 G3 B3 D4 G4 ' +
                    'Ab3 C4 Eb4 Ab4 G3 B3 D4 G4 C4 Eb4 G4 C5 C4 G4 Eb4 C4'
                ),
                bas: parseSeq(
                    'C2 C3 C2 C3 B1 B2 B1 B2 C2 C3 C2 C3 Ab1 Ab2 G1 G2 ' +
                    'F1 F2 F1 F2 G1 G2 G1 G2 F1 F2 F1 F2 G1 G2 G1 G2 ' +
                    'C2 C3 C2 C3 Ab1 Ab2 Ab1 Ab2 F1 F2 F1 F2 G1 G2 G1 G2 ' +
                    'Ab1 Ab2 G1 G2 F1 F2 G1 G2 C2 C3 C2 C3 C2 - - -'
                ),
                drm: 'K S K S K K S S '.repeat(8).trim().split(/\s+/)
            }
        };

        function playBgm(track) {
            if (!track || curTrack === track) return;
            curTrack = track;
            if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
            if (!bgmOn) return;
            const tr = TRACKS[track] || TRACKS.town;
            step = 0;
            const durLead = (tr.tempo / 1000) * 1.45;
            const durArp  = (tr.tempo / 1000) * 0.92;
            const durBas  = (tr.tempo / 1000) * 1.65;
            bgmTimer = setInterval(() => {
                if (!bgmOn) return;
                const m = (tr.mel && tr.mel.length) ? tr.mel[step % tr.mel.length] : 0;
                const a = (tr.arp && tr.arp.length) ? tr.arp[step % tr.arp.length] : 0;
                const b = (tr.bas && tr.bas.length) ? tr.bas[step % tr.bas.length] : 0;
                const d = (tr.drm && tr.drm.length) ? tr.drm[step % tr.drm.length] : '.';
                if (m) tone(m, durLead, tr.leadWave, tr.leadVol);
                if (a) tone(a, durArp,  tr.arpWave,  tr.arpVol);
                if (b) tone(b, durBas,  'triangle',  tr.bassVol);
                if (d === 'K' || d === 'S') drum(d);
                step++;
            }, tr.tempo);
        }
        function stopBgm() { curTrack = null; if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }

        return {
            init: ensure,
            playBgm, stopBgm,
            toggleBgm() {
                bgmOn = !bgmOn;
                if (bgmOn) { const t = curTrack || 'town'; curTrack = null; playBgm(t); }
                else if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
                return bgmOn;
            },
            blip() { tone(740, 0.045, 'square', 0.04); },
            confirm() { tone(880, 0.06, 'square', 0.055); tone(1175, 0.08, 'square', 0.055, null, 0.05); },
            cancel() { tone(360, 0.07, 'square', 0.05, 220); },
            door() { tone(240, 0.08, 'triangle', 0.07, 420); },
            dash() { this.noise(0.14, 0.11, 0); tone(320, 0.12, 'sawtooth', 0.075, 920, 0); tone(640, 0.09, 'square', 0.055, 1280, 0.04); },
            potPush() { tone(160, 0.16, 'sawtooth', 0.07, 105); },
            secret() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.13, 'triangle', 0.08, null, i * 0.08)); },
            chest() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.11, 'square', 0.065, null, i * 0.07)); },
            noise(dur = 0.12, vol = 0.09, delay = 0) {
                const c = ensure(); if (!c) return;
                const now = c.currentTime + delay;
                const len = Math.max(1, Math.floor(c.sampleRate * dur));
                const buf = c.createBuffer(1, len, c.sampleRate);
                const ch = buf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
                const src = c.createBufferSource(), g = c.createGain();
                src.buffer = buf;
                g.gain.setValueAtTime(vol, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(g); g.connect(c.destination);
                src.start(now);
            },
            hit() {
                this.noise(0.11, 0.10, 0);
                tone(540, 0.07, 'sawtooth', 0.075, 130, 0);
                tone(180, 0.10, 'triangle', 0.09, 65, 0.03);
            },
            crit() {
                tone(1046, 0.07, 'square', 0.08, 1568, 0);
                this.noise(0.18, 0.14, 0.04);
                tone(420, 0.14, 'sawtooth', 0.11, 70, 0.04);
                this.noise(0.16, 0.11, 0.11);
                tone(140, 0.16, 'triangle', 0.12, 48, 0.09);
            },
            thunder() {
                this.noise(0.28, 0.14, 0);
                tone(1320, 0.06, 'sawtooth', 0.075, 220, 0);
                tone(980, 0.12, 'square', 0.07, 140, 0.06);
                tone(160, 0.24, 'sawtooth', 0.09, 48, 0.05);
            },
            ice() {
                [1318, 1568, 2093, 1760].forEach((f, i) => tone(f, 0.09, 'sine', 0.075, f * 1.05, i * 0.035));
                this.noise(0.14, 0.08, 0.10);
                tone(880, 0.11, 'triangle', 0.06, 440, 0.11);
            },
            fire() {
                this.noise(0.26, 0.13, 0);
                tone(260, 0.22, 'sawtooth', 0.09, 75, 0.02);
                tone(390, 0.16, 'square', 0.055, 110, 0.08);
            },
            light() {
                [659, 880, 1046, 1318, 1760].forEach((f, i) => tone(f, 0.14, 'triangle', 0.075, null, i * 0.03));
                this.noise(0.14, 0.08, 0.09);
            },
            dark() {
                [330, 294, 247, 196].forEach((f, i) => tone(f, 0.12, 'sawtooth', 0.065, f * 0.8, i * 0.045));
            },
            enemyHitParty() {
                this.noise(0.15, 0.13, 0);
                tone(175, 0.14, 'sawtooth', 0.11, 52, 0);
                tone(110, 0.16, 'square', 0.08, 42, 0.03);
            },
            enemyDie() {
                this.noise(0.22, 0.09, 0);
                [660, 523, 415, 330, 220].forEach((f, i) => tone(f, 0.09, 'square', 0.06, f * 0.75, i * 0.045));
            },
            guardBlock() {
                tone(920, 0.08, 'triangle', 0.08, 620, 0);
                tone(1240, 0.07, 'sine', 0.06, 880, 0.03);
            },
            magic() { [440, 587, 784, 988].forEach((f, i) => tone(f, 0.09, 'triangle', 0.07, null, i * 0.04)); },
            heal() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.13, 'sine', 0.08, null, i * 0.055)); },
            levelUp() { [523, 523, 523, 659, 587, 659, 784].forEach((f, i) => tone(f, i === 6 ? 0.34 : 0.10, 'square', 0.075, null, i * 0.11)); },
            inn() { [523, 587, 659, 784, 659, 587, 523].forEach((f, i) => tone(f, 0.20, 'triangle', 0.08, null, i * 0.21)); },
            encounter() { [330, 440, 330, 523, 659].forEach((f, i) => tone(f, 0.06, 'sawtooth', 0.075, null, i * 0.045)); }
        };
    })();

    // =========================================================================
    // 2. MAIN GAME UNLOCK CHECK & BP / VARGOS SYNC
    // =========================================================================
    function isBitBraverUnlocked() {
        try {
            if (localStorage.getItem(SECRET_PASS_KEY) === '1') return true;
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (!raw) return false;
            const p = JSON.parse(raw);
            return !!((p.vsUnlocked && p.vsUnlocked.bitbraver) || (p.challengeUnlocked && p.challengeUnlocked.bitbraver));
        } catch (e) { return false; }
    }

    function syncMainGameBP(goldEarnedNow, unlockVargos = false) {
        const bpGain = Math.floor(Math.max(0, goldEarnedNow) / 5); // 5G = 1 BP
        if (unlockVargos) {
            try { localStorage.setItem(DQ_UNLOCK_KEY, '1'); } catch (e) {}
        }
        try {
            const raw = localStorage.getItem(MAIN_SAVE_KEY);
            if (!raw) return bpGain;
            const parsed = JSON.parse(raw);
            if (bpGain > 0) parsed.brawlPoints = (Number(parsed.brawlPoints) || 0) + bpGain;
            if (unlockVargos) {
                parsed.vsUnlocked = Object.assign({}, parsed.vsUnlocked || {}, { vargos: true });
                parsed.challengeUnlocked = Object.assign({}, parsed.challengeUnlocked || {}, { vargos: true });
            }
            localStorage.setItem(MAIN_SAVE_KEY, JSON.stringify(parsed));
            return bpGain;
        } catch (e) { return 0; }
    }

    // =========================================================================
    // 3. GAME STATE & PARTY / INVENTORY HELPERS
    // =========================================================================
    let state = null;
    let mode = 'title'; // 'title' | 'explore' | 'dialog' | 'modal' | 'battle' | 'locked'
    let dialogQueue = [];
    let dialogCallback = null;
    let frameCount = 0;

    // Smooth movement state + Roaming NPC Runtime
    let moveState = { moving: false, sx: 0, sy: 0, tx: 0, ty: 0, prog: 0 };
    let slidingIce = false;
    let justWarpedPad = null;
    let warpToast = { text: '', timer: 0, isRed: false };
    let barrierShatterFx = null;
    let thinIceState = {};
    let blockRuntime = [];
    let spikeCooldown = 0;
    let gravityInverted = false;
    let conveyorSteps = 0;
    let droneRuntime = [];
    let droneCooldown = 0;
    let lavaTideStep = 0;
    let forgeCarry = null;
    let shieldRuntime = [];
    let jetCooldown = 0;
    let twinState = null;
    let darkCanvas = null;
    let activeSign = null;
    let isWarping = false;
    let encounterSteps = 0;
    let cutscene = null; // { steps, idx, cur, actors: {}, hiddenNpcs: {}, trails: [] }
    function isNpcActive(def) {
        if (!def) return false;
        if (cutscene && cutscene.hiddenNpcs && cutscene.hiddenNpcs[def.id]) return false;
        if (typeof def.visible === 'function' && state && !def.visible(state)) return false;
        if (def.hideIfFlag && state && state.flags[def.hideIfFlag]) return false;
        if (def.showIfFlag && (!state || !state.flags[def.showIfFlag])) return false;
        return true;
    }
    let trail = []; // Party caterpillar trail [{x, y, dir}]
    let npcRuntime = []; // [{ def, x, y, homeX, homeY, dir, moving, sx, sy, tx, ty, prog, waitTimer }]
    function initMapNpcRuntime(map) {
        npcRuntime = [];
        if (!map || !map.npcs) return;
        map.npcs.forEach((n) => {
            npcRuntime.push({
                def: n, x: n.x, y: n.y, homeX: n.x, homeY: n.y,
                dir: n.dir || 'down', moving: false, sx: n.x, sy: n.y, tx: n.x, ty: n.y, prog: 0,
                waitTimer: 55 + Math.floor(Math.random() * 110)
            });
        });
    }

    // ★零度の蒼鏡宮：3大新ギミック ランタイム初期化＆計算ヘルパー
    function initMapGimmicks(map) {
        thinIceState = {};
        blockRuntime = [];
        spikeCooldown = 0;
        gravityInverted = false;
        conveyorSteps = 0;
        droneRuntime = [];
        droneCooldown = 0;
        lavaTideStep = 0;
        forgeCarry = null;
        shieldRuntime = [];
        jetCooldown = 0;
        twinState = null;
        if (!map) return;
        if (map.mirrorTwin) {
            twinState = { x: map.mirrorTwin.startX, y: map.mirrorTwin.startY, dir: 'up' };
        }
        if (map.shieldPillars) {
            map.shieldPillars.forEach((sp) => {
                shieldRuntime.push({
                    id: sp.id, x: sp.x, y: sp.y, homeX: sp.x, homeY: sp.y,
                    minX: sp.minX, maxX: sp.maxX, minY: sp.minY, maxY: sp.maxY
                });
            });
        }
        if (map.patrolDrones) {
            map.patrolDrones.forEach((dr) => {
                const p0 = dr.path[0] || { x: 1, y: 1 };
                const p1 = dr.path[1] || p0;
                const d0 = p1.x > p0.x ? 'right' : (p1.x < p0.x ? 'left' : (p1.y > p0.y ? 'down' : 'up'));
                droneRuntime.push({
                    def: dr, idx: 0, prog: 0, x: p0.x, y: p0.y, dir: dr.dir || d0,
                    gx: p0.x, gy: p0.y
                });
            });
        }
        if (map.pushBlocks) {
            const tgs = map.blockTargets || [];
            const allFlagKeys = Array.from(new Set(tgs.map((t) => t.flagKey).filter(Boolean)));
            const allSolved = allFlagKeys.length > 0 && allFlagKeys.every((fk) => state && state.flags && state.flags[fk]);
            if (allSolved && map.pushBlocks.length <= tgs.length) {
                map.pushBlocks.forEach((b, i) => {
                    blockRuntime.push({ id: b.id, x: tgs[i].x, y: tgs[i].y, homeX: b.x, homeY: b.y });
                });
            } else {
                map.pushBlocks.forEach((b) => {
                    blockRuntime.push({ id: b.id, x: b.x, y: b.y, homeX: b.x, homeY: b.y });
                });
            }
        }
    }

    function getMirrorOrient(m) {
        if (state && state.mirrorStates && state.mirrorStates[m.id]) return state.mirrorStates[m.id];
        return m.orient || '/';
    }

    function traceLasers(map) {
        const segments = [];
        const hitTargets = [];
        if (!map || !map.laserSources) return { segments, hitTargets };
        const dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
        const refSlash = { right: 'up', up: 'right', left: 'down', down: 'left' };
        const refBack  = { right: 'down', down: 'right', left: 'up', up: 'left' };
        const mirrorAt = (x, y) => (map.mirrors || []).find((m) => m.x === x && m.y === y);
        const targetAt = (x, y) => (map.laserTargets || []).find((t) => t.x === x && t.y === y);
        const blockAt  = (x, y) => blockRuntime.find((b) => b.x === x && b.y === y);

        map.laserSources.forEach((src) => {
            let cx = src.x, cy = src.y, dir = src.dir || 'right';
            const col = src.color || '#38bdf8';
            for (let stepI = 0; stepI < 64; stepI++) {
                const v = dirVec[dir] || [1, 0];
                const nx = cx + v[0], ny = cy + v[1];
                if (ny < 0 || ny >= map.grid.length || nx < 0 || nx >= map.grid[0].length) {
                    segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, color: col });
                    break;
                }
                const mr = mirrorAt(nx, ny);
                const tg = targetAt(nx, ny);
                if (tg) {
                    segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, color: col });
                    hitTargets.push(tg);
                    break;
                }
                if (mr) {
                    segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, color: col });
                    const o = getMirrorOrient(mr);
                    dir = (o === '/') ? refSlash[dir] : refBack[dir];
                    cx = nx; cy = ny;
                    continue;
                }
                const tile = getTileChar(map, nx, ny);
                if (SOLID_TILES.has(tile) || blockAt(nx, ny)) {
                    segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, color: col });
                    break;
                }
                segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, color: col });
                cx = nx; cy = ny;
            }
        });
        return { segments, hitTargets };
    }


    function checkLaserTargets(map) {
        if (!map || !map.laserSources || !map.laserTargets) return false;
        const res = traceLasers(map);
        const flagGroups = Array.from(new Set(map.laserTargets.map((t) => t.flagKey).filter(Boolean)));
        for (let fi = 0; fi < flagGroups.length; fi++) {
            const fk = flagGroups[fi];
            if (state.flags[fk]) continue;
            const grp = map.laserTargets.filter((t) => t.flagKey === fk);
            if (grp.every((tg) => res.hitTargets.some((h) => h.id === tg.id))) {
                state.flags[fk] = true;
                grp.forEach((tg) => { if (tg.doorId) state.openedDoors[tg.doorId] = true; });
                if (map.doors) map.doors.forEach((d) => { if (d.autoOpenFlag === fk || d.reqFlag === fk) state.openedDoors[d.id] = true; });
                audio.secret();
                showDialog([{ sp: null, name: grp[0].name || '受光プリズム', text: grp[0].completeMsg || '✨ オーロラ光線がプリズムを貫き、蒼鏡の封印扉が開かれた!!' }]);
                return true;
            }
        }
        return false;
    }


    // ★虚空の星暦神殿：3大新ギミック ヘルパー（位相壁・星流コンベア・巡回ドローン）
    function getConveyorDir(cv) {
        if (!gravityInverted) return cv.dir;
        return { up: 'down', down: 'up', left: 'right', right: 'left' }[cv.dir] || cv.dir;
    }

    function getDroneScanTiles(map, drRt) {
        const out = [];
        const dvec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[drRt.dir] || [0, 1];
        const rng = drRt.def.scanRange || 3;
        for (let k = 1; k <= rng; k++) {
            const sx = drRt.gx + dvec[0] * k;
            const sy = drRt.gy + dvec[1] * k;
            if (sy < 0 || sy >= map.grid.length || sx < 0 || sx >= map.grid[0].length) break;
            if (SOLID_TILES.has(getTileChar(map, sx, sy))) break;
            out.push({ x: sx, y: sy });
        }
        return out;
    }

    function stepPatrolDrones(map) {
        if (!droneRuntime.length) return;
        for (let i = 0; i < droneRuntime.length; i++) {
            const dr = droneRuntime[i];
            const path = dr.def.path;
            if (!path || path.length < 2) continue;
            const cur = path[dr.idx];
            const nxtIdx = (dr.idx + 1) % path.length;
            const nxt = path[nxtIdx];
            const spd = 1 / (dr.def.stepFrames || 28);
            dr.prog += spd;
            if (dr.prog >= 1) {
                dr.prog = 0;
                dr.idx = nxtIdx;
                dr.x = nxt.x; dr.y = nxt.y;
                dr.gx = nxt.x; dr.gy = nxt.y;
                const after = path[(dr.idx + 1) % path.length];
                if (after.x > nxt.x) dr.dir = 'right';
                else if (after.x < nxt.x) dr.dir = 'left';
                else if (after.y > nxt.y) dr.dir = 'down';
                else if (after.y < nxt.y) dr.dir = 'up';
            } else {
                dr.x = cur.x + (nxt.x - cur.x) * dr.prog;
                dr.y = cur.y + (nxt.y - cur.y) * dr.prog;
                dr.gx = Math.round(dr.x);
                dr.gy = Math.round(dr.y);
                if (nxt.x > cur.x) dr.dir = 'right';
                else if (nxt.x < cur.x) dr.dir = 'left';
                else if (nxt.y > cur.y) dr.dir = 'down';
                else if (nxt.y < cur.y) dr.dir = 'up';
            }
        }
    }


    // ★紅蓮の鍛冶神殿：3大新ギミック ヘルパー（溶岩タイド／龍頭火炎ジェット＆耐熱シールド柱）
    function getLavaTideState(td) {
        const period = td.period || 8;
        const floodLen = td.floodLen || 3;
        const t = (lavaTideStep + (td.phase || 0)) % period;
        return {
            flooded: t >= (period - floodLen),
            warn: t === (period - floodLen - 1),
            remain: Math.max(0, (period - floodLen) - t)
        };
    }

    function getFlameJetState(jt, fc) {
        const period = jt.period || 150;
        const activeLen = jt.activeLen || 54;
        const t = (fc + (jt.phase || 0)) % period;
        return {
            active: t >= (period - activeLen),
            warn: t >= (period - activeLen - 26) && t < (period - activeLen)
        };
    }

    function getFlameJetTiles(map, jt) {
        const out = [];
        const dvec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[jt.dir] || [1, 0];
        const rng = jt.range || 8;
        for (let k = 1; k <= rng; k++) {
            const tx = jt.x + dvec[0] * k;
            const ty = jt.y + dvec[1] * k;
            if (ty < 0 || ty >= map.grid.length || tx < 0 || tx >= map.grid[0].length) break;
            if (SOLID_TILES.has(getTileChar(map, tx, ty))) break;
            if (shieldRuntime.some((sp) => sp.x === tx && sp.y === ty)) break;
            out.push({ x: tx, y: ty });
        }
        return out;
    }


    // ★終焉の境界聖域：次元回転ブリッジ座標計算ヘルパー
    function getRotBridgeTiles(rb) {
        const rot = ((state && state.rotStates && typeof state.rotStates[rb.id] === 'number') ? state.rotStates[rb.id] : (rb.initRot || 0)) % 4;
        const baseArms = rb.arms || [[0, -1], [0, -2], [1, 0], [2, 0]];
        const out = [{ x: rb.cx, y: rb.cy }];
        baseArms.forEach(([ox, oy]) => {
            let rx = ox, ry = oy;
            for (let r = 0; r < rot; r++) {
                const nx = -ry, ny = rx;
                rx = nx; ry = ny;
            }
            out.push({ x: rb.cx + rx, y: rb.cy + ry });
        });
        return out;
    }

    function isSpikeActive(sp, fc) {
        const period = sp.period || 130;
        const activeLen = sp.activeLen || 42;
        const t = (fc + (sp.phase || 0)) % period;
        return { active: t >= (period - activeLen), warn: t >= (period - activeLen - 24) && t < (period - activeLen) };
    }

    const keys = {};
    const touchDirs = { up: false, down: false, left: false, right: false };
    let actTouchHeld = false;
    let autoInteractLockKey = null;
    let skippingDialog = false;

    function isDashActHeld() {
        return !!(actTouchHeld || keys.ShiftLeft || keys.ShiftRight || keys.KeyZ || keys.Space);
    }
    function lockFrontAutoInteract() {
        const map = getCurMap();
        if (!map || !state) return;
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.dir] || [0, 1];
        autoInteractLockKey = `${map.id}:${state.px + d[0]},${state.py + d[1]}`;
    }

    function makeHeroInstance(id, lv = 1) {
        const def = CORE.HERO_DEFS[id];
        const lvOff = Math.max(0, lv - 1);
        const maxHp = def.base.hp + def.growth.hp * lvOff;
        const maxMp = def.base.mp + def.growth.mp * lvOff;
        return {
            id, name: def.name, job: def.job, lv,
            exp: lv > 1 ? expForLevel(lv) : 0,
            hp: maxHp, maxHp, mp: maxMp, maxMp,
            baseAtk: def.base.atk + def.growth.atk * lvOff,
            baseDef: def.base.def + def.growth.def * lvOff,
            baseSpd: def.base.spd + def.growth.spd * lvOff,
            baseMatk: def.base.matk + def.growth.matk * lvOff,
            poison: false,
            limit: 0,
            equip: Object.assign({}, def.startEquip)
        };
    }

    function expForLevel(lv) {
        if (lv <= 1) return 0;
        return Math.floor(34 * Math.pow(lv - 1, 2.08));
    }

    function getHeroStats(h) {
        let atk = h.baseAtk, def = h.baseDef, spd = h.baseSpd, matk = h.baseMatk;
        ['weapon', 'armor', 'shield', 'acc'].forEach((slot) => {
            const it = h.equip && h.equip[slot] && CORE.ITEMS[h.equip[slot]];
            if (it) {
                atk += (it.atk || 0);
                def += (it.def || 0);
                spd += (it.spd || 0);
                matk += (it.matk || 0);
            }
        });
        if (state && state.mealBuff && state.mealBuff.battles > 0) {
            if (state.mealBuff.stat === 'atk') atk = Math.round(atk * 1.18);
            if (state.mealBuff.stat === 'spd') spd = Math.round(spd * 1.25);
        }
        return { atk, def, spd, matk };
    }

    function getHeroEquipBonuses(h) {
        let critBonus = 0, healBonus = 0, magicCut = 0, poisonResist = 0, regenHp = 0;
        const traits = [];
        ['weapon', 'armor', 'shield', 'acc'].forEach((slot) => {
            const it = h.equip && h.equip[slot] && CORE.ITEMS[h.equip[slot]];
            if (!it) return;
            if (it.critBonus) critBonus += it.critBonus;
            if (it.healBonus) healBonus += it.healBonus;
            if (it.magicCut) magicCut += it.magicCut;
            if (it.poisonResist) poisonResist = Math.min(1, poisonResist + it.poisonResist);
            if (it.regenHp) regenHp += it.regenHp;
            if (it.trait) traits.push(it.trait);
        });
        return { critBonus, healBonus, magicCut: Math.min(0.60, magicCut), poisonResist, regenHp, traits };
    }

    function formatItemBaseStats(it) {
        if (!it) return '';
        const parts = [];
        if (it.atk) parts.push(`⚔攻+${it.atk}`);
        if (it.def) parts.push(`🛡守+${it.def}`);
        if (it.spd) parts.push(`💨速+${it.spd}`);
        if (it.matk) parts.push(`✨魔+${it.matk}`);
        return parts.join(' ');
    }

    function computeEquipStatsWith(hero, slot, newItemId) {
        const clone = {
            baseAtk: hero.baseAtk, baseDef: hero.baseDef, baseSpd: hero.baseSpd, baseMatk: hero.baseMatk,
            equip: Object.assign({}, hero.equip, { [slot]: newItemId })
        };
        return getHeroStats(clone);
    }

    function renderEquipDiffHTML(hero, slot, newItemId, compact = false) {
        const curSt = getHeroStats(hero);
        const nxtSt = computeEquipStatsWith(hero, slot, newItemId);
        const specs = [
            ['atk',  '⚔攻'],
            ['def',  '🛡守'],
            ['spd',  '💨速'],
            ['matk', '✨魔']
        ];
        const chips = [];
        specs.forEach(([k, lbl]) => {
            const diff = nxtSt[k] - curSt[k];
            if (diff > 0) {
                chips.push(compact
                    ? `<span class="eq-diff eq-up">${lbl} ▲+${diff}</span>`
                    : `<span class="eq-diff eq-up">${lbl} ${curSt[k]} → ${nxtSt[k]} (▲+${diff})</span>`);
            } else if (diff < 0) {
                chips.push(compact
                    ? `<span class="eq-diff eq-down">${lbl} ▼${diff}</span>`
                    : `<span class="eq-diff eq-down">${lbl} ${curSt[k]} → ${nxtSt[k]} (▼${diff})</span>`);
            } else if (!compact && (k === 'atk' || k === 'def')) {
                chips.push(`<span class="eq-diff eq-same">${lbl} ${curSt[k]} (±0)</span>`);
            }
        });
        if (chips.length === 0) {
            return `<div class="eq-diff-row"><span class="eq-diff eq-same">能力変化なし (±0)</span></div>`;
        }
        return `<div class="eq-diff-row">${chips.join('')}</div>`;
    }

    function getHeroSkills(h) {
        const def = CORE.HERO_DEFS[h.id];
        return def.learn.filter((l) => h.lv >= l.lv).map((l) => CORE.SKILLS[l.id]).filter(Boolean);
    }

    function createFreshState() {
        return {
            version: 1,
            chapter: 1,
            mapId: 'arcadia_town',
            px: 16, py: 15, dir: 'up',
            gold: 50,
            totalGoldEarned: 0,
            syncedBpGold: 0,
            medals: 0,
            medalsClaimed: {},
            party: [makeHeroInstance('braver', 1)],
            inventory: { herb: 3, antidote: 1 },
            flags: {},
            openedChests: {},
            inspectedPots: {},
            pushedPots: {},
            openedDoors: {},
            visitedTowns: ['arcadia_town'],
            explored: {},
            visitedMaps: {},
            knownWeakness: {},
            memos: [
                { id: 'intro', text: '【はじまり】昨夜、魔王ヴァルゴスが『境界のオーブ』を奪った！ まずは北の『アルカディア城』で王様の話を聞こう！' }
            ],
            mealBuff: null,
            playSeconds: 0
        };
    }


    function ensureExploreStructs() {
        if (!state) return;
        if (!state.explored) state.explored = {};
        if (!state.visitedMaps) state.visitedMaps = {};
        if (!state.knownWeakness) state.knownWeakness = {};
        if (!state.flags) state.flags = {};
        if (!state.openedChests) state.openedChests = {};
        if (!state.inspectedPots) state.inspectedPots = {};
        if (!state.pushedPots) state.pushedPots = {};
        if (!state.openedDoors) state.openedDoors = {};
        if (!state.activeLevers) state.activeLevers = {};
        if (!state.activeCrystals) state.activeCrystals = {};
        if (!state.mirrorStates) state.mirrorStates = {};
        if (!state.astralPhase) state.astralPhase = 'emerald';
        if (typeof state.forgedWedges !== 'number') state.forgedWedges = 0;
        if (!state.litBeacons) state.litBeacons = {};
        if (!state.rotStates) state.rotStates = {};
        if (!state.litBraziers) state.litBraziers = {};
        if (!state.plateStates) state.plateStates = {};
        if (!state.solvedRiddles) state.solvedRiddles = {};
        if (!state.inventory) state.inventory = {};
        if (!state.medalsClaimed) state.medalsClaimed = {};
        if (!Array.isArray(state.visitedTowns) || state.visitedTowns.length === 0) state.visitedTowns = ['arcadia_town'];
        if (!Array.isArray(state.memos)) state.memos = [];
        if (!Array.isArray(state.party) || state.party.length === 0) state.party = [makeHeroInstance('braver', 1)];
        state.party.forEach((h) => {
            if (typeof h.limit !== 'number') h.limit = 0;
            if (!h.equip) h.equip = {};
            const minExp = expForLevel(h.lv || 1);
            if ((h.exp || 0) < minExp) h.exp = minExp;
        });
    }

    function revealAroundPlayer(map, px, py) {
        if (!state || !map) return;
        ensureExploreStructs();
        state.visitedMaps[map.id] = true;
        if (!state.explored[map.id]) state.explored[map.id] = [];
        const set = new Set(state.explored[map.id]);
        const H = map.grid.length, W = map.grid[0].length;
        const smallRoom = (W <= 13 && H <= 10);
        const r = smallRoom ? 4 : 3;
        const r2 = smallRoom ? 20 : 11;
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                if (dx * dx + dy * dy > r2) continue;
                const nx = px + dx, ny = py + dy;
                if (nx >= 0 && nx < W && ny >= 0 && ny < H) set.add(nx + ',' + ny);
            }
        }
        state.explored[map.id] = Array.from(set);
    }

    function addMemo(id, text) {
        if (!state) return;
        if (!state.memos.some((m) => m.id === id)) {
            state.memos.unshift({ id, text });
        }
    }

    function giveItem(itemId, qty = 1) {
        if (!state || !CORE.ITEMS[itemId]) return;
        state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
    }

    function getScaledJoinLevel(minLv) {
        const bHero = state && state.party && state.party.find((h) => h.id === 'braver');
        return Math.max(minLv || 1, bHero ? (bHero.lv || 1) : 1);
    }

    function addPartyMember(heroId, lv) {
        if (!state || state.party.some((h) => h.id === heroId)) return;
        state.party.push(makeHeroInstance(heroId, lv));
        refreshFieldHUD();
    }

    // ★ゲーム開始時から完全クリア(100%)まで常時算出する達成率システム！
    const COMPLETION_TASKS = [
        { cat: 'main', pts: 2, label: 'アルカディア国王から使命を受ける',         check: (s) => !!(s.flags && (s.flags.king_talked || s.flags.vargos_defeated || s.flags.fountain_sinkhole_open || s.flags.mother_kinoko_clear)) },
        { cat: 'main', pts: 2, label: 'セレスが仲間になる',                       check: (s) => !!(s.flags && s.flags.ceres_joined) || (s.party || []).some((h) => h.id === 'ceres') },
        { cat: 'main', pts: 4, label: '【第1章】鉄甲ガーディアン撃破',            check: (s) => !!(s.flags && s.flags.ch1_boss_clear) },
        { cat: 'main', pts: 2, label: '元王国騎士ガルドが仲間になる',             check: (s) => !!(s.flags && s.flags.gald_joined) || (s.party || []).some((h) => h.id === 'gald') },
        { cat: 'main', pts: 4, label: '【第2章】魔海将クラーケス撃破',            check: (s) => !!(s.flags && s.flags.ch2_boss_clear) },
        { cat: 'main', pts: 2, label: '義賊少年ピピンが仲間になる',               check: (s) => !!(s.flags && s.flags.pippin_joined) || (s.party || []).some((h) => h.id === 'pippin') },
        { cat: 'main', pts: 4, label: '【第3章】砂嵐の魔人ザハーク撃破',          check: (s) => !!(s.flags && s.flags.ch3_boss_clear) },
        { cat: 'main', pts: 2, label: '黒魔導士ミラが仲間になる',                 check: (s) => !!(s.flags && s.flags.mira_joined) || (s.party || []).some((h) => h.id === 'mira') },
        { cat: 'main', pts: 4, label: '【第4章】氷雪の魔女フリージア撃破',        check: (s) => !!(s.flags && s.flags.ch4_boss_clear) },
        { cat: 'main', pts: 2, label: '古代ゴーレム・ゴロスケが仲間になる',       check: (s) => !!(s.flags && s.flags.gorosuke_joined) || (s.party || []).some((h) => h.id === 'gorosuke') },
        { cat: 'main', pts: 4, label: '【第5章】星穹の守護者アストラル撃破',      check: (s) => !!(s.flags && s.flags.ch5_boss_clear) },
        { cat: 'main', pts: 4, label: '【第6章】炎獄騎士イグニス撃破',            check: (s) => !!(s.flags && s.flags.ch6_boss_clear) },
        { cat: 'main', pts: 3, label: '伝説の聖剣【星屑の剣】を鍛造',             check: (s) => !!(s.flags && s.flags.stardust_forged) },
        { cat: 'main', pts: 6, label: '【第7章】真・滅界魔竜ヴァルゴス撃破',      check: (s) => !!(s.flags && s.flags.vargos_defeated) },
        { cat: 'ex',   pts: 5, label: '【禁断の森】古森の呪樹王ヴェルダロス撃破', check: (s) => !!(s.flags && s.flags.forest_lord_clear) },
        { cat: 'ex',   pts: 6, label: '【滅砂迷宮】太陽神王アヌビス・ラー撃破',   check: (s) => !!(s.flags && s.flags.anubis_ra_clear) },
        { cat: 'ex',   pts: 6, label: '【蒼鏡宮】蒼鏡の戦神セラフィナ撃破',       check: (s) => !!(s.flags && s.flags.seraphina_clear) },
        { cat: 'ex',   pts: 6, label: '【星暦神殿】虚空星神クロノ撃破',           check: (s) => !!(s.flags && s.flags.chrono_clear) },
        { cat: 'ex',   pts: 6, label: '【鍛冶神殿】阿修羅鍛冶神ヴルカヌス撃破',   check: (s) => !!(s.flags && s.flags.vulcanus_clear) },
        { cat: 'ex',   pts: 6, label: '【境界聖域】終焉神獣ウロボロス撃破',       check: (s) => !!(s.flags && s.flags.abyss_clear) },
        { cat: 'fin',  pts: 5, label: '【最終章】国王へ報告・噴水広場陥没発生',   check: (s) => !!(s.flags && s.flags.fountain_sinkhole_open) },
        { cat: 'fin',  pts: 3, label: '【最終章】噴水地下『腐蝕の菌糸宝庫』到達', check: (s) => !!(s.visitedMaps && s.visitedMaps.fountain_abyss_vault) },
        { cat: 'fin',  pts: 12,label: '【完全クリア】腐蝕の始祖菌母マザー・キノコ婆撃破', check: (s) => !!(s.flags && s.flags.mother_kinoko_clear) }
    ];

    function calcCompletion(s) {
        if (!s) return { pct: 0, done: 0, total: 100, items: [] };
        let pts = 0;
        const items = COMPLETION_TASKS.map((t) => {
            const ok = !!t.check(s);
            if (ok) pts += t.pts;
            return { cat: t.cat, pts: t.pts, label: t.label, ok };
        });
        return { pct: Math.min(100, pts), done: pts, total: 100, items };
    }

    function syncMeta() {
        if (!state) return;
        try {
            const prev = JSON.parse(localStorage.getItem(DQ_META_KEY) || '{}');
            const mkCleared = !!(prev.motherKinokoDefeated || state.flags.mother_kinoko_clear);
            const meta = {
                maxChapter: Math.max(Number(prev.maxChapter) || 1, state.chapter || 1),
                vargosDefeated: !!(prev.vargosDefeated || state.flags.vargos_defeated),
                motherKinokoDefeated: mkCleared,
                completionPct: Math.max(Number(prev.completionPct) || 0, calcCompletion(state).pct)
            };
            localStorage.setItem(DQ_META_KEY, JSON.stringify(meta));
            if (mkCleared) {
                localStorage.setItem('bab_unlock_mother_kinoko', '1');
                try {
                    const rawMain = localStorage.getItem(MAIN_SAVE_KEY);
                    if (rawMain) {
                        const parsed = JSON.parse(rawMain);
                        if (!parsed.unlocked) parsed.unlocked = {};
                        parsed.unlocked.mother_kinoko = true;
                        localStorage.setItem(MAIN_SAVE_KEY, JSON.stringify(parsed));
                    }
                } catch (_) {}
            }
        } catch (e) {}
    }

    function saveGame(slotKey) {
        if (!state) return;
        const deltaGold = Math.max(0, (state.totalGoldEarned || 0) - (state.syncedBpGold || 0));
        let bpAdded = 0;
        if (deltaGold >= 5) {
            const syncable = Math.floor(deltaGold / 5) * 5;
            bpAdded = syncMainGameBP(syncable, !!state.flags.vargos_defeated);
            state.syncedBpGold = (state.syncedBpGold || 0) + syncable;
        }
        syncMeta();
        try {
            const now = new Date();
            const pad2 = (n) => String(n).padStart(2, '0');
            state.savedAt = `${now.getMonth() + 1}/${now.getDate()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            localStorage.setItem(DQ_SAVE_PREFIX + slotKey, JSON.stringify(state));
        } catch (err) {
            console.warn('[DQ] saveGame failed:', err);
        }
        return bpAdded;
    }

    function loadGame(slotKey) {
        try {
            const raw = localStorage.getItem(DQ_SAVE_PREFIX + slotKey);
            if (!raw) return false;
            const loaded = JSON.parse(raw);
            if (!loaded || !loaded.mapId) return false;
            if (loaded.mapId === 'arcadia_castle') { loaded.mapId = 'arcadia_castle_throne'; loaded.px = 8; loaded.py = 10; }
            if (!ALL_MAPS[loaded.mapId]) { loaded.mapId = 'arcadia_town'; loaded.px = 16; loaded.py = 15; }
            state = loaded;
            ensureExploreStructs();
            const lm = ALL_MAPS[state.mapId];
            initMapNpcRuntime(lm);
        initMapGimmicks(lm);
            // 万が一マップ外や壁の中に保存されていた場合は安全な入口へ自動救出！
            if (lm && (state.px < 0 || state.py < 0 || state.py >= lm.grid.length || state.px >= lm.grid[0].length || isBlocked(lm, state.px, state.py))) {
                const w0 = lm.warps && lm.warps[0];
                if (w0) {
                    state.px = w0.x;
                    state.py = Math.max(1, w0.y - 1);
                    if (isBlocked(lm, state.px, state.py)) { state.px = w0.x; state.py = w0.y; }
                } else {
                    state.mapId = 'arcadia_town'; state.px = 16; state.py = 15;
                    initMapNpcRuntime(ALL_MAPS[state.mapId]);
        initMapGimmicks(ALL_MAPS[state.mapId]);
                }
            }
            revealAroundPlayer(ALL_MAPS[state.mapId], state.px, state.py);
            encounterSteps = 0;
            trail = [{ x: state.px, y: state.py, dir: state.dir }];
            cutscene = null;
            moveState.moving = false;
            isWarping = false;
            mode = 'explore';
            document.getElementById('title-overlay').classList.add('hidden');
            document.getElementById('modal-overlay').classList.add('hidden');
            audio.init();
            audio.playBgm(ALL_MAPS[state.mapId].bgm || 'town');
            refreshFieldHUD();
            return true;
        } catch (e) { return false; }
    }

    // =========================================================================
    // 4. MAP HELPERS & INTERACTION (NPC / COUNTER / FURNITURE / PUSH POTS / CHESTS!)
    // =========================================================================
    function getCurMap() { return state && ALL_MAPS[state.mapId]; }

    function getTileChar(map, x, y) {
        if (!map || y < 0 || y >= map.grid.length || x < 0 || x >= map.grid[0].length) return '#';
        if (map.id === 'arcadia_town' && state && state.flags && state.flags.fountain_sinkhole_open) {
            if (x === 16 && y === 11) return 'S';
            if ((x === 15 || x === 17) && (y === 10 || y === 12)) return '~';
            if ((x === 16 && (y === 10 || y === 12)) || (y === 11 && (x === 15 || x === 17))) return ',';
        }
        // Check pushed pot wall reveals
        if (map.pots) {
            for (let i = 0; i < map.pots.length; i++) {
                const p = map.pots[i];
                if (state.pushedPots[p.id] && p.revealOpenTile && p.revealOpenTile.x === x && p.revealOpenTile.y === y) {
                    return p.revealOpenTile.tile || ':';
                }
            }
        }
        // Check active watergate / bridge levers
        if (map.levers && state && state.activeLevers) {
            for (let i = 0; i < map.levers.length; i++) {
                const lv = map.levers[i];
                if (state.activeLevers[lv.id] && lv.drainTiles) {
                    for (let j = 0; j < lv.drainTiles.length; j++) {
                        const dt = lv.drainTiles[j];
                        if (dt.x === x && dt.y === y) return dt.tile || ':';
                    }
                }
            }
        }
        // ★終焉の境界聖域：星灯ビーコンで実体化した幻影の星橋
        if (map.starBeacons && state && state.litBeacons) {
            for (let i = 0; i < map.starBeacons.length; i++) {
                const bc = map.starBeacons[i];
                if (state.litBeacons[bc.id] && bc.bridgeTiles) {
                    for (let j = 0; j < bc.bridgeTiles.length; j++) {
                        if (bc.bridgeTiles[j].x === x && bc.bridgeTiles[j].y === y) return ':';
                    }
                }
            }
        }
        // ★終焉の境界聖域：次元回転ブリッジ（現在回転角にある浮遊橋タイル）
        if (map.rotBridges) {
            for (let i = 0; i < map.rotBridges.length; i++) {
                const tiles = getRotBridgeTiles(map.rotBridges[i]);
                for (let j = 0; j < tiles.length; j++) {
                    if (tiles[j].x === x && tiles[j].y === y) return ':';
                }
            }
        }
        // Check opened password / puzzle doors
        if (map.doors) {
            for (let i = 0; i < map.doors.length; i++) {
                const d = map.doors[i];
                if (d.x === x && d.y === y && (state.openedDoors[d.id] || (d.autoOpenFlag && state.flags[d.autoOpenFlag]))) return ':';
            }
        }
        return map.grid[y][x];
    }

    function getPotPos(p) {
        if (p.kind === 'push_pot' && state.pushedPots[p.id]) {
            const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[p.pushDir] || [1, 0];
            return { x: p.x + d[0], y: p.y + d[1], pushed: true };
        }
        return { x: p.x, y: p.y, pushed: false };
    }

    function isBlocked(map, x, y) {
        const ch = getTileChar(map, x, y);
        if (SOLID_TILES.has(ch)) return true;
        for (let i = 0; i < npcRuntime.length; i++) {
            const rt = npcRuntime[i];
            if (!isNpcActive(rt.def)) continue;
            if ((rt.x === x && rt.y === y) || (rt.moving && rt.tx === x && rt.ty === y)) return true;
        }
        if (map.chests) {
            for (let i = 0; i < map.chests.length; i++) {
                if (map.chests[i].x === x && map.chests[i].y === y) return true;
            }
        }
        if (map.pots) {
            for (let i = 0; i < map.pots.length; i++) {
                const p = map.pots[i];
                if (p.kind !== 'push_pot' && state.inspectedPots[p.id] && p.breakOnInspect) continue;
                const pos = getPotPos(p);
                if (pos.x === x && pos.y === y) return true;
            }
        }
        if (map.braziers) { for (let i = 0; i < map.braziers.length; i++) { if (map.braziers[i].x === x && map.braziers[i].y === y) return true; } }
        if (map.levers)   { for (let i = 0; i < map.levers.length; i++)   { if (map.levers[i].x === x && map.levers[i].y === y) return true; } }
        if (map.crystals) { for (let i = 0; i < map.crystals.length; i++) { if (map.crystals[i].x === x && map.crystals[i].y === y) return true; } }
        if (map.riddles)      { for (let i = 0; i < map.riddles.length; i++)      { if (map.riddles[i].x === x && map.riddles[i].y === y) return true; } }
        if (map.mirrors)      { for (let i = 0; i < map.mirrors.length; i++)      { if (map.mirrors[i].x === x && map.mirrors[i].y === y) return true; } }
        if (map.laserSources) { for (let i = 0; i < map.laserSources.length; i++) { if (map.laserSources[i].x === x && map.laserSources[i].y === y) return true; } }
        if (map.laserTargets) { for (let i = 0; i < map.laserTargets.length; i++) { if (map.laserTargets[i].x === x && map.laserTargets[i].y === y) return true; } }
        for (let i = 0; i < blockRuntime.length; i++) { if (blockRuntime[i].x === x && blockRuntime[i].y === y) return true; }
        if (map.phaseWalls) {
            const curP = (state && state.astralPhase) || 'emerald';
            for (let i = 0; i < map.phaseWalls.length; i++) {
                const pw = map.phaseWalls[i];
                if (pw.x === x && pw.y === y && pw.color === curP) return true;
            }
        }
        if (map.phaseSwitches)   { for (let i = 0; i < map.phaseSwitches.length; i++)   { if (map.phaseSwitches[i].x === x && map.phaseSwitches[i].y === y) return true; } }
        if (map.gravitySwitches) { for (let i = 0; i < map.gravitySwitches.length; i++) { if (map.gravitySwitches[i].x === x && map.gravitySwitches[i].y === y) return true; } }
        if (map.forgeStations)   { for (let i = 0; i < map.forgeStations.length; i++)   { if (map.forgeStations[i].x === x && map.forgeStations[i].y === y) return true; } }
        if (map.flameJets)       { for (let i = 0; i < map.flameJets.length; i++)       { if (map.flameJets[i].x === x && map.flameJets[i].y === y) return true; } }
        for (let i = 0; i < shieldRuntime.length; i++) { if (shieldRuntime[i].x === x && shieldRuntime[i].y === y) return true; }
        if (map.starBeacons) { for (let i = 0; i < map.starBeacons.length; i++) { if (map.starBeacons[i].x === x && map.starBeacons[i].y === y) return true; } }
        if (map.rotDials)    { for (let i = 0; i < map.rotDials.length; i++)    { if (map.rotDials[i].x === x && map.rotDials[i].y === y) return true; } }
        return false;
    }

    function findWarpAt(map, x, y) {
        if (map.warps) {
            for (let i = 0; i < map.warps.length; i++) {
                const w = map.warps[i];
                if (w.reqFlag && (!state || !state.flags || !state.flags[w.reqFlag])) continue;
                if (w.x === x && w.y === y) return w;
            }
        }
        if (map.pots) {
            for (let i = 0; i < map.pots.length; i++) {
                const p = map.pots[i];
                if (p.kind === 'push_pot' && state.pushedPots[p.id] && p.revealWarp && p.revealWarp.x === x && p.revealWarp.y === y) {
                    return p.revealWarp;
                }
            }
        }
        return null;
    }

    function doWarp(toMapId, tx, ty, dir, bannerText) {
        if (isWarping) return;
        isWarping = true;
        const curtain = document.getElementById('fade-curtain');
        curtain.textContent = bannerText || '';
        curtain.classList.add('show');
        audio.door();
        moveState.moving = false;
        slidingIce = false;
        justWarpedPad = null;
        warpToast.timer = 0;
        barrierShatterFx = null;
        setTimeout(() => {
            cutscene = null;
            moveState.moving = false;
            state.mapId = toMapId;
            state.px = tx; state.py = ty;
            if (dir) state.dir = dir;
            trail = [{ x: tx, y: ty, dir: state.dir }];
            const m = ALL_MAPS[toMapId];
            initMapNpcRuntime(m);
            initMapGimmicks(m);
            revealAroundPlayer(m, tx, ty);
            encounterSteps = 0;
            if (m && m.warpable && !state.visitedTowns.includes(toMapId)) state.visitedTowns.push(toMapId);
            if (m && m.bgm) audio.playBgm(m.bgm);
            saveGame('auto');
            refreshFieldHUD();
            setTimeout(() => {
                curtain.classList.remove('show');
                curtain.textContent = '';
                moveState.moving = false;
                isWarping = false;
                if (m && typeof m.onEnter === 'function') {
                    const autoLines = m.onEnter(state);
                    if (autoLines && autoLines.length > 0) showDialog(autoLines);
                }
            }, 140);
        }, 210);
    }

    function showDialog(lines, onDone) {
        if (!lines || lines.length === 0) { if (onDone) onDone(); return; }
        dialogQueue = lines.slice();
        dialogCallback = onDone || null;
        mode = 'dialog';
        renderNextDialog();
    }


    function startCutscene(steps) {
        document.getElementById('dialog-box').classList.add('hidden');
        const csSkip = document.getElementById('cutscene-skip-btn');
        if (csSkip) csSkip.classList.remove('hidden');
        mode = 'cutscene';
        const prevActors = (cutscene && cutscene.actors) ? cutscene.actors : {};
        const prevHidden = (cutscene && cutscene.hiddenNpcs) ? cutscene.hiddenNpcs : {};
        cutscene = {
            steps: steps.slice(),
            idx: 0,
            cur: null,
            actors: prevActors,
            hiddenNpcs: prevHidden,
            trails: [],
            playerEmote: '',
            playerEmoteTimer: 0,
            shakeTimer: 0,
            shakeMag: 0
        };
    }

    function findCutsceneActor(id) {
        if (!cutscene) return null;
        if (cutscene.actors[id]) return cutscene.actors[id];
        const rt = npcRuntime.find((r) => r.def && r.def.id === id);
        if (rt) {
            // Promote existing NPC into controllable cutscene actor while hiding static duplicate
            cutscene.hiddenNpcs[id] = true;
            cutscene.actors[id] = {
                id, sprite: rt.def.sprite, x: rt.x, y: rt.y, dir: rt.dir || 'down',
                moving: false, emote: '', emoteTimer: 0
            };
            return cutscene.actors[id];
        }
        return null;
    }

    function stepCutscene() {
        if (mode !== 'cutscene' || !cutscene) return;
        // Fade dash afterimage trails
        for (let i = cutscene.trails.length - 1; i >= 0; i--) {
            cutscene.trails[i].life--;
            if (cutscene.trails[i].life <= 0) cutscene.trails.splice(i, 1);
        }
        if (cutscene.shakeTimer > 0) cutscene.shakeTimer--;
        if (cutscene.playerEmoteTimer > 0) { cutscene.playerEmoteTimer--; if (cutscene.playerEmoteTimer <= 0) cutscene.playerEmote = ''; }
        Object.keys(cutscene.actors).forEach((k) => {
            const a = cutscene.actors[k];
            if (a.emoteTimer > 0) { a.emoteTimer--; if (a.emoteTimer <= 0) a.emote = ''; }
        });

        while (!cutscene.cur) {
            if (cutscene.idx >= cutscene.steps.length) {
                const csSkip = document.getElementById('cutscene-skip-btn');
                if (csSkip) csSkip.classList.add('hidden');
                mode = 'dialog';
                renderNextDialog();
                return;
            }
            const st = cutscene.steps[cutscene.idx++];
            if (st.type === 'spawn_actor') {
                cutscene.actors[st.id] = {
                    id: st.id, sprite: st.sprite, x: st.x, y: st.y, dir: st.dir || 'up',
                    moving: false, emote: '', emoteTimer: 0
                };
                if (st.sfx && audio[st.sfx]) audio[st.sfx]();
            } else if (st.type === 'remove_actor') {
                delete cutscene.actors[st.id];
                if (st.sfx && audio[st.sfx]) audio[st.sfx]();
            } else if (st.type === 'face_actor') {
                const a = findCutsceneActor(st.id);
                if (a) a.dir = st.dir || 'down';
            } else if (st.type === 'face_player') {
                state.dir = st.dir || 'down';
            } else if (st.type === 'emote') {
                const a = findCutsceneActor(st.id);
                if (a) { a.emote = st.text || '❗'; a.emoteTimer = st.frames || 28; }
                if (st.sfx && audio[st.sfx]) audio[st.sfx]();
                if (st.wait) cutscene.cur = { type: 'wait', rem: st.wait };
            } else if (st.type === 'player_emote') {
                cutscene.playerEmote = st.text || '❗';
                cutscene.playerEmoteTimer = st.frames || 30;
                if (st.sfx && audio[st.sfx]) audio[st.sfx]();
                if (st.wait) cutscene.cur = { type: 'wait', rem: st.wait };
            } else if (st.type === 'shake') {
                cutscene.shakeTimer = st.frames || 12;
                cutscene.shakeMag = st.mag || 6;
                if (st.sfx && audio[st.sfx]) audio[st.sfx]();
                if (st.wait) cutscene.cur = { type: 'wait', rem: st.wait };
            } else if (st.type === 'sfx') {
                if (st.name && audio[st.name]) audio[st.name]();
            } else if (st.type === 'set_flag') {
                if (state && st.flag) state.flags[st.flag] = (st.val !== undefined ? st.val : true);
            } else if (st.type === 'wait') {
                cutscene.cur = { type: 'wait', rem: st.frames || 20 };
            } else if (st.type === 'move') {
                const a = findCutsceneActor(st.id);
                if (a && st.path && st.path.length > 0) {
                    if (st.dash) audio.dash();
                    cutscene.cur = {
                        type: 'move', actor: a, path: st.path.slice(), pIdx: 0,
                        sx: a.x, sy: a.y, tx: st.path[0][0], ty: st.path[0][1],
                        prog: 0, speed: st.speed || (st.dash ? 0.34 : 0.14), dash: !!st.dash
                    };
                }
            }
        }

        const c = cutscene.cur;
        if (c.type === 'wait') {
            c.rem--;
            if (c.rem <= 0) cutscene.cur = null;
        } else if (c.type === 'move') {
            const a = c.actor;
            const dx = c.tx - c.sx, dy = c.ty - c.sy;
            if (Math.abs(dx) >= Math.abs(dy)) a.dir = dx >= 0 ? 'right' : 'left';
            else a.dir = dy >= 0 ? 'down' : 'up';
            a.moving = true;
            if (c.dash && frameCount % 2 === 0) {
                cutscene.trails.push({ sprite: a.sprite, dir: a.dir, x: a.x, y: a.y, life: 12, maxLife: 12 });
            }
            c.prog += c.speed;
            if (c.prog >= 1) {
                a.x = c.tx; a.y = c.ty;
                c.pIdx++;
                if (c.pIdx >= c.path.length) {
                    a.moving = false;
                    cutscene.cur = null;
                } else {
                    c.sx = a.x; c.sy = a.y;
                    c.tx = c.path[c.pIdx][0]; c.ty = c.path[c.pIdx][1];
                    c.prog = 0;
                }
            } else {
                a.x = c.sx + dx * c.prog;
                a.y = c.sy + dy * c.prog;
            }
        }
    }

    function applyCutsceneFlagsOnly(steps) {
        if (!Array.isArray(steps) || !state) return;
        for (let i = 0; i < steps.length; i++) {
            const st = steps[i];
            if (st && st.type === 'set_flag' && st.flag) {
                state.flags[st.flag] = (st.val !== undefined ? st.val : true);
            }
        }
    }

    function renderNextDialog() {
        // ★スキップ実行中はテキスト行とカットシーン演出だけを安全に早送り（仲間加入・フラグ・バトル開始は確実に実行！）
        if (skippingDialog) {
            while (dialogQueue.length > 0) {
                const peek = dialogQueue[0];
                if (!peek || !peek.action) {
                    dialogQueue.shift();
                    continue;
                }
                if (peek.action === 'cutscene') {
                    dialogQueue.shift();
                    applyCutsceneFlagsOnly(peek.steps);
                    continue;
                }
                break;
            }
        }
        if (dialogQueue.length === 0) {
            skippingDialog = false;
            document.getElementById('dialog-box').classList.add('hidden');
            const dSkip = document.getElementById('dialog-skip-btn');
            if (dSkip) dSkip.classList.add('hidden');
            const csSkip = document.getElementById('cutscene-skip-btn');
            if (csSkip) csSkip.classList.add('hidden');
            const cb = dialogCallback;
            dialogCallback = null;
            if (mode === 'dialog' || mode === 'cutscene') {
                mode = 'explore';
                lockFrontAutoInteract();
            }
            cutscene = null;
            if (state) saveGame('auto');
            refreshFieldHUD();
            if (cb) cb();
            return;
        }
        const entry = dialogQueue.shift();
        if (entry.action && (
            entry.action === 'boss_battle' ||
            entry.action === 'mira_rescue_battle' ||
            entry.action === 'gorosuke_wake_battle' ||
            entry.action === 'gald_rescue_battle' ||
            entry.action === 'pippin_defense_battle' ||
            entry.action === 'open_ship_menu' ||
            entry.action === 'show_ending' ||
            entry.action === 'show_true_ending'
        )) {
            skippingDialog = false;
            const dSkip = document.getElementById('dialog-skip-btn');
            if (dSkip) dSkip.classList.add('hidden');
            const csSkip = document.getElementById('cutscene-skip-btn');
            if (csSkip) csSkip.classList.add('hidden');
        }
        if (entry.action === 'cutscene') {
            startCutscene(entry.steps || []);
            return;
        }
        if (entry.action === 'mira_rescue_battle') {
            document.getElementById('dialog-box').classList.add('hidden');
            const hadMira = state.party.some((h) => h.id === 'mira');
            if (!hadMira) addPartyMember('mira', getScaledJoinLevel(12));
            startBattle(entry.enemies, false, () => {
                if (entry.afterWin) showDialog(entry.afterWin);
            });
            return;
        }
        if (entry.action === 'join_mira') {
            state.flags.mira_met_village = true;
            state.flags.mira_joined = true;
            addPartyMember('mira', getScaledJoinLevel(12));
            addMemo('mira_join', '【仲間加入】黒魔導士『ミラ』がガルドと和解して仲間に！ 2階の氷雪の魔女フリージアを倒そう！');
            audio.secret();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'gorosuke_wake_battle') {
            document.getElementById('dialog-box').classList.add('hidden');
            const hadGoro = state.party.some((h) => h.id === 'gorosuke');
            if (!hadGoro) addPartyMember('gorosuke', getScaledJoinLevel(14));
            startBattle(entry.enemies, false, () => {
                if (entry.afterWin) showDialog(entry.afterWin);
            });
            return;
        }
        if (entry.action === 'join_gorosuke') {
            state.flags.gorosuke_joined = true;
            addPartyMember('gorosuke', getScaledJoinLevel(14));
            addMemo('goro_join', '【全6人勢揃い！】古代ゴーレム『ゴロスケ』が仲間に！ 星屑の塔の最上階を目指そう！');
            audio.secret();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_ch4') {
            state.chapter = Math.max(state.chapter || 1, 5);
            syncMeta();
            addMemo('ch5_start', '【第4章クリア！】『白銀の聖印』を獲得！ 船長バルトの大帆船で南東の『古代遺跡の谷』へ出航しよう！');
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_ch5') {
            state.chapter = Math.max(state.chapter || 1, 6);
            syncMeta();
            addMemo('ch6_ready', '【第5章クリア！】『星屑の聖印』と300年前の真実を知った！ スターライト号で火山大陸『鍛冶里バルカン』へ出航し、星屑の剣を鍛えよう！');
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_ch6_boss') {
            state.flags.ch6_boss_clear = true;
            state.flags.has_star_ore = true;
            addMemo('ch6_ore', '【第6章・火口制覇！】四天王筆頭『炎獄騎士イグニス』を撃破し【星鉄の原石】を獲得！ 鍛冶里バルカンの『大鍛冶師ボルクの工房』へ戻り【星屑の剣】を鍛えてもらおう！');
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'forge_stardust_sword') {
            state.flags.stardust_forged = true;
            state.chapter = Math.max(state.chapter || 1, 7);
            const brv = state.party.find((h) => h.id === 'braver');
            if (brv) {
                if (brv.equip.weapon && brv.equip.weapon !== 'w_stardust') {
                    giveItem(brv.equip.weapon, 1);
                }
                brv.equip.weapon = 'w_stardust';
            } else {
                giveItem('w_stardust', 1);
            }
            syncMeta();
            addMemo('ch7_ready', '【伝説の聖剣完成！】大鍛冶師ボルクの手で【星屑の剣】が誕生!! スターライト号で最北の『漆黒の魔王城』へ出航し、魔王ヴァルゴスと最終決戦だ!!');
            audio.levelUp();
            saveGame('auto');
            refreshFieldHUD();
            renderNextDialog();
            return;
        }
        if (entry.action === 'ceres_final_blessing') {
            state.party.forEach((h) => {
                h.hp = Math.max(h.hp, Math.round(h.maxHp * 0.75));
                h.mp = Math.max(h.mp, Math.round(h.maxMp * 0.65));
                h.poison = false;
            });
            audio.heal();
            refreshFieldHUD();
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_abyss') {
            state.flags.abyss_clear = true;
            addMemo('abyss_ex_clear', '【終焉の境界聖域 完全制覇!!】真の最終存在『終焉の境界神獣 ウロボロス＝オメガ』を撃破し、アルカディアと異世界の境界を永遠に守り抜いた!!');
            syncMeta();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_vulcanus') {
            state.flags.vulcanus_clear = true;
            addMemo('vulcan_ex_clear', '【紅蓮の鍛冶神殿 完全制覇!!】紅蓮の阿修羅鍛冶神『ヴルカヌス＝アシュラ』を撃破し、親父ゴウと亡きカインの誓いを証明した!!');
            syncMeta();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_chrono') {
            state.flags.chrono_clear = true;
            addMemo('astral_ex_clear', '【虚空の星暦神殿 完全制覇!!】虚空星神『クロノ＝エターナル』を撃破し、ゴロスケの心と創世の星暦を証明した!!');
            syncMeta();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_seraphina') {
            state.flags.seraphina_clear = true;
            addMemo('frost_ex_clear', '【零度の蒼鏡宮 完全制覇!!】蒼鏡の戦神『セラフィナ＝アルテマ』を撃破し、300年の孤独と抑止の呪縛を解き放った!!');
            syncMeta();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_anubis_ra') {
            state.flags.anubis_ra_clear = true;
            addMemo('desert_ex_clear', '【滅砂の禁忌迷宮 完全制覇!!】超裏ボス『冥砂の太陽神王 アヌビス・ラー』を撃破し、伝説を超える裏最強装備を獲得した!!');
            syncMeta();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'show_ending') {
            state.flags.vargos_defeated = true;
            state.flags.ch7_boss_clear = true;
            state.chapter = 7;
            addMemo('grand_clear', '【完全制覇!!】真・滅界魔竜ヴァルゴスを撃破し、300年前の悲劇を終わらせた!! 格闘ゲーム本編でも『魔王ヴァルゴス』が解放された!!');
            syncMeta();
            saveGame('auto');
            document.getElementById('dialog-box').classList.add('hidden');
            openEndingOverlay();
            return;
        }
        if (entry.action === 'start_gald_pier_chase') {
            state.flags.gald_pier_event = true;
            addMemo('gald_pier', '【急報】ポルトの東の桟橋に魔物が出現！ ものすごい速さで先に飛び出したガルドを追って、桟橋へ向かおう！');
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'join_gald') {
            state.flags.gald_pier_event = true;
            state.flags.gald_joined = true;
            addPartyMember('gald', getScaledJoinLevel(5));
            addMemo('gald_join', '【仲間加入】元王国騎士『ガルド』が仲間に！ 北東の『水没の古神殿』で魔海将クラーケスを倒そう！');
            audio.secret();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'gald_rescue_battle') {
            document.getElementById('dialog-box').classList.add('hidden');
            // ガルドが仮参戦して一緒に戦う！
            const hadGald = state.party.some((h) => h.id === 'gald');
            if (!hadGald) addPartyMember('gald', getScaledJoinLevel(5));
            startBattle(entry.enemies, false, () => {
                if (entry.afterWin) showDialog(entry.afterWin);
            });
            return;
        }
        if (entry.action === 'join_pippin') {
            state.flags.pippin_chase_start = true;
            state.flags.pippin_joined = true;
            addPartyMember('pippin', getScaledJoinLevel(8));
            addMemo('pippin_join', '【仲間加入】義賊の少年『ピピン』が仲間に！ 北西の『盗賊王のピラミッド』で砂嵐の魔人ザハークを倒そう！');
            audio.secret();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'pippin_defense_battle') {
            document.getElementById('dialog-box').classList.add('hidden');
            const hadPip = state.party.some((h) => h.id === 'pippin');
            if (!hadPip) addPartyMember('pippin', getScaledJoinLevel(8));
            startBattle(entry.enemies, false, () => {
                if (entry.afterWin) showDialog(entry.afterWin);
            });
            return;
        }
        if (entry.action === 'open_ship_menu') {
            document.getElementById('dialog-box').classList.add('hidden');
            openShipTravelModal(entry.fromPort);
            return;
        }
        if (entry.action === 'complete_ch2') {
            state.chapter = Math.max(state.chapter || 1, 3);
            syncMeta();
            addMemo('ch3_start', '【第2章クリア！】『蒼海の聖印』を獲得し、港町ポルトの霧が晴れた！ 桟橋の船長バルトから帆船で『熱砂の砂漠・サハラ』へ出航しよう！');
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'complete_ch3') {
            state.chapter = Math.max(state.chapter || 1, 4);
            syncMeta();
            addMemo('ch4_ready', '【第3章クリア！】『黄砂の聖印』を獲得！ 4人パーティで次期Phase 3（雪山フロスト＆黒魔導士ミラ・古代ゴーレムゴロスケ編）へ備えよう！');
            saveGame('auto');
            renderNextDialog();
            return;
        }
                if (entry.action === 'join_ceres') {
            state.flags.ceres_joined = true;
            const bHero = state.party.find((h) => h.id === 'braver');
            addPartyMember('ceres', getScaledJoinLevel(1));
            if (bHero && !bHero.equip.acc) bHero.equip.acc = 'acc_charm';
            else giveItem('acc_charm', 1);
            addMemo('ceres_join', '【仲間加入】幼馴染の僧侶『セレス』が仲間に！『セレスのお守り』を受け取った！');
            audio.secret();
            saveGame('auto');
            renderNextDialog();
            return;
        }
        if (entry.action === 'open_fountain_sinkhole') {
            state.flags.fountain_sinkhole_open = true;
            addMemo('fountain_sinkhole', '【緊急異変!!】王への報告直後に大地震が発生し、王都アルカディアの噴水広場一帯が陥没!! 地下に巨大な宝物迷宮が出現した！');
            syncMeta();
            saveGame('auto');
            refreshFieldHUD();
            renderNextDialog();
            return;
        }
        if (entry.action === 'true_final_blessing') {
            state.party.forEach((h) => { h.hp = h.maxHp; h.mp = h.maxMp; h.poison = false; });
            audio.heal();
            refreshFieldHUD();
            renderNextDialog();
            return;
        }
        if (entry.action === 'show_true_ending') {
            state.flags.mother_kinoko_clear = true;
            addMemo('true_grand_clear', '【100% 完全クリア達成!!】噴水地下迷宮の親玉『腐蝕の始祖菌母 マザー・キノコ婆』を撃破し、真・最終エンディングに到達!!');
            syncMeta();
            saveGame('auto');
            refreshFieldHUD();
            document.getElementById('dialog-box').classList.add('hidden');
            openTrueEndingOverlay();
            return;
        }
        if (entry.action === 'boss_battle') {
            document.getElementById('dialog-box').classList.add('hidden');
            const eList = Array.isArray(entry.enemies) && entry.enemies.length ? entry.enemies : [entry.enemyId];
            startBattle(eList, true, () => {
                if (entry.onWinFlag) state.flags[entry.onWinFlag] = true;
                syncMeta();
                saveGame('auto');
                refreshFieldHUD();
                if (entry.afterWin) showDialog(entry.afterWin);
            });
            return;
        }
        const box = document.getElementById('dialog-box');
        const face = document.getElementById('dialog-face');
        const spk = document.getElementById('dialog-speaker');
        const txt = document.getElementById('dialog-text');
        box.classList.remove('hidden');
        const dSkipBtn = document.getElementById('dialog-skip-btn');
        if (dSkipBtn) dSkipBtn.classList.toggle('hidden', dialogQueue.length === 0);
        spk.textContent = entry.name || '';
        txt.textContent = entry.text || '';
        const faceData = window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces;
        const bossData = window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.bosses;
        const faceSrc = entry.sp && ((faceData && faceData[entry.sp]) || (bossData && bossData[entry.sp]));
        if (faceSrc) {
            face.src = faceSrc;
            face.classList.remove('hidden');
        } else {
            face.classList.add('hidden');
        }
        audio.blip();
    }

    function openSignChoice(sg) {
        activeSign = sg;
        mode = 'sign_choice';
        audio.blip();
        document.getElementById('sign-choice-title').textContent = sg.title || '🪧 看板';
        document.getElementById('sign-choice-msg').textContent = sg.prompt || '看板に文字や絵が書かれている……よく見てみますか？';
        const btn = document.getElementById('btn-sign-view');
        if (btn) btn.textContent = sg.viewLabel || '📋 看板を見る';
        document.getElementById('sign-choice-overlay').classList.remove('hidden');
    }

    function openSignCloseup() {
        if (!activeSign || !activeSign.poster) return;
        const p = activeSign.poster;
        mode = 'sign_closeup';
        audio.confirm();
        document.getElementById('sign-choice-overlay').classList.add('hidden');
        const fullWrap = document.getElementById('poster-full-img-wrap');
        const fullImg = document.getElementById('poster-full-img');
        const paperEl = document.querySelector('#sign-closeup-overlay .poster-paper');
        const fullSrc = p.fullPosterKey && ((window.DQ_EXTRA_POSTERS && window.DQ_EXTRA_POSTERS[p.fullPosterKey]) || (CORE.POSTER_IMAGES && CORE.POSTER_IMAGES[p.fullPosterKey]));
        if (fullSrc && fullWrap && fullImg && paperEl) {
            fullImg.src = fullSrc;
            fullWrap.style.display = 'flex';
            paperEl.style.display = 'none';
        } else {
            if (fullWrap) fullWrap.style.display = 'none';
            if (paperEl) paperEl.style.display = '';
            document.getElementById('poster-badge').textContent = p.badge || '🪧 掲示板';
            document.getElementById('poster-headline').textContent = p.headline || activeSign.title || '看板';
            document.getElementById('poster-body').textContent = p.body || activeSign.text || '';
            document.getElementById('poster-footer').textContent = p.footer || '';
            const pWrap = document.getElementById('poster-portrait-wrap');
            const pImg = document.getElementById('poster-portrait-img');
            const pCap = document.getElementById('poster-portrait-cap');
            const imgSrc = p.portraitKey && ((CORE.POSTER_IMAGES && CORE.POSTER_IMAGES[p.portraitKey]) || (window.DQ_EXTRA_POSTERS && window.DQ_EXTRA_POSTERS[p.portraitKey]));
            if (imgSrc) {
                pImg.src = imgSrc;
                pCap.textContent = p.portraitCaption || '似顔絵';
                pWrap.style.display = 'flex';
            } else {
                pWrap.style.display = 'none';
            }
        }
        document.getElementById('sign-closeup-overlay').classList.remove('hidden');
    }

    function closeSignView() {
        activeSign = null;
        document.getElementById('sign-choice-overlay').classList.add('hidden');
        document.getElementById('sign-closeup-overlay').classList.add('hidden');
        if (mode === 'sign_choice' || mode === 'sign_closeup') {
            audio.cancel();
            mode = 'explore';
            lockFrontAutoInteract();
        }
    }

    // ★「調べる・話す」長押しダッシュ中にぶつかったとき、自動調べ対象があるか判定（空の宝箱・空ツボ・壁には無反応！）
    function hasAutoInteractableAt(map, fx, fy) {
        if (!map || !state) return false;
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.dir] || [0, 1];
        // 1. 未開封の宝箱
        if (map.chests && map.chests.some((ch) => ch.x === fx && ch.y === fy && !state.openedChests[ch.id])) return true;
        // 2. 未調査のツボ・タル・未押しの隠しツボ
        if (map.pots && map.pots.some((p) => {
            const pos = getPotPos(p);
            if (pos.x !== fx || pos.y !== fy) return false;
            return p.kind === 'push_pot' ? !state.pushedPots[p.id] : !state.inspectedPots[p.id];
        })) return true;
        // 3. 未調査のアイテム入り家具（タンス等）
        if (map.furniture && map.furniture.some((fn) => fn.x === fx && fn.y === fy && fn.item && fn.id && !state.inspectedPots[fn.id])) return true;
        // 4. 癒やしの泉
        if (getTileChar(map, fx, fy) === 'o') return true;
        // 5. 未解放の石扉・各種ダンジョンギミック
        if (map.doors && map.doors.some((dr) => dr.x === fx && dr.y === fy && !state.openedDoors[dr.id] && !(dr.autoOpenFlag && state.flags[dr.autoOpenFlag]))) return true;
        if (map.bells && map.bells.some((bl) => bl.x === fx && bl.y === fy && !state.flags[bl.flagKey || 'temple_bells_solved'])) return true;
        if (map.braziers && map.braziers.some((bz) => bz.x === fx && bz.y === fy && !state.flags[bz.flagKey || 'cave_braziers_solved'])) return true;
        if (map.levers && map.levers.some((lv) => lv.x === fx && lv.y === fy && (lv.toggleFlag || !state.activeLevers[lv.id]))) return true;
        if (map.crystals && map.crystals.some((cr) => cr.x === fx && cr.y === fy && !state.flags[cr.flagKey] && !state.activeCrystals[cr.id])) return true;
        if (map.riddles && map.riddles.some((rd) => rd.x === fx && rd.y === fy && !state.solvedRiddles[rd.group])) return true;
        if (map.starBeacons && map.starBeacons.some((bc) => bc.x === fx && bc.y === fy && !state.litBeacons[bc.id])) return true;
        if (map.rotDials && map.rotDials.some((dl) => dl.x === fx && dl.y === fy)) return true;
        if (map.forgeStations && map.forgeStations.some((fs) => fs.x === fx && fs.y === fy && !state.flags.ve2_forge_solved)) return true;
        if (map.phaseSwitches && map.phaseSwitches.some((sw) => sw.x === fx && sw.y === fy)) return true;
        if (map.gravitySwitches && map.gravitySwitches.some((sw) => sw.x === fx && sw.y === fy)) return true;
        if (map.mirrors && map.mirrors.some((mr) => mr.x === fx && mr.y === fy)) return true;
        // 6. 看板・古井戸
        if (map.signs && map.signs.some((sg) => sg.x === fx && sg.y === fy)) return true;
        // 7. NPC（正面またはカウンター越し）
        const hasNpcAt = (nx, ny) => npcRuntime.some((rt) => isNpcActive(rt.def) && ((rt.x === nx && rt.y === ny) || (rt.moving && rt.tx === nx && rt.ty === ny)));
        if (hasNpcAt(fx, fy)) return true;
        if (getTileChar(map, fx, fy) === 'C') {
            if (hasNpcAt(fx + d[0], fy + d[1]) || hasNpcAt(fx + d[0] - 1, fy + d[1]) || hasNpcAt(fx + d[0] + 1, fy + d[1])) return true;
        }
        return false;
    }

    function interactFront() {
        if (mode === 'sign_choice') { openSignCloseup(); return; }
        if (mode === 'sign_closeup') { closeSignView(); return; }
        if (mode === 'dialog') { renderNextDialog(); return; }
        if (isWarping || mode !== 'explore' || moveState.moving) return;
        const map = getCurMap();
        if (!map) return;
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.dir] || [0, 1];
        const fx = state.px + d[0], fy = state.py + d[1];

        // 1. Check NPC right in front OR across a counter ('C')!
        const checkNpcAt = (nx, ny) => {
            for (let i = 0; i < npcRuntime.length; i++) {
                const rt = npcRuntime[i];
                if (!isNpcActive(rt.def)) continue;
                if ((rt.x === nx && rt.y === ny) || (rt.moving && rt.tx === nx && rt.ty === ny)) return rt;
            }
            return null;
        };
        let npcRt = checkNpcAt(fx, fy);
        if (!npcRt && getTileChar(map, fx, fy) === 'C') {
            npcRt = checkNpcAt(fx + d[0], fy + d[1])
                || checkNpcAt(fx + d[0] - 1, fy + d[1])
                || checkNpcAt(fx + d[0] + 1, fy + d[1]);
        }
        if (npcRt) {
            // 話しかけたら立ち止まってプレイヤーの方を向く！
            const oppDir = { up: 'down', down: 'up', left: 'right', right: 'left' }[state.dir] || 'down';
            npcRt.dir = oppDir;
            npcRt.waitTimer = 110;
            const npc = npcRt.def;
            if (npc.service) { openService(npc); return; }
            if (typeof npc.talk === 'function') { showDialog(npc.talk(state)); return; }
        }

        // 2. Check Password Doors ('G')
        if (map.doors) {
            for (let i = 0; i < map.doors.length; i++) {
                const dr = map.doors[i];
                if (dr.x === fx && dr.y === fy && !state.openedDoors[dr.id] && !(dr.autoOpenFlag && state.flags[dr.autoOpenFlag])) {
                    if (state.flags[dr.reqFlag]) {
                        state.openedDoors[dr.id] = true;
                        audio.secret();
                        showDialog([{ sp: 'braver', name: 'ブレイバー', text: dr.openMsg }]);
                    } else {
                        audio.cancel();
                        showDialog([{ sp: null, name: '石扉', text: dr.lockedMsg }]);
                    }
                    return;
                }
            }
        }

        // 2B. Check Resonance Bells ('N') in Sunken Temple!
        if (map.bells) {
            for (let i = 0; i < map.bells.length; i++) {
                const bl = map.bells[i];
                if (bl.x === fx && bl.y === fy) {
                    const fKey = bl.flagKey || 'temple_bells_solved';
                    const dId  = bl.doorId  || 'temple_water_gate';
                    const pKey = bl.progKey || 'bell_progress';
                    if (state.flags[fKey]) {
                        audio.heal();
                        showDialog([{ sp: null, name: bl.name, text: '美しい共鳴音が響き渡った。封印はすでに解かれている！' }]);
                        return;
                    }
                    const prog = Number(state.flags[pKey]) || 0;
                    if (bl.stepIdx === prog) {
                        state.flags[pKey] = prog + 1;
                        audio.secret();
                        if (prog + 1 >= 3) {
                            state.flags[fKey] = true;
                            state.openedDoors[dId] = true;
                            showDialog([
                                { sp: null, name: bl.name, text: '共鳴音が一つに重なり合い、まばゆい光が放たれた!!' },
                                { sp: 'braver', name: 'ブレイバー', text: 'ゴゴゴゴッ!! 北の封印が開いたぞ!! 奥へ進もう!!' }
                            ]);
                        } else {
                            showDialog([{ sp: null, name: bl.name, text: `澄んだ共鳴音が響いた！（${prog + 1}つ目成功！）` }]);
                        }
                    } else {
                        state.flags[pKey] = 0;
                        audio.cancel();
                        showDialog([{ sp: null, name: bl.name, text: 'ガラン……光が消えてしまった。順番が違うようだ（最初からやり直そう）。' }]);
                    }
                    return;
                }
            }
        }

                // 3. Check Treasure Chests (including Mimic surprise!)
        if (map.chests) {
            for (let i = 0; i < map.chests.length; i++) {
                const ch = map.chests[i];
                if (ch.x === fx && ch.y === fy) {
                    if (state.openedChests[ch.id]) {
                        showDialog([{ sp: null, name: '宝箱', text: '宝箱は空っぽだ。' }]);
                    } else if (ch.reqFlag && !state.flags[ch.reqFlag]) {
                        audio.cancel();
                        showDialog([{ sp: null, name: '封印された宝箱', text: ch.lockedMsg || '強力な魔力の封印がかかっていて開けられない！' }]);
                    } else if (ch.mimic) {
                        state.openedChests[ch.id] = true;
                        audio.encounter();
                        showDialog([{ sp: null, name: '宝箱', text: ch.msg }], () => {
                            startBattle(['mimic'], false);
                        });
                    } else {
                        state.openedChests[ch.id] = true;
                        audio.chest();
                        if (ch.item) giveItem(ch.item, 1);
                        if (ch.gold) { state.gold += ch.gold; state.totalGoldEarned += ch.gold; }
                        if (ch.medal) state.medals += ch.medal;
                        showDialog([{ sp: null, name: '宝箱', text: ch.msg }]);
                    }
                    return;
                }
            }
        }

        // 4. Check Pots & Barrels (including PUSHABLE POTS revealing Hidden Staircases!)
        if (map.pots) {
            for (let i = 0; i < map.pots.length; i++) {
                const p = map.pots[i];
                const pos = getPotPos(p);
                if (pos.x === fx && pos.y === fy) {
                    if (p.kind === 'push_pot') {
                        if (!state.pushedPots[p.id]) {
                            state.pushedPots[p.id] = true;
                            audio.potPush();
                            setTimeout(() => audio.secret(), 180);
                            showDialog([{ sp: 'braver', name: 'ブレイバー', text: p.msg }]);
                        } else {
                            showDialog([{ sp: null, name: 'ツボ', text: 'さっき押して動かしたツボだ。' }]);
                        }
                    } else {
                        if (state.inspectedPots[p.id]) {
                            showDialog([{ sp: null, name: p.kind === 'barrel' ? 'タル' : 'ツボ', text: '中はもう空っぽだ。' }]);
                        } else {
                            state.inspectedPots[p.id] = true;
                            audio.chest();
                            if (p.item) giveItem(p.item, 1);
                            if (p.gold) { state.gold += p.gold; state.totalGoldEarned += p.gold; }
                            if (p.medal) state.medals += p.medal;
                            showDialog([{ sp: null, name: p.kind === 'barrel' ? 'タル' : 'ツボ', text: p.msg }]);
                        }
                    }
                    return;
                }
            }
        }

        // 5. Check Furniture (タンス / 本棚 / 暖炉 / ベッド / テーブル)
        if (map.furniture) {
            for (let i = 0; i < map.furniture.length; i++) {
                const fn = map.furniture[i];
                if (fn.x === fx && fn.y === fy) {
                    if (fn.item && fn.id) {
                        if (state.inspectedPots[fn.id]) {
                            showDialog([{ sp: null, name: 'タンス', text: 'タンスの中はもう空っぽだ。' }]);
                        } else {
                            state.inspectedPots[fn.id] = true;
                            audio.chest();
                            giveItem(fn.item, 1);
                            showDialog([{ sp: null, name: 'タンス', text: fn.msg }]);
                        }
                    } else {
                        showDialog([{ sp: null, name: '調べる', text: fn.msg }]);
                    }
                    return;
                }
            }
        }

        // 5B. Check Healing Spring ('o')
        if (getTileChar(map, fx, fy) === 'o') {
            audio.heal();
            state.party.forEach((h) => { h.hp = h.maxHp; h.mp = h.maxMp; h.poison = false; });
            refreshFieldHUD();
            showDialog([{ sp: 'ceres', name: '癒やしの泉', text: '✨ 清らかな泉の水を飲んだ！ パーティ全員のHP・MPが全快し、毒も癒やされた!!' }]);
            return;
        }

        // 5C. Check Ancient Braziers (燭台点火パズル)
        if (map.braziers) {
            for (let i = 0; i < map.braziers.length; i++) {
                const bz = map.braziers[i];
                if (bz.x === fx && bz.y === fy) {
                    const fKey = bz.flagKey || 'cave_braziers_solved';
                    const pKey = bz.progKey || 'brazier_prog';
                    const dId  = bz.doorId;
                    if (state.flags[fKey]) {
                        audio.heal();
                        showDialog([{ sp: null, name: bz.name, text: '聖なる炎が力強く燃え続けている。封印はすでに解かれている！' }]);
                        return;
                    }
                    const prog = Number(state.flags[pKey]) || 0;
                    if (bz.stepIdx === prog) {
                        state.flags[pKey] = prog + 1;
                        state.litBraziers[bz.id] = true;
                        audio.secret();
                        const total = map.braziers.filter((b) => (b.flagKey || 'cave_braziers_solved') === fKey).length;
                        if (prog + 1 >= total) {
                            state.flags[fKey] = true;
                            if (dId) state.openedDoors[dId] = true;
                            showDialog([
                                { sp: null, name: bz.name, text: `🔥 ${bz.name}に聖なる炎が灯った!! 全ての燭台が共鳴した!!` },
                                { sp: 'braver', name: 'ブレイバー', text: 'ゴゴゴゴッ!! 北の封印石扉が開いたぞ!! 奥へ進もう!!' }
                            ]);
                        } else {
                            showDialog([{ sp: null, name: bz.name, text: `🔥 ${bz.name}に炎が灯った！（${prog + 1}/${total}つ目 成功！）` }]);
                        }
                    } else {
                        state.flags[pKey] = 0;
                        map.braziers.forEach((b) => { if ((b.flagKey || 'cave_braziers_solved') === fKey) delete state.litBraziers[b.id]; });
                        audio.cancel();
                        showDialog([{ sp: null, name: bz.name, text: 'シュン……全ての燭台の炎が消えてしまった。点火する順番が違うようだ！（石碑のヒントを確認しよう）' }]);
                    }
                    return;
                }
            }
        }

        // 5D. Check Floodgate / Mechanism / Phase-Toggle Levers
        if (map.levers) {
            for (let i = 0; i < map.levers.length; i++) {
                const lv = map.levers[i];
                if (lv.x === fx && lv.y === fy) {
                    if (lv.toggleFlag) {
                        const nextVal = !state.flags[lv.toggleFlag];
                        state.flags[lv.toggleFlag] = nextVal;
                        audio.magic();
                        setTimeout(() => audio.secret(), 140);
                        const txt = nextVal
                            ? (lv.onMsg || '🔴 星盤が反転した！ 迷宮のワープが【紅の星位（裏）】に切り替わった!!')
                            : (lv.offMsg || '🔵 星盤が反転した！ 迷宮のワープが【蒼の星位（表）】に戻った!!');
                        showDialog([{ sp: null, name: lv.name || '星盤スイッチ', text: txt }]);
                    } else if (state.activeLevers[lv.id]) {
                        showDialog([{ sp: null, name: lv.name || 'レバー', text: lv.alreadyMsg || 'このレバーはすでに引き倒されている！' }]);
                    } else {
                        state.activeLevers[lv.id] = true;
                        if (lv.flagKey) state.flags[lv.flagKey] = true;
                        if (lv.openDoorId) state.openedDoors[lv.openDoorId] = true;
                        audio.potPush();
                        setTimeout(() => audio.secret(), 180);
                        showDialog([{ sp: 'braver', name: lv.name || '水門レバー', text: lv.msg }]);
                    }
                    return;
                }
            }
        }

        // 5E. Check Elemental Crystals (順不同モード ＆ 順番指定 orderIdx モード両対応!)
        if (map.crystals) {
            for (let i = 0; i < map.crystals.length; i++) {
                const cr = map.crystals[i];
                if (cr.x === fx && cr.y === fy) {
                    const group = map.crystals.filter((c) => c.flagKey === cr.flagKey);
                    if (state.flags[cr.flagKey] || state.activeCrystals[cr.id]) {
                        audio.magic();
                        showDialog([{ sp: null, name: cr.name, text: cr.alreadyMsg || 'すでに共鳴し、まばゆい光を放っている！' }]);
                        return;
                    }
                    if (typeof cr.orderIdx === 'number') {
                        const curDone = group.filter((c) => state.activeCrystals[c.id]).length;
                        if (cr.orderIdx !== curDone) {
                            group.forEach((c) => { delete state.activeCrystals[c.id]; });
                            audio.cancel();
                            showDialog([{
                                sp: null, name: cr.name,
                                text: cr.wrongMsg || `ガラン……共鳴の順番が違うようだ！ すべての星結晶の光が消えてしまった。（現在 ${curDone + 1} 番目に灯す結晶ではない！ 入口の石碑の順番を確認しよう）`
                            }]);
                            return;
                        }
                    }
                    state.activeCrystals[cr.id] = true;
                    const doneCount = group.filter((c) => state.activeCrystals[c.id]).length;
                    audio.secret();
                    if (doneCount >= group.length) {
                        if (cr.flagKey) state.flags[cr.flagKey] = true;
                        if (cr.doorId) state.openedDoors[cr.doorId] = true;
                        // ★結界破壊エフェクト発動（map.barrier 連動！）
                        if (map.barrier && map.barrier.flagKey === cr.flagKey) {
                            const bcx = (map.barrier.bossX + 0.5) * TILE;
                            const bcy = (map.barrier.bossY + 0.85) * TILE;
                            const shards = [];
                            for (let si = 0; si < 28; si++) {
                                const ang = (Math.PI * 2 * si) / 28 + (Math.random() - 0.5) * 0.25;
                                const spd = 2.6 + Math.random() * 4.8;
                                shards.push({
                                    x: bcx, y: bcy,
                                    vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.8,
                                    sz: 4 + Math.random() * 6,
                                    rot: Math.random() * Math.PI,
                                    vrot: (Math.random() - 0.5) * 0.3,
                                    col: si % 3 === 0 ? '#38bdf8' : (si % 3 === 1 ? '#e879f9' : '#fef08a')
                                });
                            }
                            barrierShatterFx = { cx: bcx, cy: bcy, timer: 54, maxTimer: 54, shards };
                            audio.crit();
                            setTimeout(() => audio.secret(), 180);
                        }
                        if (Array.isArray(cr.completeDialog) && cr.completeDialog.length) {
                            showDialog(cr.completeDialog);
                        } else {
                            showDialog([
                                { sp: null, name: cr.name, text: cr.msg },
                                { sp: 'braver', name: 'ブレイバー', text: cr.completeMsg || `✨ 全ての結晶（${doneCount}/${group.length}）が共鳴し、封印の扉が開かれた!!` }
                            ]);
                        }
                    } else {
                        const partTxt = cr.halfMsg || `${cr.msg}（${doneCount}/${group.length} 成功！ 残り ${group.length - doneCount} つ！）`;
                        showDialog([{ sp: null, name: cr.name, text: partTxt }]);
                    }
                    return;
                }
            }
        }

        // 5F. Check Sphinx / Statue Riddles
        if (map.riddles) {
            for (let i = 0; i < map.riddles.length; i++) {
                const rd = map.riddles[i];
                if (rd.x === fx && rd.y === fy) {
                    if (state.solvedRiddles[rd.group]) {
                        showDialog([{ sp: null, name: rd.name, text: '静かに佇んでいる。試練はすでに突破した！' }]);
                        return;
                    }
                    if (rd.correct) {
                        state.solvedRiddles[rd.group] = true;
                        if (rd.flagKey) state.flags[rd.flagKey] = true;
                        if (rd.doorId) state.openedDoors[rd.doorId] = true;
                        audio.secret();
                        showDialog([
                            { sp: null, name: rd.name, text: rd.winMsg || '『見事ナリ……真実ヲ見抜イタ者ヨ、王ノ宝物庫ヲ開コウ……』' },
                            { sp: 'braver', name: 'ブレイバー', text: 'ゴゴゴゴッ!! 西の宝物庫の封印扉が開いたぞ!!' }
                        ]);
                    } else {
                        audio.encounter();
                        showDialog([{ sp: null, name: rd.name, text: rd.failMsg || '『不正解ダ……愚カ者ニハ罰ヲ与エヨウ!!』 像から番人が飛び出した!!' }], () => {
                            startBattle(rd.ambush || ['mummy', 'scorpion'], false);
                        });
                    }
                    return;
                }
            }
        }

        // 5J. Check Star Beacons (暗闇照らし＆幻影星橋) & Dimension Rotation Dials (次元回転ブリッジ)
        if (map.starBeacons) {
            const bc = map.starBeacons.find((b) => b.x === fx && b.y === fy);
            if (bc) {
                if (state.litBeacons[bc.id]) {
                    showDialog([{ sp: null, name: bc.name || '星灯ビーコン', text: '澄み渡る星光を放ち、闇に隠れていた幻影の星橋を照らし出している！' }]);
                } else {
                    state.litBeacons[bc.id] = true;
                    audio.secret();
                    audio.light();
                    showDialog([{ sp: null, name: bc.name || '星灯ビーコン', text: bc.lightMsg || '✨ 星灯ビーコンに火が灯った!! 闇が晴れ、隠されていた【幻影の星橋】が実体化した!!' }]);
                }
                return;
            }
        }
        if (map.rotDials) {
            const dl = map.rotDials.find((d) => d.x === fx && d.y === fy);
            if (dl) {
                const rb = (map.rotBridges || []).find((b) => b.id === dl.bridgeId);
                if (rb) {
                    const curR = typeof state.rotStates[rb.id] === 'number' ? state.rotStates[rb.id] : (rb.initRot || 0);
                    state.rotStates[rb.id] = (curR + 1) % 4;
                    audio.potPush();
                    audio.magic();
                    warpToast = { text: `🔄 ${dl.name || '次元ダイヤル'}を90°回転させた！ 浮遊橋の向きが変わった！`, timer: 72, isRed: false };
                }
                return;
            }
        }

        // 5I. Check Star-Iron Forge Stations (溶鉱炉 ➔ 神の金床 ➔ 聖水冷却槽の3工程鍛造!)
        if (map.forgeStations) {
            const fs = map.forgeStations.find((f) => f.x === fx && f.y === fy);
            if (fs) {
                const needWedges = fs.needWedges || 3;
                if (state.flags.ve2_forge_solved) {
                    showDialog([{ sp: null, name: fs.name, text: '3本の星鉄の楔はすでに完成し、封印の扉は開かれている！' }]);
                    return;
                }
                if (fs.kind === 'furnace') {
                    forgeCarry = { stage: 'molten', heat: fs.maxHeat || 26, maxHeat: fs.maxHeat || 26 };
                    audio.fire();
                    warpToast = { text: `🔥 赤熱の星鉄を取り出した！（残り温度 ${forgeCarry.heat}歩）金床へ運べ！`, timer: 84, isRed: false };
                    return;
                }
                if (fs.kind === 'anvil') {
                    if (!forgeCarry) {
                        audio.cancel();
                        showDialog([{ sp: null, name: fs.name, text: '神の金床だ……まずは『原初の溶鉱炉』から真っ赤に燃える星鉄を取り出して運んでこよう！' }]);
                    } else if (forgeCarry.stage === 'molten') {
                        forgeCarry.stage = 'forged';
                        forgeCarry.heat = Math.min(forgeCarry.maxHeat, forgeCarry.heat + (fs.bonusHeat || 14));
                        audio.crit();
                        warpToast = { text: `🔨 カンッ!! 星鉄を楔に打ち鍛えた！（残り温度 ${forgeCarry.heat}歩）冷却槽へ急げ！`, timer: 86, isRed: false };
                    } else {
                        showDialog([{ sp: null, name: fs.name, text: 'すでに打ち鍛え終わっている！ 冷める前に『聖水の冷却槽』で焼き入れしよう！' }]);
                    }
                    return;
                }
                if (fs.kind === 'quench') {
                    if (!forgeCarry) {
                        audio.cancel();
                        showDialog([{ sp: null, name: fs.name, text: '聖水の冷却槽だ……溶鉱炉で星鉄を取り、神の金床で打ち鍛えてからここへ運び込もう！' }]);
                    } else if (forgeCarry.stage === 'molten') {
                        audio.cancel();
                        showDialog([{ sp: null, name: fs.name, text: 'まだ打ち鍛えていない星鉄塊だ！ 先に『神の金床』で鍛えてから焼き入れしよう！' }]);
                    } else if (forgeCarry.stage === 'forged') {
                        forgeCarry = null;
                        state.forgedWedges = (state.forgedWedges || 0) + 1;
                        audio.secret();
                        if (state.forgedWedges >= needWedges) {
                            state.flags.ve2_forge_solved = true;
                            if (map.doors) map.doors.forEach((d) => { if (d.reqFlag === 've2_forge_solved' || d.autoOpenFlag === 've2_forge_solved') state.openedDoors[d.id] = true; });
                            showDialog([{ sp: null, name: '星鉄鍛造完了!!', text: '✨ ジュワァァァ!! 3本目の【星鉄の楔】が完璧に焼き上がった!! 3階への封印扉と北西宝物庫が一斉に開かれた!!' }]);
                        } else {
                            showDialog([{ sp: null, name: '聖水の冷却槽', text: `✨ ジュワァァ!! 星鉄の楔を鍛造完了!!（完成：${state.forgedWedges} / ${needWedges} 本）` }]);
                        }
                    }
                    return;
                }
            }
        }

        // 5H. Check Phase Switches (翡翠⇄深紅 位相切替) & Gravity Inverter (星流ベルト反転)
        if (map.phaseSwitches) {
            const sw = map.phaseSwitches.find((s) => s.x === fx && s.y === fy);
            if (sw) {
                state.astralPhase = (state.astralPhase === 'crimson') ? 'emerald' : 'crimson';
                audio.magic();
                audio.secret();
                warpToast = state.astralPhase === 'emerald'
                    ? { text: '🟢 位相切替：翡翠の壁が実体化 ／ 深紅の壁が透過！', timer: 84, isRed: false }
                    : { text: '🔴 位相切替：深紅の壁が実体化 ／ 翡翠の壁が透過！', timer: 84, isRed: true };
                return;
            }
        }
        if (map.gravitySwitches) {
            const gsw = map.gravitySwitches.find((s) => s.x === fx && s.y === fy);
            if (gsw) {
                gravityInverted = !gravityInverted;
                audio.secret();
                warpToast = gravityInverted
                    ? { text: '🔄 重力反転ON!! すべての星流ベルトが逆流した！', timer: 86, isRed: true }
                    : { text: '🔄 重力正常化!! すべての星流ベルトが元の向きへ戻った！', timer: 86, isRed: false };
                return;
            }
        }

        // 5G. Check Rotating Ice Mirrors (リアルタイム光線反射パズル!)
        if (map.mirrors) {
            for (let i = 0; i < map.mirrors.length; i++) {
                const mr = map.mirrors[i];
                if (mr.x === fx && mr.y === fy) {
                    const curO = getMirrorOrient(mr);
                    state.mirrorStates[mr.id] = (curO === '/') ? '\\' : '/';
                    audio.blip();
                    checkLaserTargets(map);
                    return;
                }
            }
        }
        if (map.laserSources && map.laserSources.find((s) => s.x === fx && s.y === fy)) {
            audio.magic();
            showDialog([{ sp: null, name: 'オーロラ光線発射台', text: '澄み渡るオーロラの光線が放たれている……氷の鏡を回して受光プリズムへ導こう！' }]);
            return;
        }
        if (map.laserTargets) {
            const tg = map.laserTargets.find((t) => t.x === fx && t.y === fy);
            if (tg) {
                audio.magic();
                const solved = !!(tg.flagKey && state.flags[tg.flagKey]);
                showDialog([{ sp: null, name: tg.name || '受光プリズム', text: solved ? 'オーロラ光線を受け止め、まばゆく輝いている！' : '氷に閉ざされた受光プリズムだ……オーロラの光線を当てれば溶けそうだ！' }]);
                return;
            }
        }

        // 6. Check Signs & Wells
        if (map.signs) {
            for (let i = 0; i < map.signs.length; i++) {
                const sg = map.signs[i];
                if (sg.x === fx && sg.y === fy) {
                    if (sg.kind === 'well') {
                        showDialog([{ sp: 'braver', name: 'ブレイバー', text: sg.text }], () => {
                            doWarp(sg.to, sg.tx, sg.ty, 'up', '王都・古井戸の底');
                        });
                    } else if (sg.resetTwin && map.mirrorTwin) {
                        twinState = { x: map.mirrorTwin.startX, y: map.mirrorTwin.startY, dir: 'up' };
                        audio.blip();
                        showDialog([
                            { sp: null, name: sg.title || '鏡界の石碑', text: sg.text },
                            { sp: null, name: 'システム', text: '🔄 対岸の『鏡写しの影』が初期位置へ戻った！' }
                        ]);
                    } else if (sg.resetBlocks && map.pushBlocks) {
                        const fks = Array.from(new Set((map.blockTargets || []).map((t) => t.flagKey).filter(Boolean)));
                        if (fks.length > 0 && fks.every((fk) => state.flags[fk])) {
                            showDialog([{ sp: null, name: sg.title || '石碑', text: '氷塊の仕掛けはすでに解かれている！' }]);
                        } else {
                            blockRuntime = map.pushBlocks.map((b) => ({ id: b.id, x: b.x, y: b.y, homeX: b.x, homeY: b.y }));
                            audio.blip();
                            showDialog([
                                { sp: null, name: sg.title || '氷塊の石碑', text: sg.text },
                                { sp: null, name: 'システム', text: '🔄 氷塊ブロックがすべて初期位置へ戻った！' }
                            ]);
                        }
                    } else if (sg.resetPlatesGroup && map.plates && !state.flags[sg.solvedFlag]) {
                        map.plates.forEach((pl) => {
                            if (pl.group === sg.resetPlatesGroup) state.plateStates[pl.id] = !!pl.initLit;
                        });
                        audio.blip();
                        showDialog([
                            { sp: null, name: sg.title || '古代の石碑', text: sg.text },
                            { sp: null, name: 'システム', text: '🔄 石碑に触れたことで、太陽と月のパネルが初期配置にリセットされた！' }
                        ]);
                    } else if (sg.poster) {
                        openSignChoice(sg);
                    } else {
                        const sTitle = typeof sg.title === 'function' ? sg.title(state) : (sg.title || '看板');
                        const sText = typeof sg.text === 'function' ? sg.text(state) : sg.text;
                        showDialog([{ sp: null, name: sTitle, text: sText }]);
                    }
                    return;
                }
            }
        }
    }

    // =========================================================================
    // 5. TOWN SERVICES (INN / EATERY / SHOP / CHURCH / MEDAL EXCHANGE)
    // =========================================================================
    function openShipTravelModal(fromPort) {
        mode = 'modal';
        document.getElementById('modal-overlay').classList.remove('hidden');
        document.getElementById('modal-title').textContent = '⛵ 大帆船『スターライト号』航路選択';
        document.getElementById('modal-tabs').innerHTML = '';
        const body = document.getElementById('modal-body');
        body.innerHTML = `
            <p style="margin-bottom:10px;">船長バルト「どこへ帆を張るんだ、ブレイバー？」</p>
            <div class="item-row">
                <div><b>⚓ 霧の港町ポルト（東の大陸）</b><div style="font-size:11px;color:#cbd5e1;">王都アルカディア・水没の古神殿方面</div></div>
                <button type="button" class="dq-btn ${fromPort === 'porto' ? '' : 'gold'} sm" ${fromPort === 'porto' ? 'disabled' : ''} onclick="DQ_UI.sailTo('porto')">${fromPort === 'porto' ? '現在停泊中' : '⛵ 出航する！'}</button>
            </div>
            <div class="item-row">
                <div><b>🏜 熱砂の砂漠・サハラ大陸（南の大陸）</b><div style="font-size:11px;color:#cbd5e1;">バザール・サハラ＆盗賊王のピラミッド方面</div></div>
                <button type="button" class="dq-btn ${fromPort === 'sahara' ? '' : 'gold'} sm" ${fromPort === 'sahara' ? 'disabled' : ''} onclick="DQ_UI.sailTo('sahara')">${fromPort === 'sahara' ? '現在停泊中' : '⛵ 出航する！'}</button>
            </div>
            <div class="item-row" style="${state.flags.ch3_boss_clear ? '' : 'opacity:0.6;'}">
                <div><b>❄️ 白銀の雪原・隠れ里フロスト（北の大陸）</b><div style="font-size:11px;color:#cbd5e1;">${state.flags.ch3_boss_clear ? '雪山の隠れ里フロスト＆凍てつく古城方面' : '🔒 サハラで【黄砂の聖印】を獲得すると航路開放！'}</div></div>
                <button type="button" class="dq-btn ${fromPort === 'frost' ? '' : 'gold'} sm" ${(fromPort === 'frost' || !state.flags.ch3_boss_clear) ? 'disabled' : ''} onclick="DQ_UI.sailTo('frost')">${fromPort === 'frost' ? '現在停泊中' : (state.flags.ch3_boss_clear ? '⛵ 出航する！' : '未開放')}</button>
            </div>
            <div class="item-row" style="${state.flags.ch4_boss_clear ? '' : 'opacity:0.6;'}">
                <div><b>🏛 古代遺跡の谷・眠れる星屑の塔（南東の島）</b><div style="font-size:11px;color:#cbd5e1;">${state.flags.ch4_boss_clear ? '星見の観測キャンプ＆眠れる星屑の塔方面' : '🔒 フロストで【白銀の聖印】を獲得すると航路開放！'}</div></div>
                <button type="button" class="dq-btn ${fromPort === 'ruins' ? '' : 'gold'} sm" ${(fromPort === 'ruins' || !state.flags.ch4_boss_clear) ? 'disabled' : ''} onclick="DQ_UI.sailTo('ruins')">${fromPort === 'ruins' ? '現在停泊中' : (state.flags.ch4_boss_clear ? '⛵ 出航する！' : '未開放')}</button>
            </div>
            <div class="item-row" style="${state.flags.ch5_boss_clear ? '' : 'opacity:0.6;'}">
                <div><b>🌋 鍛冶里バルカン・灼熱の熔岩洞（南西の火山島）</b><div style="font-size:11px;color:#cbd5e1;">${state.flags.ch5_boss_clear ? '大鍛冶師の工房・イグニス決戦＆伝説『星屑の剣』鍛造！' : '🔒 眠れる星屑の塔で【星屑の聖印】を獲得すると航路開放！'}</div></div>
                <button type="button" class="dq-btn ${fromPort === 'vulcan' ? '' : 'gold'} sm" ${(fromPort === 'vulcan' || !state.flags.ch5_boss_clear) ? 'disabled' : ''} onclick="DQ_UI.sailTo('vulcan')">${fromPort === 'vulcan' ? '現在停泊中' : (state.flags.ch5_boss_clear ? '⛵ 出航する！' : '未開放')}</button>
            </div>
            <div class="item-row" style="${state.flags.stardust_forged ? '' : 'opacity:0.6;'}">
                <div><b>👹 漆黒の魔王城（最北の暗黒海峡・最終章）</b><div style="font-size:11px;color:#cbd5e1;">${state.flags.stardust_forged ? '⚔️ 星屑の剣 完成！ 魔導宰相ネクロス＆魔王ヴァルゴス最終決戦へ!!' : '🔒 バルカンで伝説の【星屑の剣】を鍛え上げると航路開放！'}</div></div>
                <button type="button" class="dq-btn ${fromPort === 'demon' ? '' : 'gold'} sm" ${(fromPort === 'demon' || !state.flags.stardust_forged) ? 'disabled' : ''} onclick="DQ_UI.sailTo('demon')">${fromPort === 'demon' ? '現在停泊中' : (state.flags.stardust_forged ? '⛵ 決戦へ出航!!' : '未開放')}</button>
            </div>`;
    }

    function openService(npc) {
        const sv = npc.service;
        mode = 'modal';
        const overlay = document.getElementById('modal-overlay');
        const title = document.getElementById('modal-title');
        const tabs = document.getElementById('modal-tabs');
        const body = document.getElementById('modal-body');
        overlay.classList.remove('hidden');
        tabs.innerHTML = '';

        if (sv.type === 'inn') {
            title.textContent = '🌙 宿屋『星見の寝屋』';
            body.innerHTML = `
                <p style="margin-bottom:12px;">${sv.greeting}</p>
                <div class="item-row">
                    <div><b>ひと晩泊まる（HP・MP・毒を完全回復！）</b><div style="font-size:11px;color:#94a3b8;">現在の所持金：${state.gold}G</div></div>
                    <button type="button" class="dq-btn gold" onclick="DQ_UI.stayInn(${sv.price})">🛏 ${sv.price}G で泊まる</button>
                </div>`;
        } else if (sv.type === 'eatery') {
            title.textContent = '🍖 食事処『満腹酒場ブレイズ』';
            const meals = CORE.EATERY_MENUS[sv.menuId] || [];
            let html = `<p style="margin-bottom:10px;">${sv.greeting}（所持金：<b>${state.gold}G</b>）</p>`;
            meals.forEach((m) => {
                const buffTxt = m.buff ? ` ＋ 3戦の間 ${m.buff.stat === 'atk' ? '⚔こうげきUP' : '💨すばやさUP'}!` : '';
                html += `<div class="item-row">
                    <div><b>🍽 ${m.name}</b><div style="font-size:11px;color:#cbd5e1;">HP${Math.round(m.hpPct*100)}% / MP${Math.round(m.mpPct*100)}%回復${buffTxt}</div></div>
                    <button type="button" class="dq-btn gold sm" onclick="DQ_UI.eatMeal('${sv.menuId}','${m.id}')">${m.price}G 食べる</button>
                </div>`;
            });
            body.innerHTML = html;
        } else if (sv.type === 'shop') {
            title.textContent = sv.title;
            tabs.innerHTML = `
                <button type="button" class="tab-btn active" id="sh-tab-buy" onclick="DQ_UI.renderShopTab('buy')">かう</button>
                <button type="button" class="tab-btn" id="sh-tab-sell" onclick="DQ_UI.renderShopTab('sell')">うる</button>`;
            window._curShopItems = sv.items;
            window._curShopGreet = sv.greeting;
            renderShopTab('buy');
        } else if (sv.type === 'church') {
            title.textContent = '⛪ 星光の教会';
            const needCure = state.party.some((h) => h.poison || h.hp <= 0);
            const isArcadiaChurch = (state.mapId === 'arcadia_church');
            const guideNote = (!isArcadiaChurch || state.flags.vargos_defeated || state.flags.ch1_boss_clear)
                ? ''
                : (!state.flags.king_talked
                    ? '<div style="margin-bottom:8px;padding:7px 10px;background:#1e293b;border-left:4px solid #fde047;border-radius:6px;font-size:12px;">神父様「おやブレイバーよ、北のお城（2階・王の間）で国王陛下がお呼びのようですぞ。まずは陛下のもとへ参られよ。」</div>'
                    : (!state.flags.ceres_joined ? '<div style="margin-bottom:8px;padding:7px 10px;background:#1e293b;border-left:4px solid #38bdf8;border-radius:6px;font-size:12px;">神父様「娘のセレスが教会の礼拝席でそなたを待っておりますぞ。」</div>' : ''));
            let html = `${guideNote}<p style="margin-bottom:10px;">${sv.greeting}</p>
                <div class="item-row">
                    <div><b>📖 冒険の書に記録する（3スロット保存＋本編BP自動還元）</b></div>
                    <button type="button" class="dq-btn gold sm" onclick="DQ_UI.openSaveLoad('save')">セーブ画面へ</button>
                </div>
                <div class="item-row">
                    <div><b>✨ 蘇生＆毒治療（お布施：10G）</b><div style="font-size:11px;color:#94a3b8;">${needCure ? '治療が必要な仲間がいます' : 'みんな元気です！'}</div></div>
                    <button type="button" class="dq-btn sm" onclick="DQ_UI.churchCure()">治療してもらう</button>
                </div>
                <div style="margin-top:10px;padding:8px;background:#0f172a;border-radius:8px;border:1px solid #334155;">
                    <b>🌟 次のレベルまでの経験値</b><br>`;
            state.party.forEach((h) => {
                if (h.lv >= 200) {
                    html += `<div style="font-size:12px;margin-top:3px;">${h.name}（Lv.${h.lv}）：<b style="color:#fde047;">LEVEL MAX!!</b></div>`;
                } else {
                    const rem = Math.max(0, expForLevel(h.lv + 1) - h.exp);
                    html += `<div style="font-size:12px;margin-top:3px;">${h.name}（Lv.${h.lv}）：次のレベルまで あと <b>${rem.toLocaleString()} EXP</b></div>`;
                }
            });
            html += `</div>`;
            body.innerHTML = html;
        } else if (sv.type === 'medal') {
            title.textContent = '🏅 小さなメダル交換所';
            let html = `<p style="margin-bottom:10px;">${sv.greeting}<br>現在の所持メダル：<b style="color:#fde047;">🏅 ${state.medals} 枚</b></p>`;
            CORE.MEDAL_REWARDS.forEach((rw) => {
                const got = !!state.medalsClaimed[rw.count];
                const can = !got && state.medals >= rw.count;
                html += `<div class="item-row">
                    <div><b>🏅 ${rw.count}枚：${rw.name}</b><div style="font-size:11px;color:#cbd5e1;">${rw.desc}</div></div>
                    <button type="button" class="dq-btn ${can ? 'gold' : ''} sm" ${can ? '' : 'disabled'} onclick="DQ_UI.claimMedal(${rw.count})">${got ? '受取済' : (can ? 'もらう!' : '不足')}</button>
                </div>`;
            });
            body.innerHTML = html;
        }
    }

    function renderShopTab(tab) {
        const body = document.getElementById('modal-body');
        document.getElementById('sh-tab-buy').classList.toggle('active', tab === 'buy');
        document.getElementById('sh-tab-sell').classList.toggle('active', tab === 'sell');
        if (tab === 'buy') {
            if (typeof window._shopCompareIdx !== 'number' || window._shopCompareIdx >= state.party.length) window._shopCompareIdx = 0;
            const cmpHero = state.party[window._shopCompareIdx] || state.party[0];
            const hasEquipItems = (window._curShopItems || []).some((id) => CORE.ITEMS[id] && CORE.ITEMS[id].cat !== 'item');
            let html = `<p style="margin-bottom:8px;">${window._curShopGreet}（所持金：<b style="color:#fde047;">${state.gold}G</b>）</p>`;
            if (hasEquipItems && state.party.length > 0) {
                html += `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;padding:6px 8px;background:#0f172a;border-radius:7px;border:1px solid #334155;">
                    <span style="font-size:11px;font-weight:900;color:#fde047;">🔍 性能比較する仲間：</span>` +
                    state.party.map((ph, pi) => `<button type="button" class="tab-btn ${pi === window._shopCompareIdx ? 'active' : ''}" onclick="DQ_UI.setShopCompare(${pi})">${ph.name}</button>`).join('') +
                    `</div>`;
            }
            (window._curShopItems || []).forEach((id) => {
                const it = CORE.ITEMS[id]; if (!it) return;
                const owned = state.inventory[id] || 0;
                const isEq = it.cat !== 'item';
                const baseStr = formatItemBaseStats(it);
                const traitHtml = it.trait ? `<span class="eq-trait-badge">★ ${it.trait}</span>` : '';
                const baseHtml = baseStr ? `<span class="eq-base-badge">${baseStr}</span>` : '';
                const diffHtml = (isEq && cmpHero) ? renderEquipDiffHTML(cmpHero, it.cat, id, true) : '';
                html += `<div class="item-row">
                    <div style="flex:1;min-width:0;">
                        <div><b>${it.name}</b>${baseHtml}${traitHtml} <span style="color:#94a3b8;font-size:11px;">(所持:${owned})</span></div>
                        <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${it.desc}</div>
                        ${diffHtml}
                    </div>
                    <button type="button" class="dq-btn gold sm" style="flex-shrink:0;" ${state.gold >= it.price ? '' : 'disabled'} onclick="DQ_UI.buyItem('${id}')">${it.price}G 買う</button>
                </div>`;
            });
            body.innerHTML = html;
        } else {
            let html = `<p style="margin-bottom:8px;">いらない道具を半額で買い取るぜ！（所持金：<b style="color:#fde047;">${state.gold}G</b>）</p>`;
            const keysInv = Object.keys(state.inventory).filter((k) => state.inventory[k] > 0 && CORE.ITEMS[k] && CORE.ITEMS[k].price > 0);
            if (keysInv.length === 0) html += '<p style="color:#94a3b8;">売れるアイテムがありません。</p>';
            keysInv.forEach((id) => {
                const it = CORE.ITEMS[id];
                const sellP = Math.max(1, Math.floor(it.price * 0.5));
                html += `<div class="item-row">
                    <div><b>${it.name}</b> ×${state.inventory[id]}</div>
                    <button type="button" class="dq-btn sm" onclick="DQ_UI.sellItem('${id}',${sellP})">${sellP}G で売る</button>
                </div>`;
            });
            body.innerHTML = html;
        }
    }

    // =========================================================================
    // 6. CLASSIC JRPG COMMAND BATTLE ENGINE (職業特化とくぎ・じゅもん・必殺技・戦略防御)
    // =========================================================================
    let battle = null;

    function startBattle(enemyIds, isBoss = false, onVictory = null) {
        const missingIds = (enemyIds || []).filter((eid) => !CORE.MONSTERS || !CORE.MONSTERS[eid]);
        if (!enemyIds || !enemyIds.length || missingIds.length > 0) {
            console.error('Missing monster definition(s):', missingIds);
            audio.cancel();
            showDialog([{
                sp: null,
                name: 'データ読み込みエラー',
                text: `魔物データ（${missingIds.join(', ') || '不明'}）が見つかりませんでした。最新版の data_core.js と sprites_frost_ex.js が上書きされているか確認し、F5で再読み込みしてください。`
            }]);
            return;
        }
        mode = 'battle';
        moveState.moving = false;
        encounterSteps = 0;
        ensureExploreStructs();
        audio.encounter();
        audio.playBgm((enemyIds.includes('boss_mother_kinoko') || enemyIds.includes('kinokobaa_clone')) ? 'kinoko_mother_boss' : ((enemyIds.includes('boss_abyss1') || enemyIds.includes('boss_abyss2')) ? 'ouroboros_boss' : ((enemyIds.includes('boss_vulcanus1') || enemyIds.includes('boss_vulcanus2')) ? 'vulcan_boss' : ((enemyIds.includes('boss_chrono1') || enemyIds.includes('boss_chrono2')) ? 'chrono_boss' : ((enemyIds.includes('boss_seraphina1') || enemyIds.includes('boss_seraphina2')) ? 'seraphina_boss' : ((enemyIds.includes('boss_vargos2') || enemyIds.includes('boss_anubis_ra')) ? 'last_boss' : (isBoss ? 'boss' : 'battle')))))));

        const enemies = enemyIds.map((eid, idx) => {
            const def = CORE.MONSTERS[eid];
            const suffix = enemyIds.filter((x) => x === eid).length > 1 ? String.fromCharCode(65 + idx) : '';
            return {
                uid: idx, id: eid, name: def.name + (suffix ? ' ' + suffix : ''),
                sp: def.sp, isBoss: !!def.isBoss, isMetal: !!def.isMetal,
                hp: def.hp, maxHp: def.hp, atk: def.atk, def: def.def, spd: def.spd,
                exp: def.exp, gold: def.gold, weak: def.weak || [],
                moves: def.moves || ['atk'], drop: def.drop, steal: def.steal,
                stolen: false, defDown: 0, atkDown: 0, reflect: 0, forgeCounter: 0, charging: false, guarding: false
            };
        });

        battle = {
            isBoss, onVictory, enemies,
            activeParty: state.party.slice(0, 4),
            buffs: {}, // heroId -> { atk: 0, def: 0, matk: 0, guard: false }
            turnIdx: 0,
            commands: [],
            targetEnemyIdx: 0,
            phase: 'input', // 'input' | 'anim' | 'done'
            fast: false,
            swapBenchIdx: 4
        };
        state.party.forEach((h) => {
            if (typeof h.limit !== 'number') h.limit = 0;
            battle.buffs[h.id] = { atk: 0, def: 0, matk: 0, guard: false };
        });

        document.getElementById('battle-overlay').classList.remove('hidden');
        document.getElementById('battle-cutin').classList.add('hidden');
        if (window.DQ_BATTLE_FX) {
            window.DQ_BATTLE_FX.start(battle, state, state.mapId, (i) => window.DQ_BATTLE.selectTarget(i));
        }
        const introLine = (isBoss && CORE.MONSTERS[enemyIds[0]].intro)
            ? CORE.MONSTERS[enemyIds[0]].intro
            : `${enemies.map((e) => e.name).join('・')} があらわれた！`;
        setBattleLog(introLine);
        advanceInputHero(0);
        renderBattleUI();
    }

    function setBattleLog(msg) {
        document.getElementById('battle-log').textContent = msg;
    }

    function addHeroLimit(h, amount) {
        if (!h || h.hp <= 0) return;
        h.limit = Math.min(100, (h.limit || 0) + amount);
    }

    function recordEnemyWeakness(enemyId, elem) {
        if (!state || !elem || elem === 'none') return;
        ensureExploreStructs();
        if (!state.knownWeakness[enemyId]) state.knownWeakness[enemyId] = [];
        if (!state.knownWeakness[enemyId].includes(elem)) state.knownWeakness[enemyId].push(elem);
    }

    function advanceInputHero(startIdx) {
        if (!battle) return;
        document.getElementById('battle-subpanel').innerHTML = '';
        let idx = startIdx;
        while (idx < battle.activeParty.length && battle.activeParty[idx].hp <= 0) idx++;
        battle.turnIdx = idx;
        if (idx >= battle.activeParty.length) {
            executeBattleRound();
        } else {
            battle.phase = 'input';
            battle.skipNow = false;
            const h = battle.activeParty[idx];
            const lbTip = (h.limit >= 100) ? ' 🔥【ひっさつ】発動可能!!' : '';
            setBattleLog(`▶ ${h.name}（${h.job}）はどうする？${lbTip}`);
            renderBattleUI();
        }
    }

    function renderBattleUI() {
        if (!battle) return;
        const pRow = document.getElementById('battle-party-row');
        const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
        pRow.innerHTML = battle.activeParty.map((h, i) => {
            const isAct = (battle.phase === 'input' && battle.turnIdx === i);
            const hpPct = Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100));
            const mpPct = Math.max(0, Math.min(100, (h.mp / Math.max(1, h.maxMp)) * 100));
            const lbPct = Math.max(0, Math.min(100, h.limit || 0));
            const bf = battle.buffs[h.id] || {};
            const tags = [];
            if (h.poison) tags.push('<span class="b-tag warn">☠毒</span>');
            if (bf.atk > 0) tags.push('<span class="b-tag buff">⚔攻↑</span>');
            if (bf.def > 0) tags.push('<span class="b-tag buff">🛡守↑</span>');
            if (bf.matk > 0) tags.push('<span class="b-tag buff">✨魔↑</span>');
            if (lbPct >= 100) tags.push('<span class="b-tag warn">🔥必殺MAX!</span>');
            return `<div class="dq-win b-hero-card ${isAct ? 'active' : ''} ${h.hp <= 0 ? 'dead' : ''}" id="b-hero-${h.id}">
                <img src="${faces[h.id] || ''}" alt="${h.name}">
                <div style="flex:1;min-width:0;">
                    <div class="b-hero-name-row"><span class="b-hero-name">${h.name}</span><span class="b-hero-lv">Lv${h.lv}</span></div>
                    <div class="b-hero-stat" style="color:#86efac;">HP ${h.hp}/${h.maxHp}</div>
                    <div class="bar-track"><div class="bar-hp" style="width:${hpPct}%"></div></div>
                    <div class="b-hero-stat" style="color:#7dd3fc;">MP ${h.mp}/${h.maxMp}</div>
                    <div class="bar-track"><div class="bar-mp" style="width:${mpPct}%"></div></div>
                    <div class="b-hero-lb-txt">🔥必殺 ${Math.floor(lbPct)}%</div>
                    <div class="bar-track"><div class="bar-lb ${lbPct >= 100 ? 'ready' : ''}" style="width:${lbPct}%"></div></div>
                    ${tags.length ? `<div class="b-badges">${tags.join('')}</div>` : ''}
                </div>
            </div>`;
        }).join('');

        if (!battle.enemies[battle.targetEnemyIdx] || battle.enemies[battle.targetEnemyIdx].hp <= 0) {
            const alive = battle.enemies.findIndex((e) => e.hp > 0);
            if (alive >= 0) battle.targetEnemyIdx = alive;
        }
        const stageEl = document.getElementById('battle-stage');
        if (stageEl) stageEl.innerHTML = '';

        const curH = (battle.phase === 'input' && battle.activeParty[battle.turnIdx]) || null;
        const disableCmds = (battle.phase !== 'input' || !curH);
        const curSkills = curH ? getHeroSkills(curH) : [];
        const hasSkill = curSkills.some((s) => s.kind === 'skill');
        const hasSpell = curSkills.some((s) => s.kind === 'spell');
        const canLimit = !!(curH && (curH.limit || 0) >= 100);
        const canUndo = !disableCmds && battle.commands.length > 0;

        const setDis = (id, dis) => { const el = document.getElementById(id); if (el) el.disabled = dis; };
        setDis('cmd-atk', disableCmds);
        setDis('cmd-skill', disableCmds || !hasSkill);
        setDis('cmd-spell', disableCmds || !hasSpell);
        setDis('cmd-def', disableCmds);
        setDis('cmd-item', disableCmds);
        setDis('cmd-run', disableCmds || battle.isBoss);
        setDis('cmd-back', !canUndo);

        const swapBtn = document.getElementById('cmd-swap');
        if (swapBtn) {
            const hasBench = state.party.length > 4;
            swapBtn.style.display = hasBench ? '' : 'none';
            swapBtn.disabled = disableCmds || !hasBench;
            if (hasBench) {
                const aliveBench = state.party.slice(4).filter((bh) => bh.hp > 0).length;
                swapBtn.textContent = `🐴 いれかえ(${aliveBench}/${state.party.length - 4})`;
            }
        }

        const lbBtn = document.getElementById('cmd-limit');
        if (lbBtn) {
            lbBtn.disabled = disableCmds || !canLimit;
            lbBtn.classList.toggle('limit-ready', !disableCmds && canLimit);
            lbBtn.textContent = canLimit ? '🔥 ひっさつ!!' : `🔥 必殺(${curH ? Math.floor(curH.limit || 0) : 0}%)`;
        }

        const showSkip = !!(battle && (battle.phase === 'anim' || battle.inVictory));
        const topSkip = document.getElementById('cmd-skip');
        if (topSkip) topSkip.style.display = showSkip ? '' : 'none';
        const logSkip = document.getElementById('battle-log-skip');
        if (logSkip) logSkip.classList.toggle('hidden', !showSkip);
    }

    let _battleWaitTimer = null;
    let _battleWaitResolve = null;
    function cancelBattleWait() {
        if (_battleWaitTimer !== null) {
            clearTimeout(_battleWaitTimer);
            _battleWaitTimer = null;
        }
        if (_battleWaitResolve) {
            const r = _battleWaitResolve;
            _battleWaitResolve = null;
            r();
        }
    }
    const waitMs = (ms) => {
        if (battle && battle.skipNow) return Promise.resolve();
        const dur = (battle && battle.fast) ? Math.round(ms * 0.45) : ms;
        return new Promise((resolve) => {
            _battleWaitResolve = resolve;
            _battleWaitTimer = setTimeout(() => {
                _battleWaitTimer = null;
                _battleWaitResolve = null;
                resolve();
            }, dur);
        });
    };

    async function playLimitCutin(hero, lb) {
        const box = document.getElementById('battle-cutin');
        const face = document.getElementById('cutin-face');
        const ttl = document.getElementById('cutin-title');
        const sht = document.getElementById('cutin-shout');
        const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
        face.src = faces[hero.id] || '';
        ttl.textContent = `${hero.name} 必殺技!! ${lb.name}`;
        sht.textContent = lb.shout;
        box.classList.remove('hidden');
        audio.levelUp();
        await waitMs(1150);
        box.classList.add('hidden');
    }


    function playElemSfx(elem, isCrit) {
        if (isCrit) { audio.crit(); return; }
        if (elem === 'thunder') audio.thunder();
        else if (elem === 'ice') audio.ice();
        else if (elem === 'fire') audio.fire();
        else if (elem === 'light') audio.light();
        else if (elem === 'dark' || elem === 'debuff') audio.dark();
        else audio.hit();
    }

    function flashHeroCard(heroId, cls) {
        const el = document.getElementById('b-hero-' + heroId);
        if (!el) return;
        el.classList.remove('hurt', 'healed');
        void el.offsetWidth;
        el.classList.add(cls);
        setTimeout(() => { el.classList.remove(cls); }, 360);
    }

    function fxHitEnemy(target, kind, dmg, opts) {
        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playHitEnemy(target.uid, kind, dmg, opts);
        if (target.hp <= 0) setTimeout(() => audio.enemyDie(), 120);
    }

    async function executeBattleRound() {
        battle.phase = 'anim';
        battle.skipNow = false;
        document.getElementById('battle-subpanel').innerHTML = '';
        renderBattleUI();

        battle.activeParty.forEach((h) => { battle.buffs[h.id].guard = false; });
        battle.commands.forEach((c) => { if (c.type === 'def') battle.buffs[c.hero.id].guard = true; });

        const actions = [];
        const isPartyRun = battle.commands.some((c) => c.type === 'run');
        if (isPartyRun) {
            const runner = battle.commands.find((c) => c.type === 'run');
            actions.push({ side: 'hero', spd: 2000, cmd: runner });
        } else {
            battle.commands.forEach((c) => {
                const st = getHeroStats(c.hero);
                const prio = (c.type === 'limit' ? 500 : (c.type === 'def' ? 900 : 0));
                actions.push({ side: 'hero', spd: prio + st.spd + Math.random() * 4, cmd: c });
            });
        }
        battle.enemies.forEach((e) => {
            if (e.hp > 0) {
                actions.push({ side: 'enemy', spd: e.spd + Math.random() * 4, enemy: e });
                if (e.isBoss && e.hp <= e.maxHp * 0.50 && Math.random() < 0.35) {
                    actions.push({ side: 'enemy', spd: e.spd * 0.55, enemy: e });
                }
            }
        });
        actions.sort((a, b) => b.spd - a.spd);

        for (let i = 0; i < actions.length; i++) {
            const act = actions[i];
            if (battle.enemies.every((e) => e.hp <= 0)) break;
            if (battle.activeParty.every((h) => h.hp <= 0)) break;

            if (act.side === 'hero') {
                const c = act.cmd;
                const h = c.hero;
                if (h.hp <= 0) continue;
                const st = getHeroStats(h);
                const bf = battle.buffs[h.id];

                if (c.type === 'run') {
                    if (Math.random() < 0.76) {
                        setBattleLog(`💨 ${h.name}たちは 素早く逃げ出した！`);
                        await waitMs(580);
                        endBattle(false);
                        return;
                    } else {
                        setBattleLog(`⚠️ ${h.name}たちは逃げ出そうとした！ しかし 回り込まれてしまった！`);
                        await waitMs(620);
                    }
                } else if (c.type === 'def') {
                    // ★戦略防御：被ダメ半減＋MP少し回復＋必殺ゲージ大幅UP!!
                    const mpGain = Math.min(h.maxMp - h.mp, 4);
                    h.mp += mpGain;
                    addHeroLimit(h, 28);
                    audio.guardBlock();
                    if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playPartySupport('buff', '🛡 GUARD!');
                    setBattleLog(`🛡 ${h.name}は 身をかたくまもっている！（${mpGain > 0 ? `MP+${mpGain} / ` : ''}必殺ゲージUP!）`);
                    renderBattleUI();
                    await waitMs(480);
                } else if (c.type === 'limit') {
                    const lb = CORE.LIMIT_BREAKS[h.id];
                    h.limit = 0;
                    await playLimitCutin(h, lb);

                    if (lb.type === 'full_miracle') {
                        audio.heal();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playPartySupport('heal', '✨ 全快＆守備UP!!');
                        battle.activeParty.forEach((a) => flashHeroCard(a.id, 'healed'));
                        battle.activeParty.forEach((a) => {
                            a.hp = a.maxHp; a.poison = false;
                            battle.buffs[a.id][lb.buffStat] = 5;
                        });
                        setBattleLog(`✨ ${lb.name}!! 味方全員のHP全快・蘇生・守備力大幅UP!!`);
                    } else if (lb.type === 'single_pierce') {
                        const t = pickLivingEnemy(c.targetIdx);
                        if (t) {
                            const dmg = t.isMetal ? 12 : Math.max(20, Math.round(st.atk * 1.55 * lb.power));
                            t.hp = Math.max(0, t.hp - dmg);
                            t.defDown = 5;
                            audio.crit();
                            fxHitEnemy(t, 'limit', dmg, { crit: true, color: lb.color });
                            setBattleLog(`💥 ${lb.name}!! ${t.name}の装甲を貫き ${dmg} の超特大ダメージ＆守備ダウン!!`);
                        }
                    } else {
                        audio.crit();
                        const living = battle.enemies.filter((e) => e.hp > 0);
                        const msgs = [];
                        living.forEach((t) => {
                            const isWeak = lb.elem && t.weak.includes(lb.elem);
                            if (isWeak) recordEnemyWeakness(t.id, lb.elem);
                            const mult = isWeak ? 1.45 : 1.0;
                            let dmg;
                            if (t.isMetal) dmg = 8;
                            else if (lb.type === 'all_mag_debuff') dmg = Math.max(20, Math.round((lb.power + st.matk * 1.15) * mult));
                            else dmg = Math.max(18, Math.round((st.atk * 1.45 * lb.power - t.def * 0.35) * mult));
                            t.hp = Math.max(0, t.hp - dmg);
                            if (lb.debuffStat === 'def') t.defDown = 5;
                            fxHitEnemy(t, 'limit', dmg, { weak: isWeak, crit: true, color: lb.color });
                            msgs.push(`${t.name}に${dmg}${isWeak ? '(⚡弱点!)' : ''}`);
                            if (lb.type === 'all_steal' && !t.stolen && t.steal) {
                                t.stolen = true; giveItem(t.steal, 1); state.gold += 35; state.totalGoldEarned += 35;
                                msgs.push(`💰${CORE.ITEMS[t.steal].name}&35G強奪!`);
                            }
                        });
                        if (lb.buffStat) battle.activeParty.forEach((a) => { battle.buffs[a.id][lb.buffStat] = 4; });
                        if (lb.type === 'all_dmg_selfheal') h.hp = h.maxHp;
                        setBattleLog(`🔥 ${lb.name}!! ${msgs.join(' / ')}`);
                    }
                    renderBattleUI();
                    await waitMs(920);
                } else if (c.type === 'atk') {
                    const target = pickLivingEnemy(c.targetIdx);
                    if (!target) continue;
                    const eqB = getHeroEquipBonuses(h);
                    const crit = Math.random() < (0.12 + eqB.critBonus);
                    const atkEff = st.atk * (bf.atk > 0 ? 1.45 : 1.0);
                    const defEff = target.def * (target.defDown > 0 ? 0.55 : 1.0);
                    let dmg = target.isMetal ? (crit ? 6 : (Math.random() < 0.5 ? 1 : 0)) : Math.max(1, Math.round((atkEff * 1.4 - defEff * 0.55) * (0.9 + Math.random() * 0.2) * (crit ? 1.9 : 1.0)));
                    if (target.guarding && !crit) dmg = Math.max(1, Math.round(dmg * 0.5));
                    target.hp = Math.max(0, target.hp - dmg);
                    addHeroLimit(h, crit ? 24 : 15);
                    if (crit) audio.crit(); else audio.hit();
                    fxHitEnemy(target, crit ? 'crit' : 'slash', dmg, { crit });
                    let cntMsg = '';
                    if (target.forgeCounter > 0 && target.hp > 0) {
                        const cDmg = Math.max(14, Math.round(target.atk * 0.55));
                        h.hp = Math.max(0, h.hp - cDmg);
                        audio.fire();
                        flashHeroCard(h.id, 'hurt');
                        cntMsg = ` 🔥反撃! ${h.name}に${cDmg}`;
                    }
                    setBattleLog((crit ? `💥 会心の一撃!! ${h.name}の攻撃！ ${target.name}に ${dmg} のダメージ!!` : `${h.name}の攻撃！ ${target.name}に ${dmg} のダメージ！`) + cntMsg);
                    renderBattleUI();
                    await waitMs(620);
                } else if (c.type === 'skill') {
                    const sk = c.skill;
                    if (h.mp < sk.mp) { setBattleLog(`${h.name}は MPが足りない！`); await waitMs(480); continue; }
                    h.mp -= sk.mp;
                    addHeroLimit(h, 14);

                    if (sk.type === 'heal') {
                        audio.heal();
                        const eqB = getHeroEquipBonuses(h);
                        const healAmt = Math.round(sk.power * (1 + eqB.healBonus));
                        const tgts = sk.target === 'all_a' ? battle.activeParty.filter((a) => a.hp > 0) : [c.allyTarget || h];
                        tgts.forEach((a) => { if (a.hp > 0) { a.hp = Math.min(a.maxHp, a.hp + healAmt); flashHeroCard(a.id, 'healed'); } });
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playPartySupport('heal', `+${healAmt} HP`);
                        setBattleLog(`✨ ${h.name}は ${sk.name}を唱えた！ HPが回復した！`);
                    } else if (sk.type === 'mp_heal') {
                        audio.heal();
                        battle.activeParty.forEach((a) => { if (a.hp > 0) { a.mp = Math.min(a.maxMp, a.mp + sk.power); flashHeroCard(a.id, 'healed'); } });
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playPartySupport('buff', `+${sk.power} MP`);
                        addHeroLimit(h, 10);
                        setBattleLog(`🎵 ${h.name}の ${sk.name}！ 味方全員のMPが ${sk.power} 回復した！`);
                    } else if (sk.type === 'mp_drain') {
                        const t = pickLivingEnemy(c.targetIdx);
                        if (t) {
                            audio.magic();
                            h.mp = Math.min(h.maxMp, h.mp + sk.power);
                            const dmg = t.isMetal ? 0 : Math.max(4, Math.round(st.matk * 0.55));
                            t.hp = Math.max(0, t.hp - dmg);
                            audio.dark();
                            fxHitEnemy(t, 'dark', dmg, { sub: `MP+${sk.power}` });
                            setBattleLog(`🌑 ${h.name}の ${sk.name}！ ${t.name}に${dmg}ダメージ＆MPを ${sk.power} 吸収した！`);
                        }
                    } else if (sk.type === 'cure') {
                        audio.heal();
                        const a = c.allyTarget || h;
                        a.poison = false;
                        setBattleLog(`✨ ${h.name}は ${sk.name}を唱えた！ ${a.name}の毒が清められた！`);
                    } else if (sk.type === 'revive') {
                        audio.heal();
                        const a = c.allyTarget;
                        if (a && a.hp <= 0) { a.hp = Math.max(1, Math.round(a.maxHp * sk.power)); setBattleLog(`✨ ${h.name}の${sk.name}！ ${a.name}が生き返った！`); }
                        else setBattleLog(`${h.name}は ${sk.name}を唱えたが効果がなかった！`);
                    } else if (sk.type === 'buff') {
                        audio.magic();
                        const tgts = sk.target === 'all_a' ? battle.activeParty : [c.allyTarget || h];
                        tgts.forEach((a) => { battle.buffs[a.id][sk.stat] = 4; flashHeroCard(a.id, 'healed'); });
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playPartySupport('buff', sk.stat === 'atk' ? '⚔ 攻撃UP!' : (sk.stat === 'matk' ? '✨ 魔力UP!' : '🛡 守備UP!'));
                        const sName = sk.stat === 'atk' ? '攻撃力' : (sk.stat === 'matk' ? '呪文威力' : '守備力');
                        setBattleLog(`✨ ${h.name}は ${sk.name}を使った！ ${sName}がグンと上がった！`);
                    } else if (sk.type === 'debuff') {
                        audio.magic();
                        const tgts = sk.target === 'all_e' ? battle.enemies.filter((e) => e.hp > 0) : [pickLivingEnemy(c.targetIdx)].filter(Boolean);
                        audio.dark();
                        tgts.forEach((e) => { if (sk.stat === 'def') e.defDown = 4; else e.atkDown = 4; if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playHitEnemy(e.uid, 'debuff', sk.stat === 'def' ? '守↓' : '攻↓', {}); });
                        setBattleLog(`📉 ${h.name}の${sk.name}！ 敵の${sk.stat === 'def' ? '守備力' : '攻撃力'}が下がった！`);
                    } else if (sk.type === 'multi') {
                        const t = pickLivingEnemy(c.targetIdx);
                        if (t) {
                            const atkEff = st.atk * (bf.atk > 0 ? 1.45 : 1.0);
                            const defEff = t.def * (t.defDown > 0 ? 0.55 : 1.0);
                            const hitVals = [];
                            for (let k = 0; k < (sk.hits || 2); k++) {
                                const d = t.isMetal ? 1 : Math.max(2, Math.round((atkEff * 1.35 * sk.power - defEff * 0.5) * (0.9 + Math.random() * 0.2)));
                                t.hp = Math.max(0, t.hp - d);
                                hitVals.push(d);
                            }
                            audio.hit(); setTimeout(() => audio.hit(), 95);
                            fxHitEnemy(t, 'multi_slash', hitVals.reduce((a,b)=>a+b,0), { sub: `${hitVals.join('＋')}` });
                            setBattleLog(`⚡ ${h.name}の ${sk.name}!! ${t.name}に ${hitVals.join('＋')}（計${hitVals.reduce((a,b)=>a+b,0)}）ダメージ!!`);
                        }
                    } else {
                        playElemSfx(sk.elem, false);
                        const tgts = sk.target === 'all_e' ? battle.enemies.filter((e) => e.hp > 0) : [pickLivingEnemy(c.targetIdx)].filter(Boolean);
                        const msgs = [];
                        tgts.forEach((t) => {
                            if (sk.type === 'mag' && t.reflect > 0) {
                                const rDmg = Math.max(12, Math.round((sk.power + st.matk * 0.72) * 0.75));
                                h.hp = Math.max(0, h.hp - rDmg);
                                audio.ice(); audio.enemyHitParty();
                                flashHeroCard(h.id, 'hurt');
                                msgs.push(`🪞反射! ${h.name}に${rDmg}`);
                                return;
                            }
                            const isWeak = sk.elem && t.weak.includes(sk.elem);
                            if (isWeak) { recordEnemyWeakness(t.id, sk.elem); addHeroLimit(h, 10); }
                            const mult = isWeak ? 1.60 : 1.0;
                            let dmg = 0;
                            if (t.isMetal) dmg = sk.type === 'mag' ? 0 : 1;
                            else if (sk.type === 'mag') {
                                const mMult = bf.matk > 0 ? 1.50 : 1.0;
                                dmg = Math.max(4, Math.round((sk.power + st.matk * 0.90) * mMult * mult * (0.9 + Math.random() * 0.2)));
                            } else {
                                const atkEff = st.atk * (bf.atk > 0 ? 1.45 : 1.0);
                                const defEff = t.def * (t.defDown > 0 ? 0.55 : 1.0);
                                dmg = Math.max(3, Math.round((atkEff * 1.35 * sk.power - defEff * 0.5) * mult * (0.9 + Math.random() * 0.2)));
                            }
                            t.hp = Math.max(0, t.hp - dmg);
                            const fxKind = (sk.elem && sk.elem !== 'none') ? sk.elem : 'slash';
                            fxHitEnemy(t, fxKind, dmg, { weak: isWeak });
                            let note = `${t.name}に${dmg}${isWeak ? '(⚡弱点!)' : ''}`;
                            if (sk.type === 'phys_debuff') {
                                if (sk.stat === 'def') { t.defDown = 4; note += '＆守備↓'; }
                                else { t.atkDown = 4; note += '＆攻撃↓'; }
                            }
                            if (sk.type === 'steal' && !t.stolen && t.steal && Math.random() < 0.60) {
                                t.stolen = true; giveItem(t.steal, 1);
                                note += `✨${CORE.ITEMS[t.steal].name}を盗んだ!`;
                            }
                            msgs.push(note);
                        });
                        setBattleLog(`🔥 ${h.name}の ${sk.name}!! ${msgs.join(' / ')}`);
                    }
                    renderBattleUI();
                    await waitMs(740);
                } else if (c.type === 'item') {
                    const it = CORE.ITEMS[c.itemId];
                    if (it && (state.inventory[it.id] || 0) > 0) {
                        state.inventory[it.id]--;
                        const a = c.allyTarget || h;
                        audio.heal();
                        if (it.healAllParty) { battle.activeParty.forEach((p) => { p.hp = p.maxHp; p.mp = p.maxMp; p.poison = false; flashHeroCard(p.id, 'healed'); }); setBattleLog(`✨ ${h.name}は ${it.name}を使った!! 味方全員のHP・MPが全回復した!!`); }
                        else if (it.healHp && a.hp > 0) { a.hp = Math.min(a.maxHp, a.hp + it.healHp); setBattleLog(`${h.name}は ${it.name}を使った！ ${a.name}のHPが${it.healHp}回復！`); }
                        else if (it.healMp) { a.mp = Math.min(a.maxMp, a.mp + it.healMp); setBattleLog(`${h.name}は ${it.name}を使った！ ${a.name}のMPが${it.healMp}回復！`); }
                        else if (it.curePoison) { a.poison = false; setBattleLog(`${h.name}は ${it.name}を使った！ ${a.name}の毒が消えた！`); }
                        else if (it.revive && a.hp <= 0) { a.hp = a.maxHp; setBattleLog(`${h.name}は ${it.name}を使った！ ${a.name}が全快で生き返った！`); }
                        renderBattleUI();
                        await waitMs(620);
                    }
                }
            } else {
                const e = act.enemy;
                if (e.hp <= 0) continue;
                e.guarding = false;
                const aliveHeroes = battle.activeParty.filter((h) => h.hp > 0);
                if (aliveHeroes.length === 0) break;

                if (e.charging) {
                    e.charging = false;
                    audio.enemyHitParty(); audio.crit();
                    if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                    const hitLog = [];
                    aliveHeroes.forEach((h) => {
                        flashHeroCard(h.id, 'hurt');
                        const st = getHeroStats(h);
                        const bf = battle.buffs[h.id];
                        const defEff = st.def * (bf.def > 0 ? 1.45 : 1.0);
                        const dmg = Math.max(4, Math.round((e.atk * 2.05 - defEff * 0.55) * (bf.guard ? 0.42 : 1.0)));
                        h.hp = Math.max(0, h.hp - dmg);
                        addHeroLimit(h, 24);
                        hitLog.push(`${h.name}に${dmg}${bf.guard ? '(🛡軽減!)' : ''}`);
                    });
                    const chargeLabel = e.sp === 'mother_kinoko' ? '💀 終末菌界『パンデミック・ロトン』' : (e.sp === 'ouroboros_omega' ? '🌌 終焉奥義『ビッグクランチ・オメガ』' : (e.sp === 'vulcanus2' ? '🌋 阿修羅奥義『創炎の大鍛造・極』' : (e.sp === 'chrono_omega2' ? '🌠 創世奥義『ビッグバン・クロニクル』' : (e.sp === 'seraphina2' ? '🌈 戦神奥義『オーロラ・ジャッジメント』' : (e.sp === 'anubis_ra' ? '☀️ 太陽神王奥義『オベリスク・アポカリプス』' : (e.sp === 'verdallos' ? '🌿 呪樹奥義『古森の終焉根』' : (e.sp === 'vargos2' ? '☄️ 滅界奥義『エクリプス・カタストロフ』' : (e.sp === 'astral_guardian' ? '🌟 極大星光『アストラル・ノヴァ』' : '💥 渾身メガクラッシュ'))))))));
                    setBattleLog(`${chargeLabel}!! ${e.name}の奥義!! ${hitLog.join(' / ')}`);
                } else {
                    const mv = e.moves[Math.floor(Math.random() * e.moves.length)];
                    if (mv === 'flee' && Math.random() < 0.55) {
                        e.hp = 0;
                        e.fled = true;
                        setBattleLog(`💨 ${e.name}は すばやく逃げ出してしまった！`);
                    } else if (mv === 'charge_warn') {
                        e.charging = true;
                        audio.magic();
                        if (e.sp === 'astral_guardian') {
                            setBattleLog(`🌌 ${e.name}の周囲に3基の星光ビットが収束している!!（次ターン要注意!!）`);
                        } else {
                            setBattleLog(`⚠️ ${e.name}は 大きく力を溜めている!!`);
                        }
                    } else if (mv === 'iron_guard') {
                        e.guarding = true;
                        setBattleLog(`🛡 ${e.name}は 守りを固めた！`);
                    } else if (mv === 'rotten_regen') {
                        const healAmt = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * 0.06));
                        e.hp += healAmt;
                        e.defDown = 0; e.atkDown = 0;
                        audio.heal();
                        setBattleLog(`☣️ ${e.name}の『ゾンビ再生・腐敗粘液』!! 弱体を溶かしHPが ${healAmt} 再生した!!`);
                    } else if (mv === 'mycelium_crush') {
                        const h = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                        const st = getHeroStats(h);
                        const bf = battle.buffs[h.id];
                        const dmg = Math.max(24, Math.round((e.atk * 1.72 - st.def * 0.45) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.45 : 1.0)));
                        h.hp = Math.max(0, h.hp - dmg);
                        const drain = Math.min(e.maxHp - e.hp, Math.round(dmg * 1.6));
                        e.hp += drain;
                        audio.enemyHitParty(); audio.dark();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, false);
                        flashHeroCard(h.id, 'hurt');
                        setBattleLog(`🌿 ${e.name}の『腐蝕菌糸の絞殺』!! ${h.name}に${dmg}ダメージ＆HPを${drain}吸収した!!`);
                    } else if (mv === 'spore_pandemic' || mv === 'spore_cloud') {
                        audio.enemyHitParty(); audio.dark();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        aliveHeroes.forEach((h) => {
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const eqB = getHeroEquipBonuses(h);
                            const mult = mv === 'spore_pandemic' ? 1.56 : 1.32;
                            const dmg = Math.max(18, Math.round((e.atk * mult - st.def * 0.42) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0) * (1 - eqB.magicCut)));
                            h.hp = Math.max(0, h.hp - dmg);
                            let pTag = '';
                            if (!h.poison && Math.random() < (0.45 * (1 - (eqB.poisonResist || 0)))) { h.poison = true; pTag = '(毒!)'; }
                            if (mv === 'spore_pandemic') { bf.atk = 0; bf.def = 0; }
                            addHeroLimit(h, 22);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}に${dmg}${pTag}`);
                        });
                        setBattleLog(mv === 'spore_pandemic' ? `🍄 ${e.name}の『胞子大増殖・スポアバースト』!! 猛毒の胞子嵐!! ${hitLog.join(' / ')}` : `🍄 ${e.name}の『毒胞子バラマキ』!! ${hitLog.join(' / ')}`);
                    } else if (mv === 'kinoko_complaint' || mv === 'complaint_quake') {
                        const shouts = ['「それ私がしなあかんの？💢」', '「はぁ、なんでなん？💢」', '「そんなん知らんし！💢」', '「自分でやりぃや！💢」', '「聞いてへんわ！💢」'];
                        const shout = shouts[Math.floor(Math.random() * shouts.length)];
                        audio.enemyHitParty(); audio.crit();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        aliveHeroes.forEach((h) => {
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const eqB = getHeroEquipBonuses(h);
                            const mult = mv === 'complaint_quake' ? 1.62 : 1.34;
                            const dmg = Math.max(18, Math.round((e.atk * mult - st.def * 0.42) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0) * (1 - eqB.magicCut)));
                            h.hp = Math.max(0, h.hp - dmg);
                            addHeroLimit(h, 22);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}に${dmg}`);
                        });
                        setBattleLog(`💢 ${e.name}の${mv === 'complaint_quake' ? '『絶叫クレーム大地震』' : '『文句具現化弾』'}!! ${shout} ${hitLog.join(' / ')}`);
                    } else if (mv === 'abyss_veil') {
                        e.reflect = 3;
                        e.guarding = true;
                        audio.dark();
                        setBattleLog(`🪞 ${e.name}は『アビス・ベール』を展開した!!（2Tの間、呪文を反射＆守備UP!! 物理で攻めろ！）`);
                    } else if (mv === 'ouroboros_cycle') {
                        const healAmt = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * 0.06));
                        e.hp += healAmt;
                        e.defDown = 0; e.atkDown = 0;
                        audio.magic();
                        setBattleLog(`♾️ ${e.name}の『ウロボロス・サイクル』!! 輪廻の力で弱体解除＆HPが ${healAmt} 回復した!!`);
                    } else if (mv === 'reality_break') {
                        audio.enemyHitParty(); audio.dark();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        aliveHeroes.forEach((h) => {
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const eqB = getHeroEquipBonuses(h);
                            const dmg = Math.max(24, Math.round((e.atk * 1.54 - st.def * 0.40) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.45 : 1.0) * (1 - eqB.magicCut)));
                            h.hp = Math.max(0, h.hp - dmg);
                            bf.atk = 0; bf.def = 0; bf.matk = 0;
                            addHeroLimit(h, 25);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}に${dmg}`);
                        });
                        setBattleLog(`⚡ ${e.name}の『境界崩壊（リアリティ・ブレイク）』!! 補助全消去＆次元破砕!! ${hitLog.join(' / ')}`);
                    } else if (mv === 'trinity_fang' || mv === 'hydra_tri_bite') {
                        audio.enemyHitParty(); audio.crit();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        for (let k = 0; k < 3; k++) {
                            const liv = aliveHeroes.filter((x) => x.hp > 0);
                            if (!liv.length) break;
                            const h = liv[Math.floor(Math.random() * liv.length)];
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const dmg = Math.max(16, Math.round((e.atk * 1.15 - st.def * 0.45) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0)));
                            h.hp = Math.max(0, h.hp - dmg);
                            addHeroLimit(h, 16);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}:${dmg}`);
                        }
                        setBattleLog(mv === 'trinity_fang' ? `🔥 ${e.name}の『三頭連撃・トリニティ・ファング』!! 紅蓮・虚無・星光の3連撃!! ${hitLog.join(' / ')}` : `🐉 ${e.name}の『混沌三頭噛み砕き』!! ${hitLog.join(' / ')}`);
                    } else if (mv === 'forge_guard') {
                        e.forgeCounter = 3;
                        e.guarding = true;
                        audio.guardBlock();
                        setBattleLog(`🔥 ${e.name}は『金床の鉄壁（フォージ・ガード）』を構えた!!（2Tの間、通常物理攻撃に灼熱反撃!! 呪文や特技で攻めよう！）`);
                    } else if (mv === 'phoenix_heal') {
                        const ally = battle.enemies.filter((x) => x.hp > 0).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0] || e;
                        const healAmt = Math.min(ally.maxHp - ally.hp, Math.round(ally.maxHp * 0.24));
                        ally.hp += healAmt;
                        audio.heal();
                        setBattleLog(`🔥 ${e.name}の『不死鳥の炎羽』!! ${ally.name}のHPが ${healAmt} 回復した！`);
                    } else if (mv === 'forge_purify') {
                        audio.enemyHitParty(); audio.fire();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        aliveHeroes.forEach((h) => {
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const eqB = getHeroEquipBonuses(h);
                            const dmg = Math.max(18, Math.round((e.atk * 1.48 - st.def * 0.42) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.45 : 1.0) * (1 - eqB.magicCut)));
                            h.hp = Math.max(0, h.hp - dmg);
                            bf.atk = 0; bf.def = 0; bf.matk = 0;
                            addHeroLimit(h, 24);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}に${dmg}`);
                        });
                        setBattleLog(`🌋 ${e.name}の『業火の浄化』!! 全補助消去＆紅蓮火柱!! ${hitLog.join(' / ')}`);
                    } else if (mv === 'asura_four_strike') {
                        audio.enemyHitParty(); audio.crit();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        for (let k = 0; k < 4; k++) {
                            const liv = aliveHeroes.filter((x) => x.hp > 0);
                            if (!liv.length) break;
                            const h = liv[Math.floor(Math.random() * liv.length)];
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const dmg = Math.max(12, Math.round((e.atk * 1.05 - st.def * 0.46) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0)));
                            h.hp = Math.max(0, h.hp - dmg);
                            addHeroLimit(h, 14);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}:${dmg}`);
                        }
                        setBattleLog(`🔨 ${e.name}の『阿修羅四連打』!! 四腕の怒涛連撃!! ${hitLog.join(' / ')}`);
                    } else if (mv === 'time_rewind') {
                        const healAmt = Math.min(e.maxHp - e.hp, Math.round(e.maxHp * 0.06));
                        e.hp += healAmt;
                        e.defDown = 0; e.atkDown = 0;
                        audio.magic();
                        setBattleLog(`⏳ ${e.name}の『タイム・リワインド』!! 時を巻き戻し弱体解除＆HPを ${healAmt} 回復した!!`);
                    } else if (mv === 'gravity_press') {
                        audio.enemyHitParty(); audio.dark();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        aliveHeroes.forEach((h) => {
                            const bf = battle.buffs[h.id];
                            const eqB = getHeroEquipBonuses(h);
                            const dmg = Math.max(18, Math.round((h.hp * 0.34 + e.atk * 0.45) * (bf.guard ? 0.48 : 1.0) * (1 - eqB.magicCut * 0.5)));
                            h.hp = Math.max(1, h.hp - dmg);
                            addHeroLimit(h, 24);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}に${dmg}`);
                        });
                        setBattleLog(`🌌 ${e.name}の『グラビティ・プレス』!! 超重力波!! ${hitLog.join(' / ')}`);
                    } else if (mv === 'void_dimension') {
                        audio.enemyHitParty(); audio.dark();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        aliveHeroes.forEach((h) => {
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const eqB = getHeroEquipBonuses(h);
                            const dmg = Math.max(16, Math.round((e.atk * 1.46 - st.def * 0.44) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.46 : 1.0) * (1 - eqB.magicCut)));
                            h.hp = Math.max(0, h.hp - dmg);
                            bf.atk = 0; bf.def = 0; bf.matk = 0;
                            addHeroLimit(h, 24);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}に${dmg}`);
                        });
                        setBattleLog(`🌑 ${e.name}の『ヴォイド・ディメンション』!! 補助効果消去＆虚空星撃!! ${hitLog.join(' / ')}`);
                    } else if (mv === 'mirror_reflect') {
                        e.reflect = 3;
                        e.guarding = true;
                        audio.ice();
                        setBattleLog(`🪞 ${e.name}は『鏡面リフレクト（蒼鏡障壁）』を展開した!!（2Tの間、呪文を跳ね返す！ 物理攻撃で挑もう！）`);
                    } else if (mv === 'mp_drain_chill') {
                        const h = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                        const drain = Math.min(h.mp, 16 + Math.floor(Math.random() * 14));
                        h.mp = Math.max(0, h.mp - drain);
                        audio.ice();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, false);
                        flashHeroCard(h.id, 'hurt');
                        setBattleLog(`🦉 ${e.name}の『凍てつく吸魔翼』！ ${h.name}のMPが ${drain} 奪われた！`);
                    } else if (mv === 'astral_barrier') {
                        e.guarding = true;
                        const healAmt = Math.min(e.maxHp - e.hp, 85);
                        e.hp += healAmt;
                        audio.magic();
                        setBattleLog(`✨ ${e.name}は『星光アストラル障壁』を展開した！（守備UP${healAmt > 0 ? `＆HP+${healAmt}回復` : ''}）`);
                    } else if (mv === 'astral_meteor') {
                        audio.enemyHitParty();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hits = [];
                        for (let k = 0; k < 3; k++) {
                            const livingNow = battle.activeParty.filter((h) => h.hp > 0);
                            if (livingNow.length === 0) break;
                            const h = livingNow[Math.floor(Math.random() * livingNow.length)];
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const eqB = getHeroEquipBonuses(h);
                            const defEff = st.def * (bf.def > 0 ? 1.45 : 1.0);
                            const dmg = Math.max(4, Math.round((e.atk * 0.78 - defEff * 0.45) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.46 : 1.0) * (1 - eqB.magicCut)));
                            h.hp = Math.max(0, h.hp - dmg);
                            addHeroLimit(h, 12);
                            flashHeroCard(h.id, 'hurt');
                            hits.push(`${h.name}に${dmg}`);
                        }
                        setBattleLog(`🌠 ${e.name}の『星屑メテオ・バースト』3連撃!! ${hits.join(' / ')}`);
                    } else if (mv === 'freeze_wave') {
                        // ★ドラクエ名物『いてつく波動』：味方全員のバフをかき消す！
                        audio.magic();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, false);
                        let dispelled = false;
                        aliveHeroes.forEach((h) => {
                            const bf = battle.buffs[h.id];
                            if (bf.atk > 0 || bf.def > 0 || bf.matk > 0) dispelled = true;
                            bf.atk = 0; bf.def = 0; bf.matk = 0;
                        });
                        setBattleLog(`❄️ ${e.name}は『いてつく波動』を放った!! ${dispelled ? '味方全員にかかっていた補助効果がすべてかき消された!!' : 'しかし打ち消す効果はなかった！'}`);
                    } else if (mv === 'drain_roots') {
                        const h = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                        const st = getHeroStats(h);
                        const bf = battle.buffs[h.id];
                        const defEff = st.def * (bf.def > 0 ? 1.45 : 1.0);
                        const dmg = Math.max(10, Math.round((e.atk * 1.32 - defEff * 0.48) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0)));
                        h.hp = Math.max(0, h.hp - dmg);
                        const heal = Math.min(e.maxHp - e.hp, Math.round(dmg * 1.4));
                        e.hp += heal;
                        addHeroLimit(h, 20);
                        audio.enemyHitParty();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, false);
                        flashHeroCard(h.id, 'hurt');
                        setBattleLog(`🩸 ${e.name}の『生命吸収ルート』！ ${h.name}に ${dmg} のダメージ＆HPを ${heal} 吸収した!!`);
                    } else if (mv === 'soul_scale') {
                        const h = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                        const bf = battle.buffs[h.id];
                        const dmg = Math.max(20, Math.round(h.hp * (bf.guard ? 0.30 : 0.58)));
                        h.hp = Math.max(1, h.hp - dmg);
                        bf.atk = 0; bf.def = 0; bf.matk = 0;
                        addHeroLimit(h, 28);
                        audio.magic();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        flashHeroCard(h.id, 'hurt');
                        setBattleLog(`⚖️ ${e.name}の『魂の天秤』!! ${h.name}の魂を裁き ${dmg} の割合ダメージ＆補助効果消去!!`);
                    } else if (mv === 'curse') {
                        const h = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                        const st = getHeroStats(h);
                        const bf = battle.buffs[h.id];
                        const eqB = getHeroEquipBonuses(h);
                        const defEff = st.def * (bf.def > 0 ? 1.45 : 1.0);
                        const dmg = Math.max(8, Math.round((e.atk * 1.22 - defEff * 0.45) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0) * (1 - eqB.magicCut)));
                        h.hp = Math.max(0, h.hp - dmg);
                        h.limit = Math.max(0, (h.limit || 0) - 22);
                        let extra = '';
                        if (!h.poison && !bf.guard && Math.random() < (0.55 * (1 - eqB.poisonResist))) { h.poison = true; extra = ' ☠毒に侵された！'; }
                        audio.enemyHitParty();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, false);
                        flashHeroCard(h.id, 'hurt');
                        setBattleLog(`☠️ ${e.name}の『暗黒の呪い』！ ${h.name}に ${dmg} のダメージ＆必殺ゲージ減少！${extra}`);
                    } else if (['tidal_wave', 'sand_storm', 'needle_rain', 'frost_breath', 'blizzard_nova', 'star_beam', 'fire_breath', 'abyss_wave', 'dragon_breath', 'spore_storm', 'acid_breath', 'solar_flare', 'solar_judgment', 'sand_apocalypse', 'prism_ray', 'absolute_zero', 'avalanche_roar', 'aurora_judgment', 'astral_cannon', 'nebula_surge', 'star_arrow_rain', 'eclipse_flare', 'magma_quake', 'smokestack_burst', 'blue_flare', 'cinder_web', 'blackhole_vortex', 'abyss_gaze_ray', 'chaos_thunder', 'nightmare_trample'].includes(mv)) {
                        audio.enemyHitParty();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, true);
                        const hitLog = [];
                        aliveHeroes.forEach((h) => {
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const defEff = st.def * (bf.def > 0 ? 1.45 : 1.0);
                            const eqB = getHeroEquipBonuses(h);
                            const mult = (mv === 'needle_rain' || mv === 'frost_breath') ? 0.98
                                : ((mv === 'dragon_breath' || mv === 'solar_judgment' || mv === 'sand_apocalypse' || mv === 'absolute_zero' || mv === 'aurora_judgment' || mv === 'astral_cannon' || mv === 'eclipse_flare' || mv === 'smokestack_burst' || mv === 'magma_quake' || mv === 'blackhole_vortex' || mv === 'chaos_thunder') ? 1.64
                                : ((mv === 'blizzard_nova' || mv === 'star_beam' || mv === 'abyss_wave' || mv === 'solar_flare' || mv === 'spore_storm' || mv === 'acid_breath') ? 1.34 : 1.24));
                            const dmg = Math.max(4, Math.round((e.atk * mult - defEff * 0.46) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.44 : 1.0) * (1 - eqB.magicCut)));
                            h.hp = Math.max(0, h.hp - dmg);
                            let ps = '';
                            if ((mv === 'spore_storm' || mv === 'acid_breath') && !h.poison && !bf.guard && Math.random() < (0.40 * (1 - eqB.poisonResist))) {
                                h.poison = true; ps = '(☠毒)';
                            }
                            addHeroLimit(h, 20);
                            flashHeroCard(h.id, 'hurt');
                            hitLog.push(`${h.name}に${dmg}${ps}`);
                        });
                        const labelMap = {
                            tidal_wave: '🌊 怒涛の大津波', sand_storm: '🌪 灼熱の大砂嵐', needle_rain: '🌵 トゲの雨',
                            frost_breath: '❄️ こごえる吹雪', blizzard_nova: '🧊 絶対零度『ブリザードノヴァ』',
                            star_beam: '🌟 古代星光レーザー', fire_breath: '🔥 灼熱のブレス',
                            abyss_wave: '🌑 深淵の暗黒波動『アビスウェーブ』', dragon_breath: '🔥 滅界の終焉ブレス',
                            spore_storm: '☠️ 呪縛の胞子嵐', acid_breath: '🧪 猛毒の砂酸ブレス',
                            solar_flare: '☀️ 太陽フレア砲', solar_judgment: '☀️ 太陽輪の裁き',
                            sand_apocalypse: '🌪️ 滅砂の終焉嵐', prism_ray: '🔷 プリズムレイ', absolute_zero: '❄️ 絶対零度『アブソリュート・ゼロ』', avalanche_roar: '🏔 雪崩の咆哮', aurora_judgment: '🌈 オーロラ・ジャッジメント', astral_cannon: '⚡ アストラル・キャノン', nebula_surge: '🌌 ネビュラサージ', star_arrow_rain: '🏹 星矢の流星雨', eclipse_flare: '🌘 エクリプス・フレア', magma_quake: '🌋 マグマ・クエイク', smokestack_burst: '🏭 煙突噴火・スモークバースト', blue_flare: '💙 蒼炎の極大魔火', cinder_web: '🕸️ 灼熱の黒曜糸', blackhole_vortex: '🌑 ブラックホール・ヴォーテックス', abyss_gaze_ray: '👁️ 深淵の魔眼光', chaos_thunder: '⚡ 混沌の紫雷嵐', nightmare_trample: '🐴 悪夢の黒炎蹂躙'
                        };
                        setBattleLog(`${labelMap[mv] || '全体攻撃'}!! ${e.name}の全体攻撃！ ${hitLog.join(' / ')}`);
                    } else if (mv === 'tentacle_lash' || mv === 'scimitar_dance' || mv === 'root_lash' || mv === 'blade_storm_ice' || mv === 'chrono_claws' || mv === 'hourglass_slash' || mv === 'flame_slash_double' || mv === 'twin_scythe_abyss' || mv === 'kinoko_slap') {
                        audio.enemyHitParty();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, false);
                        const hits = [];
                        for (let k = 0; k < 2; k++) {
                            const livingNow = battle.activeParty.filter((h) => h.hp > 0);
                            if (livingNow.length === 0) break;
                            const h = livingNow[Math.floor(Math.random() * livingNow.length)];
                            const st = getHeroStats(h);
                            const bf = battle.buffs[h.id];
                            const defEff = st.def * (bf.def > 0 ? 1.45 : 1.0);
                            const dmg = Math.max(2, Math.round((e.atk * 0.88 - defEff * 0.5) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0)));
                            h.hp = Math.max(0, h.hp - dmg);
                            addHeroLimit(h, 14);
                            flashHeroCard(h.id, 'hurt');
                            hits.push(`${h.name}に${dmg}`);
                        }
                        setBattleLog(`${e.name}の ${mv === 'tentacle_lash' ? '🐙 連続触手乱打' : (mv === 'root_lash' ? '🌿 巨根なぎ払い' : (mv === 'blade_storm_ice' ? '⚔ 氷刃連舞' : (mv === 'chrono_claws' ? '🦁 星暦連爪撃' : (mv === 'hourglass_slash' ? '⏳ 星暦断罪・砂時計斬' : (mv === 'flame_slash_double' ? '🔥 紅蓮二連斬' : (mv === 'twin_scythe_abyss' ? '💀 終焉の双大鎌連斬' : (mv === 'kinoko_slap' ? '💢「そんなん知らんし！」袋ビンタ連撃' : '⚔ 双曲刀乱舞')))))))}!! ${hits.join(' / ')}`);
                    } else {
                        const h = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                        const st = getHeroStats(h);
                        const bf = battle.buffs[h.id];
                        const atkEff = e.atk * (e.atkDown > 0 ? 0.65 : 1.0);
                        const defEff = st.def * (bf.def > 0 ? 1.45 : 1.0);
                        const powerMult = (mv === 'hell_blade' || mv === 'dark_sword' || mv === 'reaper_scythe' || mv === 'clock_crush' || mv === 'prism_lance' || mv === 'void_cleave' || mv === 'anvil_smash' || mv === 'dimension_grab') ? 1.66 : ((mv === 'mace_slam' || mv === 'crunch' || mv === 'club_smash' || mv === 'ice_lance' || mv === 'dark_bolt' || mv === 'venom_pincer') ? 1.38 : 1.08);
                        const dmg = Math.max(1, Math.round((atkEff * powerMult - defEff * 0.55) * (0.9 + Math.random() * 0.2) * (bf.guard ? 0.48 : 1.0)));
                        h.hp = Math.max(0, h.hp - dmg);
                        addHeroLimit(h, 20);
                        if (bf.guard) audio.guardBlock(); else audio.enemyHitParty();
                        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.playEnemyAttack(e.uid, false);
                        flashHeroCard(h.id, 'hurt');
                        let extra = '';
                        const eqBp = getHeroEquipBonuses(h);
                        if ((mv === 'poison_spore' || mv === 'poison_sting' || mv === 'venom_pincer') && !h.poison && !bf.guard && Math.random() < (0.40 * (1 - eqBp.poisonResist))) {
                            h.poison = true; extra = ' ☠毒を受けた！';
                        }
                        const mvName = mv === 'hell_blade' ? '🔥 獄炎斬『ヘルブレイド』' : (mv === 'dark_sword' ? '🌑 黒曜魔剣斬' : (mv === 'reaper_scythe' ? '💀 冥砂の大鎌斬り' : (mv === 'venom_pincer' ? '🦂 黄金毒鋏' : (mv === 'clock_crush' ? '⏰ 凍時砕きハンマー' : (mv === 'prism_lance' ? '💠 プリズムランス' : (mv === 'void_cleave' ? '🌌 虚空星斧断ち' : (mv === 'anvil_smash' ? '🔨 神鉄の剛槌' : (mv === 'dimension_grab' ? '🌀 次元の巨手' : (mv === 'bounce' ? '体当たり' : (mv === 'horn' ? 'ツノ突き' : (mv === 'poison_spore' ? 'どくのほうし' : (mv === 'poison_sting' ? 'どくばり' : (mv === 'mace_slam' ? '鉄球スマッシュ' : '攻撃')))))))))))));
                        setBattleLog(`${e.name}の ${mvName}！ ${h.name}に ${dmg} のダメージ！${extra}`);
                    }
                }
                renderBattleUI();
                await waitMs(680);
            }
        }

        battle.activeParty.forEach((h) => {
            if (h.hp > 0) {
                const eqBr = getHeroEquipBonuses(h);
                if (eqBr.regenHp > 0 && h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + eqBr.regenHp);
            }
            if (h.hp > 0 && h.poison) h.hp = Math.max(1, h.hp - Math.max(2, Math.round(h.maxHp * 0.06)));
            if (battle.buffs[h.id].atk > 0) battle.buffs[h.id].atk--;
            if (battle.buffs[h.id].def > 0) battle.buffs[h.id].def--;
            if (battle.buffs[h.id].matk > 0) battle.buffs[h.id].matk--;
        });
        battle.enemies.forEach((e) => {
            if (e.defDown > 0) e.defDown--;
            if (e.atkDown > 0) e.atkDown--;
            if (e.reflect > 0) e.reflect--;
            if (e.forgeCounter > 0) e.forgeCounter--;
        });

        if (battle.enemies.every((e) => e.hp <= 0)) {
            let totalExp = 0, totalGold = 0, drops = [], defeatedCount = 0;
            battle.enemies.forEach((e) => {
                if (e.fled) return; // ★逃げ出した敵からは経験値・ゴールド・ドロップを得られない！
                defeatedCount++;
                totalExp += e.exp; totalGold += e.gold;
                if (e.drop && Math.random() < 0.26) { giveItem(e.drop, 1); drops.push(CORE.ITEMS[e.drop].name); }
            });

            if (defeatedCount === 0) {
                setBattleLog('💨 魔物たちは みんな逃げ出してしまった……（0 EXP / 0 G）');
                renderBattleUI();
                await waitMs(950);
                endBattle(false);
                return;
            }

            state.gold += totalGold;
            state.totalGoldEarned += totalGold;
            if (state.mealBuff && state.mealBuff.battles > 0) {
                state.mealBuff.battles--;
                if (state.mealBuff.battles <= 0) state.mealBuff = null;
            }
            battle.inVictory = true;
            audio.chest();
            setBattleLog(`🎉 勝利！ ${totalExp} EXP と ${totalGold} G を手に入れた！${drops.length ? ` 宝箱から【${drops.join('・')}】！` : ''}`);
            renderBattleUI();
            await waitMs(1050);

            const lvUpSummary = [];
            for (let pi = 0; pi < state.party.length; pi++) {
                const h = state.party[pi];
                if (h.hp <= 0 && !battle.isBoss) continue;
                const gainExp = totalExp > 0 ? (pi < 4 ? totalExp : Math.max(1, Math.round(totalExp * 0.75))) : 0;
                h.exp += gainExp;
                const startLv = h.lv;
                const allLearned = [];
                while (h.exp >= expForLevel(h.lv + 1) && h.lv < 200) {
                    h.lv++;
                    const def = CORE.HERO_DEFS[h.id];
                    h.maxHp += def.growth.hp;
                    h.maxMp += def.growth.mp;
                    // ★レベルアップでHP・MP全回復＆毒も全快!!
                    h.hp = h.maxHp;
                    h.mp = h.maxMp;
                    h.poison = false;
                    h.baseAtk += def.growth.atk; h.baseDef += def.growth.def;
                    h.baseSpd += def.growth.spd; h.baseMatk += def.growth.matk;
                    const learned = def.learn.filter((l) => l.lv === h.lv).map((l) => CORE.SKILLS[l.id].name);
                    if (learned.length) allLearned.push(...learned);
                    if (!battle.skipNow) {
                        audio.levelUp();
                        flashHeroCard(h.id, 'healed');
                        setBattleLog(`⭐ ${h.name}は レベル ${h.lv} に上がった!! HP・MPが全回復した!!${learned.length ? ` ✨【${learned.join('・')}】を覚えた!!` : ''}`);
                        renderBattleUI();
                        await waitMs(1100);
                    }
                }
                if (h.lv > startLv) {
                    lvUpSummary.push(`${h.name} Lv${h.lv}${allLearned.length ? `(+${allLearned.join('・')})` : ''}`);
                }
            }
            const wasSkipped = !!(battle && battle.skipNow);
            const cb = battle.onVictory;
            endBattle(true);
            if (wasSkipped && lvUpSummary.length > 0) {
                audio.levelUp();
                warpToast = { text: `⭐ LvUP完了！ ${lvUpSummary.join(' / ')}`, timer: 110, isRed: false };
            }
            if (cb) cb();
            return;
        }

        if (battle.activeParty.every((h) => h.hp <= 0)) {
            // ★馬車に生きている仲間がいれば緊急参戦!!（ドラクエ名物・総力戦！）
            const aliveBenchIdxs = [];
            for (let bi = 4; bi < state.party.length; bi++) {
                if (state.party[bi].hp > 0) aliveBenchIdxs.push(bi);
            }
            if (aliveBenchIdxs.length > 0) {
                const joinedNames = [];
                for (let k = 0; k < aliveBenchIdxs.length && k < 4; k++) {
                    const bi = aliveBenchIdxs[k];
                    const tmp = state.party[k];
                    state.party[k] = state.party[bi];
                    state.party[bi] = tmp;
                    if (!battle.buffs[state.party[k].id]) {
                        battle.buffs[state.party[k].id] = { atk: 0, def: 0, matk: 0, guard: false };
                    }
                    joinedNames.push(state.party[k].name);
                }
                battle.activeParty = state.party.slice(0, 4);
                audio.secret();
                setBattleLog(`🐴 前衛が倒れた!! 馬車から【${joinedNames.join('・')}】が緊急参戦した!!`);
                renderBattleUI();
                joinedNames.forEach((_, idx) => {
                    if (battle.activeParty[idx]) flashHeroCard(battle.activeParty[idx].id, 'healed');
                });
                await waitMs(1250);
                battle.commands = [];
                advanceInputHero(0);
                return;
            }
            setBattleLog('……ブレイバーたちは 全滅してしまった！ 教会へ運ばれる……');
            await waitMs(1350);
            state.gold = Math.floor(state.gold * 0.5);
            state.party.forEach((h) => { h.hp = h.maxHp; h.mp = h.maxMp; h.poison = false; h.limit = 0; });
            endBattle(false);
            doWarp('arcadia_church', 6, 4, 'up', '星光の教会へ運ばれた…');
            return;
        }

        battle.commands = [];
        advanceInputHero(0);
    }

    function pickLivingEnemy(prefIdx) {
        if (battle.enemies[prefIdx] && battle.enemies[prefIdx].hp > 0) return battle.enemies[prefIdx];
        return battle.enemies.find((e) => e.hp > 0) || null;
    }

    function flashEnemy(uid) {
        const el = document.getElementById('b-en-' + uid);
        if (!el) return;
        el.classList.add('hit');
        setTimeout(() => el.classList.remove('hit'), 180);
    }

    function endBattle(won) {
        cancelBattleWait();
        if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.stop();
        battle = null;
        encounterSteps = 0;
        document.getElementById('battle-overlay').classList.add('hidden');
        document.getElementById('battle-cutin').classList.add('hidden');
        const topSkip = document.getElementById('cmd-skip');
        if (topSkip) topSkip.style.display = 'none';
        const logSkip = document.getElementById('battle-log-skip');
        if (logSkip) logSkip.classList.add('hidden');
        mode = 'explore';
        const m = getCurMap();
        if (m && m.bgm) audio.playBgm(m.bgm);
        if (won) saveGame('auto');
        refreshFieldHUD();
    }

    window.DQ_BATTLE = {
        selectTarget(i) {
            if (!battle || !battle.enemies[i] || battle.enemies[i].hp <= 0) return;
            battle.targetEnemyIdx = i;
            audio.blip();
            renderBattleUI();
        },
        toggleSpeed() {
            if (!battle) return;
            battle.fast = !battle.fast;
            document.getElementById('cmd-spd').textContent = battle.fast ? '⏩ 速度:高速' : '⏩ 速度:通常';
            audio.blip();
        },
        skip() {
            if (!battle) return;
            battle.skipNow = true;
            const cutin = document.getElementById('battle-cutin');
            if (cutin) cutin.classList.add('hidden');
            audio.blip();
            cancelBattleWait();
        },
        openSwap() {
            if (!battle || battle.phase !== 'input' || state.party.length <= 4) return;
            audio.blip();
            // デフォルトで馬車の最初の生存メンバー（全員倒れていればindex 4）を選択
            if (!state.party[battle.swapBenchIdx] || battle.swapBenchIdx < 4) {
                let defIdx = 4;
                for (let bi = 4; bi < state.party.length; bi++) {
                    if (state.party[bi].hp > 0) { defIdx = bi; break; }
                }
                battle.swapBenchIdx = defIdx;
            }
            this.renderSwapPanel();
        },
        pickSwapBench(bi) {
            if (!battle || battle.phase !== 'input' || bi < 4 || bi >= state.party.length) return;
            battle.swapBenchIdx = bi;
            audio.blip();
            this.renderSwapPanel();
        },
        renderSwapPanel() {
            if (!battle || battle.phase !== 'input' || state.party.length <= 4) return;
            const sub = document.getElementById('battle-subpanel');
            const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
            const selBench = state.party[battle.swapBenchIdx] || state.party[4];
            setBattleLog(`🐴 馬車いれかえ（ターン消費なし）：【${selBench.name}】を前衛の誰と交代する？`);

            const benchBtns = [];
            for (let bi = 4; bi < state.party.length; bi++) {
                const bh = state.party[bi];
                const isSel = (bi === battle.swapBenchIdx);
                const deadCls = bh.hp <= 0 ? 'dead' : '';
                const lbTag = (bh.limit || 0) >= 100 ? ' 🔥' : '';
                benchBtns.push(`<button type="button" class="swap-pick-btn ${isSel ? 'selected' : ''} ${deadCls}" onclick="DQ_BATTLE.pickSwapBench(${bi})">
                    <img src="${faces[bh.id] || ''}" alt="${bh.name}">
                    <span>${bh.name} <span style="color:#86efac;">HP${bh.hp}/${bh.maxHp}</span> <span style="color:#7dd3fc;">MP${bh.mp}</span>${lbTag}</span>
                </button>`);
            }

            const frontBtns = [];
            for (let fi = 0; fi < Math.min(4, state.party.length); fi++) {
                const fh = state.party[fi];
                const deadCls = fh.hp <= 0 ? 'dead' : '';
                const curTag = (fi === battle.turnIdx) ? '▶' : '';
                frontBtns.push(`<button type="button" class="swap-pick-btn ${deadCls}" onclick="DQ_BATTLE.execSwap(${fi})">
                    <img src="${faces[fh.id] || ''}" alt="${fh.name}">
                    <span>${curTag}${fh.name} ${fh.hp <= 0 ? '💀' : `HP${fh.hp}/${fh.maxHp}`}</span>
                </button>`);
            }

            sub.innerHTML = `<div class="swap-panel-box">
                <div class="swap-row"><span class="swap-row-lbl">🐴 控え:</span>${benchBtns.join('')}</div>
                <div class="swap-row"><span class="swap-row-lbl">⚔ 交代先:</span>${frontBtns.join('')}<button type="button" class="dq-btn sm" onclick="DQ_BATTLE.clearSub()">✕ やめる</button></div>
            </div>`;
        },
        execSwap(frontIdx) {
            if (!battle || battle.phase !== 'input') return;
            const benchIdx = battle.swapBenchIdx;
            if (frontIdx < 0 || frontIdx >= 4 || benchIdx < 4 || benchIdx >= state.party.length) return;

            const outHero = state.party[frontIdx];
            const inHero = state.party[benchIdx];
            // 入れ替え後に前衛全員が戦闘不能になってしまうケースだけ防止
            const simFront = state.party.slice(0, 4);
            simFront[frontIdx] = inHero;
            if (simFront.every((h) => h.hp <= 0)) {
                audio.cancel();
                setBattleLog('⚠️ 前衛全員が戦闘不能になる入れ替えはできません！');
                return;
            }

            // state.party をスワップ＆battle.activeParty 同期
            state.party[frontIdx] = inHero;
            state.party[benchIdx] = outHero;
            battle.activeParty = state.party.slice(0, 4);
            if (!battle.buffs[inHero.id]) {
                battle.buffs[inHero.id] = { atk: 0, def: 0, matk: 0, guard: false };
            }
            battle.buffs[inHero.id].guard = false;

            // コマンド整合性のため先頭の生存前衛から入力を再開
            battle.commands = [];
            audio.confirm();
            advanceInputHero(0);
            const cur = battle.activeParty[battle.turnIdx];
            const lbTip = (cur && cur.limit >= 100) ? ' 🔥【ひっさつ】発動可能!!' : '';
            setBattleLog(`🔄 【${outHero.name}】⇄【${inHero.name}】を交代！（ターン消費なし） ▶ ${cur ? `${cur.name}（${cur.job}）はどうする？${lbTip}` : ''}`);
            flashHeroCard(inHero.id, 'healed');
        },
        undoHero() {
            if (!battle || battle.phase !== 'input' || battle.commands.length === 0) return;
            const prev = battle.commands.pop();
            const prevIdx = battle.activeParty.indexOf(prev.hero);
            audio.cancel();
            advanceInputHero(Math.max(0, prevIdx));
        },
        clearSub() {
            if (!battle) return;
            document.getElementById('battle-subpanel').innerHTML = '';
            const h = battle.activeParty[battle.turnIdx];
            if (h) setBattleLog(`▶ ${h.name}（${h.job}）はどうする？`);
        },
        chooseCmd(kind) {
            if (!battle || battle.phase !== 'input') return;
            const h = battle.activeParty[battle.turnIdx];
            const sub = document.getElementById('battle-subpanel');
            audio.blip();

            if (kind === 'run') {
                if (battle.isBoss) {
                    setBattleLog('ボス戦からは逃げられない!!');
                    return;
                }
                // ★1人目の「逃げる」選択だけで即座にパーティ全体の逃走を実行！
                battle.commands = [{ hero: h, type: 'run', targetIdx: 0 }];
                executeBattleRound();
                return;
            }
            if (kind === 'atk' || kind === 'def') {
                battle.commands.push({ hero: h, type: kind, targetIdx: battle.targetEnemyIdx });
                advanceInputHero(battle.turnIdx + 1);
            } else if (kind === 'limit') {
                if ((h.limit || 0) < 100) { setBattleLog(`${h.name}の必殺ゲージがまだ溜まっていない！`); return; }
                const lb = CORE.LIMIT_BREAKS[h.id];
                setBattleLog(`🔥 ${lb.name}：${lb.desc}`);
                sub.innerHTML = `<div style="display:flex;gap:6px;align-items:center;">
                    <button type="button" class="dq-btn gold sm" onclick="DQ_BATTLE.confirmLimit()">🔥 必殺技を発動する！(消費MP 0)</button>
                    <button type="button" class="dq-btn sm" onclick="DQ_BATTLE.clearSub()">✕ やめる</button>
                </div>`;
            } else if (kind === 'skill' || kind === 'spell') {
                const list = getHeroSkills(h).filter((s) => s.kind === kind);
                if (list.length === 0) { setBattleLog(`${h.name}はまだ${kind === 'skill' ? 'とくぎ' : 'じゅもん'}を覚えていない！`); return; }
                setBattleLog(`${kind === 'skill' ? '⚡ とくぎ' : '✨ じゅもん'}を選択（${h.name} 残りMP: ${h.mp}/${h.maxMp}）`);
                sub.innerHTML = list.map((sk) => {
                    const elemLbl = CORE.ELEM_LABELS[sk.elem] || '';
                    const mpTxt = sk.mp > 0 ? `MP ${sk.mp}` : 'MP 0';
                    return `<button type="button" class="skill-pick-btn" ${h.mp >= sk.mp ? '' : 'disabled'} onclick="DQ_BATTLE.pickSkill('${sk.id}')">
                        <span><b>${sk.name}</b> <span style="color:#94a3b8;font-size:10px;">${sk.desc}</span></span>
                        <span style="white-space:nowrap;color:#7dd3fc;font-weight:900;">${elemLbl} ${mpTxt}</span>
                    </button>`;
                }).join('') + `<button type="button" class="dq-btn sm" style="align-self:flex-start;" onclick="DQ_BATTLE.clearSub()">✕ 戻る</button>`;
            } else if (kind === 'item') {
                const usable = Object.keys(state.inventory).filter((id) => state.inventory[id] > 0 && CORE.ITEMS[id] && CORE.ITEMS[id].cat === 'item' && !CORE.ITEMS[id].warp && !CORE.ITEMS[id].permStat);
                if (usable.length === 0) { setBattleLog('戦闘中に使える道具がない！'); return; }
                setBattleLog('🧪 使うどうぐを選んでください');
                sub.innerHTML = usable.map((id) => {
                    const it = CORE.ITEMS[id];
                    return `<button type="button" class="skill-pick-btn" onclick="DQ_BATTLE.pickItem('${id}')">
                        <span><b>${it.name}</b> <span style="color:#94a3b8;font-size:10px;">${it.desc}</span></span>
                        <span style="color:#fde047;font-weight:900;">×${state.inventory[id]}</span>
                    </button>`;
                }).join('') + `<button type="button" class="dq-btn sm" style="align-self:flex-start;" onclick="DQ_BATTLE.clearSub()">✕ 戻る</button>`;
            }
        },
        confirmLimit() {
            const h = battle.activeParty[battle.turnIdx];
            battle.commands.push({ hero: h, type: 'limit', targetIdx: battle.targetEnemyIdx });
            advanceInputHero(battle.turnIdx + 1);
        },
        pickSkill(skId) {
            const h = battle.activeParty[battle.turnIdx];
            const sk = CORE.SKILLS[skId];
            if (sk.target === 'ally' || sk.target === 'dead') {
                const sub = document.getElementById('battle-subpanel');
                setBattleLog(`${sk.name} を誰に使う？`);
                sub.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                    battle.activeParty.map((a, ai) =>
                        `<button type="button" class="dq-btn gold sm" onclick="DQ_BATTLE.confirmSkill('${skId}',${ai})">${a.name} (HP ${a.hp}/${a.maxHp})</button>`
                    ).join('') + `<button type="button" class="dq-btn sm" onclick="DQ_BATTLE.clearSub()">✕ 戻る</button></div>`;
            } else {
                battle.commands.push({ hero: h, type: 'skill', skill: sk, targetIdx: battle.targetEnemyIdx });
                advanceInputHero(battle.turnIdx + 1);
            }
        },
        confirmSkill(skId, allyIdx) {
            const h = battle.activeParty[battle.turnIdx];
            battle.commands.push({ hero: h, type: 'skill', skill: CORE.SKILLS[skId], allyTarget: battle.activeParty[allyIdx], targetIdx: battle.targetEnemyIdx });
            advanceInputHero(battle.turnIdx + 1);
        },
        pickItem(itemId) {
            const sub = document.getElementById('battle-subpanel');
            setBattleLog(`${CORE.ITEMS[itemId].name} を誰に使う？`);
            sub.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                battle.activeParty.map((a, ai) =>
                    `<button type="button" class="dq-btn gold sm" onclick="DQ_BATTLE.confirmItem('${itemId}',${ai})">${a.name} (HP ${a.hp}/${a.maxHp})</button>`
                ).join('') + `<button type="button" class="dq-btn sm" onclick="DQ_BATTLE.clearSub()">✕ 戻る</button></div>`;
        },
        confirmItem(itemId, allyIdx) {
            const h = battle.activeParty[battle.turnIdx];
            battle.commands.push({ hero: h, type: 'item', itemId, allyTarget: battle.activeParty[allyIdx] });
            advanceInputHero(battle.turnIdx + 1);
        }
    };

    // =========================================================================
    // 7. MENU / SAVE / LOAD / PARTY TALK / UI ACTIONS
    // =========================================================================
    function refreshFieldHUD() {
        if (!state) return;
        const m = getCurMap();
        document.getElementById('hud-loc').textContent = m ? m.name : '';
        document.getElementById('hud-gold').textContent = `💰 ${state.gold}G`;
        document.getElementById('hud-medal').textContent = `🏅 ${state.medals}`;
        const pctEl = document.getElementById('hud-pct');
        if (pctEl) {
            const cp = calcCompletion(state);
            pctEl.textContent = `🏆 ${cp.pct}%`;
            pctEl.style.color = cp.pct >= 100 ? '#fde047' : '#a3e635';
        }
        const bfEl = document.getElementById('hud-buff');
        bfEl.textContent = (state.mealBuff && state.mealBuff.battles > 0)
            ? (state.mealBuff.stat === 'atk' ? `🍖攻UP(${state.mealBuff.battles})` : `🌶速UP(${state.mealBuff.battles})`)
            : '';

        const strip = document.getElementById('field-party-strip');
        strip.innerHTML = state.party.slice(0, 4).map((h) => {
            const cls = h.hp <= 0 ? 'dead' : (h.hp < h.maxHp * 0.35 ? 'low' : '');
            return `<div class="mini-hero ${cls}">
                <div style="display:flex;justify-content:space-between;"><span>${h.name}</span><span>Lv${h.lv}</span></div>
                <div>HP ${h.hp}/${h.maxHp} MP ${h.mp}</div>
            </div>`;
        }).join('');
    }

    function openMenuTab(tab) {
        if (!state) return;
        mode = 'modal';
        document.getElementById('modal-overlay').classList.remove('hidden');
        document.getElementById('modal-title').textContent = '📋 冒険メニュー';
        const tabDefs = [
            ['status', 'ステータス・装備'], ['map', '🗺 マップ'], ['item', 'どうぐ'], ['spell', 'じゅもん'],
            ['memo', 'ぼうけんメモ'], ['rura', 'ルーラ'], ['save', 'セーブ']
        ];
        document.getElementById('modal-tabs').innerHTML = tabDefs.map(([k, lbl]) =>
            `<button type="button" class="tab-btn ${k === tab ? 'active' : ''}" onclick="DQ_UI.openMenu('${k}')">${lbl}</button>`
        ).join('');

        if (tab !== 'map' && window.DQ_MAP_VIEWER) window.DQ_MAP_VIEWER.close();
        const body = document.getElementById('modal-body');
        if (tab === 'status') {
            const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
            let html = state.party.length > 4
                ? `<div style="margin-bottom:8px;padding:6px 10px;background:#0f172a;border:1px solid #38bdf8;border-radius:7px;font-size:11px;color:#bae6fd;">🐴 <b>馬車パーティ編成：</b>先頭4人がバトルに参加します（控えの仲間も75%の経験値を獲得！）。「前衛へ／控えへ」で自由に入れ替えられます！</div>`
                : '';
            html += `<div class="grid-2">`;
            state.party.forEach((h, hi) => {
                const st = getHeroStats(h);
                const isFront = hi < 4;
                const eqName = (slot) => (h.equip[slot] && CORE.ITEMS[h.equip[slot]]) ? CORE.ITEMS[h.equip[slot]].name : 'なし';
                const swapBtn = (state.party.length > 4)
                    ? (isFront
                        ? `<button type="button" class="dq-btn sm" onclick="DQ_UI.swapParty(${hi}, 4)">🐴 控えへ</button>`
                        : `<button type="button" class="dq-btn gold sm" onclick="DQ_UI.swapParty(${hi}, 3)">⚔ 前衛へ</button>`)
                    : '';
                html += `<div class="item-row" style="flex-direction:column;align-items:stretch;gap:6px;${isFront ? '' : 'opacity:0.86;border-style:dashed;'}">
                    <div style="display:flex;gap:10px;align-items:center;">
                        <img src="${faces[h.id] || ''}" style="width:52px;height:52px;border-radius:8px;border:2px solid ${isFront ? '#fde047' : '#64748b'};background:#090d1a;">
                        <div>
                            <b style="color:#fde047;">${h.name}</b> <span style="font-size:10px;color:${isFront ? '#4ade80' : '#94a3b8'};">${isFront ? '[前衛]' : '[馬車控え]'}</span>（${h.job}） Lv.${h.lv}<br>
                            <span style="font-size:11px;color:#86efac;">HP ${h.hp}/${h.maxHp}</span> / <span style="font-size:11px;color:#7dd3fc;">MP ${h.mp}/${h.maxMp}</span><br>
                            <span style="font-size:11px;">攻:${st.atk} 守:${st.def} 速:${st.spd} 魔:${st.matk}</span>
                        </div>
                    </div>
                    <div style="font-size:11px;color:#cbd5e1;border-top:1px solid #334155;padding-top:5px;">
                        武器:${eqName('weapon')} ／ 鎧:${eqName('armor')}<br>
                        盾:${eqName('shield')} ／ 装飾:${eqName('acc')}
                    </div>
                    <div style="display:flex;gap:6px;">
                        <button type="button" class="dq-btn sm" style="flex:1;" onclick="DQ_UI.openEquipPicker(${hi})">⚔ 装備変更</button>
                        ${swapBtn}
                    </div>
                </div>`;
            });
            html += `</div>`;
            body.innerHTML = html;
        } else if (tab === 'map') {
            revealAroundPlayer(getCurMap(), state.px, state.py);
            if (window.DQ_MAP_VIEWER) {
                window.DQ_MAP_VIEWER.open(body, {
                    state, allMaps: ALL_MAPS, getTileChar, npcRuntime, isNpcActive, audio
                });
            }
        } else if (tab === 'item') {
            const invKeys = Object.keys(state.inventory).filter((k) => state.inventory[k] > 0 && CORE.ITEMS[k]);
            if (invKeys.length === 0) { body.innerHTML = '<p>どうぐを持っていません。</p>'; return; }
            body.innerHTML = invKeys.map((id) => {
                const it = CORE.ITEMS[id];
                const canUse = it.cat === 'item';
                const baseStr = formatItemBaseStats(it);
                const baseBadge = baseStr ? `<span class="eq-base-badge">${baseStr}</span>` : '';
                const traitBadge = it.trait ? `<span class="eq-trait-badge">★ ${it.trait}</span>` : '';
                return `<div class="item-row">
                    <div><b>${it.name}</b> ×${state.inventory[id]}${baseBadge}${traitBadge}<div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${it.desc}</div></div>
                    ${canUse ? `<button type="button" class="dq-btn gold sm" onclick="DQ_UI.useFieldItem('${id}')">使う</button>` : (it.cat === 'treasure' ? `<span style="font-size:11px;color:#fde047;font-weight:900;">💰 財宝(売${Math.floor(it.price*0.5)}G)</span>` : '<span style="font-size:11px;color:#94a3b8;">装備品</span>')}
                </div>`;
            }).join('');
        } else if (tab === 'spell') {
            let html = '';
            state.party.forEach((h, hi) => {
                const healSkills = getHeroSkills(h).filter((s) => s.type === 'heal' || s.type === 'revive');
                html += `<div style="margin-bottom:8px;"><b>${h.name}</b>（MP ${h.mp}/${h.maxMp}）</div>`;
                if (healSkills.length === 0) html += `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px;">移動中に使える回復呪文はありません。</div>`;
                healSkills.forEach((sk) => {
                    html += `<div class="item-row"><div><b>${sk.name}</b> (MP${sk.mp}) — ${sk.desc}</div>
                        <button type="button" class="dq-btn gold sm" ${h.mp >= sk.mp ? '' : 'disabled'} onclick="DQ_UI.castFieldHeal(${hi},'${sk.id}')">唱える</button></div>`;
                });
            });
            body.innerHTML = html;
        } else if (tab === 'memo') {
            body.innerHTML = `<p style="font-size:12px;color:#94a3b8;margin-bottom:8px;">村人から聞き込んだ大事なヒントや現在の目的が自動で書き留められます！</p>` +
                state.memos.map((m) => `<div class="item-row" style="border-left:4px solid #fde047;">${m.text}</div>`).join('');
        } else if (tab === 'rura') {
            body.innerHTML = `<p style="margin-bottom:8px;">訪れたことのある町へ一瞬で移動できます（ルーラ）！</p>` +
                state.visitedTowns.map((tid) => {
                    const tm = ALL_MAPS[tid];
                    return `<div class="item-row"><div><b>🕊 ${tm ? tm.name : tid}</b></div>
                        <button type="button" class="dq-btn gold sm" onclick="DQ_UI.warpToTown('${tid}')">飛ぶ！</button></div>`;
                }).join('');
        } else if (tab === 'save') {
            renderSaveLoadBody('save');
        }
    }

    function renderSaveLoadBody(action) {
        const body = document.getElementById('modal-body');
        const slots = action === 'load' ? ['auto', '1', '2', '3'] : ['1', '2', '3'];
        let html = `<p style="margin-bottom:10px;">${action === 'save' ? '冒険の書を記録するスロットを選んでください（本編へのBP還元も同時に実行されます！）。' : '続きから遊ぶ冒険の書を選んでください。'}</p>`;
        slots.forEach((sk) => {
            const raw = localStorage.getItem(DQ_SAVE_PREFIX + sk);
            let desc = '（空のスロット）';
            if (raw) {
                try {
                    const d = JSON.parse(raw);
                    const m = ALL_MAPS[d.mapId];
                    const lv = d.party && d.party[0] ? d.party[0].lv : 1;
                    const ts = d.savedAt ? ` （${d.savedAt}）` : '';
                    desc = `第${d.chapter || 1}章 ／ ${m ? m.name : d.mapId} ／ Lv.${lv} ／ 仲間${(d.party || []).length}人 ／ ${d.gold || 0}G${ts}`;
                } catch (e) {}
            }
            const label = sk === 'auto' ? '⚡ オートセーブ' : `📖 ぼうけんのしょ ${sk}`;
            html += `<div class="item-row">
                <div><b>${label}</b><div style="font-size:11px;color:#cbd5e1;">${desc}</div></div>
                ${action === 'save'
                    ? `<button type="button" class="dq-btn gold sm" onclick="DQ_UI.doSave('${sk}')">記録する</button>`
                    : `<button type="button" class="dq-btn gold sm" ${raw ? '' : 'disabled'} onclick="DQ_UI.doLoad('${sk}')">再開する</button>`}
            </div>`;
        });
        body.innerHTML = html;
    }

    // ★第7章・魔王ヴァルゴス討伐エンディング（表クリア：ここから各地の五大秘境＆真の最終章へ！）
    function openEndingOverlay() {
        mode = 'ending';
        audio.playBgm('ending');
        const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
        const bosses = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.bosses) || {};

        const kicker = document.querySelector('#ending-overlay .ending-kicker');
        const title = document.querySelector('#ending-overlay .ending-title');
        if (kicker) kicker.textContent = '✨ MAIN STORY CLEARED — CHAPTER 7 FINALE ✨';
        if (title) title.textContent = '⚔️ ドットクエスト!! 本編クリア!! ⚔️';

        const contBtn = document.getElementById('ending-continue-btn');
        const mainBtn = document.getElementById('ending-main-btn');
        if (contBtn) contBtn.textContent = '🌍 クリア後の世界へ（各地の秘境＆達成率100%を目指す！）';
        if (mainBtn) mainBtn.textContent = '🥊 本編で『魔王ヴァルゴス』を使う！';

        const lineup = document.getElementById('ending-hero-lineup');
        if (lineup) {
            lineup.innerHTML = state.party.map((h) => `
                <div class="hero-badge" style="border-color:#fde047;">
                    <img src="${faces[h.id] || ''}" alt="${h.name}">
                    <div style="color:#fef08a;">${h.name}</div>
                    <div style="font-size:10px;color:#7dd3fc;">Lv.${h.lv} ${h.job}</div>
                </div>
            `).join('');
        }

        const story = document.getElementById('ending-story-body');
        if (story) {
            story.innerHTML =
                `星屑の剣と6人の絆の光が、300年のあいだ境界の闇に囚われていた先代勇者ヴァルゴスの魂を解き放った。<br><br>` +
                `砕け散った『境界のオーブ』から溢れた温かな星光は、アルカディア大陸の空に満天の星空を取り戻し――<br>` +
                `ブレイバー、セレス、ガルド、ピピン、ミラ、そして古代ゴーレム・ゴロスケの冒険は、語り継がれる伝説となった。<br><br>` +
                `<span style="color:#bae6fd;">……だが、砕け散った『境界のオーブ』の波動が、世界各地の果てに封印されていた太古の秘境――` +
                `サハラの南、フロストの北、古代遺跡の東、火山島の東、そして魔王島の東――を呼び覚まし始めていた。</span><br>` +
                `<span style="color:#cbd5e1;font-size:12px;">（さらなる強敵と、まだ見ぬ真の結末へ――ブレイバーたちの冒険は、ここから最終章へと続いてゆく！）</span><br><br>` +
                `<b style="color:#fde047;">Congratulations!! 本編ストーリークリア達成!!</b>`;
        }

        const unlock = document.getElementById('ending-unlock-banner');
        if (unlock) {
            const vFace = bosses.vargos1_face || bosses.vargos1 || '';
            unlock.innerHTML = `
                ${vFace ? `<img src="${vFace}" alt="魔王ヴァルゴス">` : ''}
                <div style="text-align:left;">
                    <div style="font-size:11px;font-weight:900;color:#fde047;letter-spacing:0.08em;">🎉 BACK ALLEY BRAWL 本編連動特典 解放!!</div>
                    <div style="font-size:15px;font-weight:900;color:#ffffff;margin-top:2px;">漆黒の魔王『ヴァルゴス』が本編プレイアブル参戦!!</div>
                    <div style="font-size:11px;color:#e2e8f0;margin-top:2px;">格闘本編のVS・チャレンジモードですぐに使用できます！</div>
                </div>
            `;
        }

        const stats = document.getElementById('ending-stats');
        if (stats) {
            const brv = state.party.find((h) => h.id === 'braver') || state.party[0];
            const cp = calcCompletion(state);
            const mins = Math.floor((state.playSeconds || 0) / 60);
            const secs = Math.floor((state.playSeconds || 0) % 60);
            const tStr = `${mins}分${String(secs).padStart(2, '0')}秒`;
            stats.innerHTML = `
                <span class="ending-stat-pill" style="border-color:#a3e635;color:#bef264;">🏆 達成率: ${cp.pct}%</span>
                <span class="ending-stat-pill">⚔️ 勇者レベル: Lv.${brv ? brv.lv : 1}</span>
                <span class="ending-stat-pill">🏅 小さなメダル: ${state.medals || 0}枚</span>
                <span class="ending-stat-pill">⏱ 冒険時間: ${tStr}</span>
            `;
        }

        document.getElementById('ending-overlay').classList.remove('hidden');
    }

    // ★真・最終エンディング（マザー・キノコ婆撃破 ➔ 平和な日常 ➔ 仲間を庇って初めて本編『BACK ALLEY BRAWL』の路地裏へ!!）
    function openTrueEndingOverlay() {
        mode = 'ending';
        audio.playBgm('ending');
        const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
        const bosses = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.bosses) || {};

        const kicker = document.querySelector('#ending-overlay .ending-kicker');
        const title = document.querySelector('#ending-overlay .ending-title');
        if (kicker) kicker.textContent = '🏆 TRUE GRAND FINALE — COMPLETE 100% 🏆';
        if (title) title.textContent = '🌟 ドットクエスト!! 真・完全制覇!! 🌟';

        const contBtn = document.getElementById('ending-continue-btn');
        const mainBtn = document.getElementById('ending-main-btn');
        if (contBtn) contBtn.textContent = '🌍 アルカディアへ戻る（完全クリア後・再戦＆宝箱回収）';
        if (mainBtn) mainBtn.textContent = '🥊 本編『BACK ALLEY BRAWL』の世界へ！';

        const lineup = document.getElementById('ending-hero-lineup');
        if (lineup) {
            lineup.innerHTML = state.party.map((h) => `
                <div class="hero-badge" style="border-color:#a3e635;">
                    <img src="${faces[h.id] || ''}" alt="${h.name}">
                    <div style="color:#fef08a;">${h.name}</div>
                    <div style="font-size:10px;color:#7dd3fc;">Lv.${h.lv} ${h.job}</div>
                </div>
            `).join('');
        }

        const story = document.getElementById('ending-story-body');
        if (story) {
            story.innerHTML =
                `アルカディア噴水広場の地下深くに眠っていた『腐蝕の始祖菌母 マザー・キノコ婆』がついに打ち倒され、すべての災厄と胞子は星光の中へと霧散した。<br><br>` +
                `陥没した噴水広場も美しく再建され、王様の祝福、親父ゴウの笑い声、そしてセレス・ガルド・ピピン・ミラ・ゴロスケと囲む食卓――<br>` +
                `誰もが待ち望んだ、温かく幸せな平和な日常がようやく訪れた……かに思われた。<br><br>` +
                `<span style="color:#bae6fd;">……しかし、その矢先。消え去ったはずの境界の最後の残滓が突如として空に『時空の裂け目』をこじ開け、仲間たちを呑み込もうと襲いかかった!!<br>` +
                `ブレイバーは迷わず仲間たちを突き飛ばして庇い、ただ一人その裂け目の向こう――ネオンと熱気が渦巻く『路地裏』の世界へと飛ばされてしまうのだった……。</span><br>` +
                `<span style="color:#cbd5e1;font-size:12px;">（そして不思議なことに、消滅したマザー・キノコ婆の最後の胞子と、かつて王都から姿を消したキノコ婆もまた、同じ裂け目からその街へ流れ着いたという――。）</span><br><br>` +
                `<b style="color:#fde047;">――星屑の勇者の大冒険はここに完結し、物語は本編『BACK ALLEY BRAWL』へと繋がる!!<br>Thank you for playing『ドットクエスト!! ～星屑の勇者と境界の門～』100% COMPLETE!!</b>`;
        }

        const unlock = document.getElementById('ending-unlock-banner');
        if (unlock) {
            const mkImg = bosses.mother_kinoko || '';
            unlock.innerHTML = `
                ${mkImg ? `<img src="${mkImg}" alt="マザー・キノコ婆" style="border-color:#a3e635;">` : ''}
                <div style="text-align:left;">
                    <div style="font-size:11px;font-weight:900;color:#bef264;letter-spacing:0.08em;">🍄 100% 完全クリア特別報酬・本編連動フラグ解放!!</div>
                    <div style="font-size:15px;font-weight:900;color:#ffffff;margin-top:2px;">真・親玉『マザー・キノコ婆』本編プレイアブル解放権を獲得!!</div>
                    <div style="font-size:11px;color:#e2e8f0;margin-top:2px;">セーブデータに完全クリア証（bab_unlock_mother_kinoko）を記録しました！</div>
                </div>
            `;
        }

        const stats = document.getElementById('ending-stats');
        if (stats) {
            const brv = state.party.find((h) => h.id === 'braver') || state.party[0];
            const cp = calcCompletion(state);
            const mins = Math.floor((state.playSeconds || 0) / 60);
            const secs = Math.floor((state.playSeconds || 0) % 60);
            const tStr = `${mins}分${String(secs).padStart(2, '0')}秒`;
            stats.innerHTML = `
                <span class="ending-stat-pill" style="border-color:#a3e635;color:#bef264;">🏆 達成率: ${cp.pct}%</span>
                <span class="ending-stat-pill">⚔️ 勇者レベル: Lv.${brv ? brv.lv : 1}</span>
                <span class="ending-stat-pill">🏅 小さなメダル: ${state.medals || 0}枚</span>
                <span class="ending-stat-pill">⏱ 冒険時間: ${tStr}</span>
            `;
        }

        document.getElementById('ending-overlay').classList.remove('hidden');
    }

    window.DQ_UI = {
        openCompletion() {
            if (!state) return;
            audio.blip();
            mode = 'modal';
            const cp = calcCompletion(state);
            document.getElementById('modal-overlay').classList.remove('hidden');
            document.getElementById('modal-title').textContent = `🏆 冒険達成率：${cp.pct}% / 100%`;
            document.getElementById('modal-tabs').innerHTML = '';
            const body = document.getElementById('modal-body');
            const cats = [
                { key: 'main', title: '⚔️ メインストーリー＆魔王討伐（計45%）' },
                { key: 'ex',   title: '🌌 隠しボス＆五大裏秘境 制覇（計35%）' },
                { key: 'fin',  title: '🍄 最終章・噴水陥没迷宮＆真ラスボス（計20%）' }
            ];
            let html = `
                <div style="background:#0f172a;border:2px solid ${cp.pct >= 100 ? '#fde047' : '#38bdf8'};border-radius:10px;padding:10px 12px;margin-bottom:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-weight:900;margin-bottom:6px;">
                        <span style="color:${cp.pct >= 100 ? '#fde047' : '#e2e8f0'};">${cp.pct >= 100 ? '🌟 GRAND COMPLETE!! 完全制覇達成!!' : '完全クリア（100%）までの進捗'}</span>
                        <span style="font-size:18px;color:${cp.pct >= 100 ? '#fde047' : '#a3e635'};">${cp.pct}%</span>
                    </div>
                    <div style="height:12px;background:#1e293b;border-radius:999px;overflow:hidden;border:1px solid #475569;">
                        <div style="width:${cp.pct}%;height:100%;background:linear-gradient(90deg,#38bdf8,#a3e635,#fde047);transition:width 0.3s;"></div>
                    </div>
                </div>
            `;
            cats.forEach((cObj) => {
                const sub = cp.items.filter((x) => x.cat === cObj.key);
                const got = sub.filter((x) => x.ok).reduce((a, b) => a + b.pts, 0);
                const tot = sub.reduce((a, b) => a + b.pts, 0);
                html += `<div style="font-weight:900;color:#fde047;font-size:12px;margin:10px 0 4px;">${cObj.title} — ${got}/${tot}%</div>`;
                sub.forEach((it) => {
                    html += `<div class="item-row" style="padding:5px 8px;border-color:${it.ok ? '#365314' : '#334155'};background:${it.ok ? 'rgba(20,40,18,0.65)' : 'rgba(15,23,42,0.75)'};">
                        <span style="color:${it.ok ? '#bef264' : '#94a3b8'};font-size:12px;">${it.ok ? '✅' : '⬜'} ${it.label}</span>
                        <span style="font-size:11px;font-weight:900;color:${it.ok ? '#fde047' : '#64748b'};">+${it.pts}%</span>
                    </div>`;
                });
            });
            body.innerHTML = html;
        },
        continueAfterEnding() {
            document.getElementById('ending-overlay').classList.add('hidden');
            audio.confirm();
            state.party.forEach((h) => { h.hp = h.maxHp; h.mp = h.maxMp; h.poison = false; });
            mode = 'explore';
            doWarp('arcadia_town', 16, 14, 'up', '✨ 平和を取り戻した王都アルカディアへ凱旋!!');
        },
        openSignCloseup() { openSignCloseup(); },
        closeSignView() { closeSignView(); },
        startNewGame() {
            if (!isBitBraverUnlocked()) { showLock(); return; }
            audio.init(); audio.confirm();
            state = createFreshState();
            trail = [{ x: state.px, y: state.py, dir: state.dir }];
            initMapNpcRuntime(ALL_MAPS[state.mapId]);
        initMapGimmicks(ALL_MAPS[state.mapId]);
            revealAroundPlayer(ALL_MAPS[state.mapId], state.px, state.py);
            encounterSteps = 0;
            document.getElementById('title-overlay').classList.add('hidden');
            mode = 'explore';
            audio.playBgm('town');
            refreshFieldHUD();
            showDialog([
                { sp: 'braver', name: 'ブレイバー', text: '大変だ!! 昨夜、魔王ヴァルゴスの軍勢がアルカディア城を襲ったらしい……！' },
                { sp: 'braver', name: 'ブレイバー', text: 'まずは北の『アルカディア城』で王様の話を聞こう！' }
            ]);
        },
        openSaveLoad(action) {
            if (action === 'load' && !isBitBraverUnlocked()) { showLock(); return; }
            audio.init(); audio.blip();
            mode = 'modal';
            document.getElementById('modal-overlay').classList.remove('hidden');
            document.getElementById('modal-title').textContent = action === 'save' ? '📖 ぼうけんのしょに記録' : '📖 ぼうけんのしょを選ぶ（つづきから）';
            document.getElementById('modal-tabs').innerHTML = '';
            renderSaveLoadBody(action);
        },
        doSave(sk) {
            const bp = saveGame(sk);
            audio.confirm();
            renderSaveLoadBody('save');
            updateContinueButtonUI();
            const note = bp > 0 ? `（本編へ +${bp} BP 還元しました！）` : '';
            alert(`ぼうけんのしょ ${sk} に記録しました！${note}`);
        },
        doLoad(sk) {
            if (loadGame(sk)) {
                audio.confirm();
            } else {
                audio.cancel();
                alert('このスロットの冒険の書を読み込めませんでした。');
            }
        },
        openMenu(tab) {
            if (mode !== 'explore' && mode !== 'modal') return;
            audio.blip(); openMenuTab(tab);
        },
        closeModal() {
            audio.cancel();
            if (window.DQ_MAP_VIEWER) window.DQ_MAP_VIEWER.close();
            document.getElementById('modal-overlay').classList.add('hidden');
            mode = state ? 'explore' : 'title';
            refreshFieldHUD();
        },
        advanceDialog() { renderNextDialog(); },
        skipDialog() {
            audio.blip();
            if (mode === 'cutscene' && cutscene) {
                applyCutsceneFlagsOnly((cutscene.steps || []).slice(cutscene.idx));
                cutscene = null;
                const csSkip = document.getElementById('cutscene-skip-btn');
                if (csSkip) csSkip.classList.add('hidden');
                mode = 'dialog';
            }
            if (mode !== 'dialog') return;
            skippingDialog = true;
            renderNextDialog();
        },
        partyTalk() {
            if (mode !== 'explore' || !state) return;
            const kex = window.DQ_MAPS_KINOKO_EX && window.DQ_MAPS_KINOKO_EX.getPartyTalkKinokoEx(state);
            const abx = (kex && kex.length) ? kex : (window.DQ_MAPS_ABYSS_EX && window.DQ_MAPS_ABYSS_EX.getPartyTalkAbyssEx(state));
            const vex = (abx && abx.length) ? abx : (window.DQ_MAPS_VULCAN_EX && window.DQ_MAPS_VULCAN_EX.getPartyTalkVulcanEx(state));
            const aex = (vex && vex.length) ? vex : (window.DQ_MAPS_ASTRAL_EX && window.DQ_MAPS_ASTRAL_EX.getPartyTalkAstralEx(state));
            const fex = (aex && aex.length) ? aex : (window.DQ_MAPS_FROST_EX && window.DQ_MAPS_FROST_EX.getPartyTalkFrostEx(state));
            const dex = (fex && fex.length) ? fex : (window.DQ_MAPS_DESERT_EX && window.DQ_MAPS_DESERT_EX.getPartyTalkDesertEx(state));
            const ch67 = (dex && dex.length) ? dex : (window.DQ_MAPS_CH67 && window.DQ_MAPS_CH67.getPartyTalkCh67(state));
            const ch45 = window.DQ_MAPS_CH45 && window.DQ_MAPS_CH45.getPartyTalkCh45(state);
            const ch23 = window.DQ_MAPS_CH23 && window.DQ_MAPS_CH23.getPartyTalkCh23(state);
            const lines = (ch67 && ch67.length) ? ch67 : ((ch45 && ch45.length) ? ch45 : ((ch23 && ch23.length) ? ch23 : window.DQ_MAPS_CH1.getPartyTalk(state)));
            showDialog(lines);
        },
        stayInn(price) {
            if (state.gold < price) { audio.cancel(); alert('ゴールドが足りません！'); return; }
            state.gold -= price;
            state.party.forEach((h) => { h.hp = h.maxHp; h.mp = h.maxMp; h.poison = false; });
            document.getElementById('modal-overlay').classList.add('hidden');
            mode = 'explore';
            const curtain = document.getElementById('fade-curtain');
            curtain.textContent = '🌙 ぐっすりお休み中…… ♪';
            curtain.classList.add('show');
            audio.inn();
            setTimeout(() => {
                curtain.classList.remove('show'); curtain.textContent = '';
                refreshFieldHUD();
                saveGame('auto');
                showDialog([{ sp: null, name: '宿屋の女将', text: 'おはようございます！ ゆうべは よく おやすみになられましたね！ 全員のHPとMPが全回復しましたよ♪ いってらっしゃいませ！' }]);
            }, 1600);
        },
        eatMeal(menuId, mealId) {
            const meal = (CORE.EATERY_MENUS[menuId] || []).find((m) => m.id === mealId);
            if (!meal) return;
            if (state.gold < meal.price) { audio.cancel(); alert('ゴールドが足りません！'); return; }
            state.gold -= meal.price;
            state.party.forEach((h) => {
                if (h.hp > 0) {
                    h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * meal.hpPct));
                    h.mp = Math.min(h.maxMp, h.mp + Math.round(h.maxMp * meal.mpPct));
                }
            });
            if (meal.buff) state.mealBuff = Object.assign({}, meal.buff);
            audio.heal();
            document.getElementById('modal-overlay').classList.add('hidden');
            mode = 'explore';
            refreshFieldHUD();
            showDialog([{ sp: 'braver', name: '食事処ブレイズ', text: meal.msg }]);
        },
        renderShopTab,
        buyItem(id) {
            const it = CORE.ITEMS[id];
            if (!it || state.gold < it.price) { audio.cancel(); return; }
            state.gold -= it.price;
            giveItem(id, 1);
            audio.confirm();
            renderShopTab('buy');
            refreshFieldHUD();
        },
        sellItem(id, price) {
            if ((state.inventory[id] || 0) <= 0) return;
            state.inventory[id]--;
            state.gold += price;
            audio.confirm();
            renderShopTab('sell');
            refreshFieldHUD();
        },
        churchCure() {
            if (state.gold < 10) { audio.cancel(); alert('お布施(10G)が足りません！'); return; }
            state.gold -= 10;
            state.party.forEach((h) => { if (h.hp <= 0) h.hp = h.maxHp; h.poison = false; });
            audio.heal();
            refreshFieldHUD();
            alert('全員の毒と戦闘不能が清められました！');
        },
        claimMedal(cnt) {
            const rw = CORE.MEDAL_REWARDS.find((r) => r.count === cnt);
            if (!rw || state.medalsClaimed[cnt] || state.medals < cnt) return;
            state.medalsClaimed[cnt] = true;
            giveItem(rw.itemId, 1);
            audio.secret();
            alert(`🏅 おめでとう！【${rw.name}】を手に入れた！`);
            openService({ service: { type: 'medal', greeting: 'ホッホッホ！まだまだ集めるのじゃぞ！' } });
        },
        swapParty(i, j) {
            if (!state || i < 0 || j < 0 || i >= state.party.length || j >= state.party.length) return;
            const tmp = state.party[i]; state.party[i] = state.party[j]; state.party[j] = tmp;
            audio.confirm(); saveGame('auto'); refreshFieldHUD(); openMenuTab('status');
        },
        setShopCompare(pi) {
            window._shopCompareIdx = pi;
            audio.blip();
            renderShopTab('buy');
        },
        openEquipPicker(heroIdx) {
            const h = state.party[heroIdx] || state.party[0];
            if (!h) return;
            const body = document.getElementById('modal-body');
            const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
            const st = getHeroStats(h);
            const slots = [['weapon', '⚔ 武器'], ['armor', '🛡 鎧・服'], ['shield', '🔰 盾'], ['acc', '💍 装飾品']];

            // Top Header: Quick Hero Switcher + Live Current Stats Bar
            let html = `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                    <button type="button" class="dq-btn sm" onclick="DQ_UI.openMenu('status')">← ステータスへ戻る</button>
                    ${state.party.map((ph, pi) => `<button type="button" class="tab-btn ${pi === heroIdx ? 'active' : ''}" onclick="DQ_UI.openEquipPicker(${pi})">${ph.name}</button>`).join('')}
                </div>
                <span style="font-size:11px;color:#94a3b8;"><span style="color:#86efac;">▲緑＝上昇</span> ／ <span style="color:#fca5a5;">▼赤＝低下</span></span>
            </div>`;

            html += `<div class="eq-hero-bar">
                <div style="display:flex;align-items:center;gap:9px;">
                    <img src="${faces[h.id] || ''}" style="width:42px;height:42px;border-radius:7px;border:2px solid #fde047;background:#090d1a;object-fit:cover;">
                    <div>
                        <b style="color:#fde047;">${h.name}</b> <span style="font-size:11px;color:#cbd5e1;">（${h.job} Lv.${h.lv}）</span>
                        <div class="eq-stat-pills" style="margin-top:3px;">
                            <span class="eq-stat-pill">⚔攻 ${st.atk}</span>
                            <span class="eq-stat-pill">🛡守 ${st.def}</span>
                            <span class="eq-stat-pill">💨速 ${st.spd}</span>
                            <span class="eq-stat-pill">✨魔 ${st.matk}</span>
                        </div>
                    </div>
                </div>
            </div>`;

            slots.forEach(([slot, lbl]) => {
                const curId = h.equip[slot];
                const curIt = curId && CORE.ITEMS[curId];
                const curStats = curIt ? formatItemBaseStats(curIt) : '';
                const curTrait = (curIt && curIt.trait) ? `<span class="eq-trait-badge">★ ${curIt.trait}</span>` : '';
                const curBase = curStats ? `<span class="eq-base-badge">${curStats}</span>` : '';
                const unequipBtn = curIt ? `<button type="button" class="dq-btn sm danger" onclick="DQ_UI.unequipItem(${heroIdx},'${slot}')">はずす</button>` : '';

                html += `<div class="eq-slot-head">
                    <div>
                        <b style="color:#fde047;">${lbl}</b>
                        <span style="font-size:12px;margin-left:6px;">現在：<b>${curIt ? curIt.name : 'なし'}</b>${curBase}${curTrait}</span>
                    </div>
                    ${unequipBtn}
                </div>`;

                const avail = Object.keys(state.inventory).filter((k) => state.inventory[k] > 0 && CORE.ITEMS[k] && CORE.ITEMS[k].cat === slot);
                if (avail.length === 0) {
                    html += `<div style="font-size:11px;color:#94a3b8;padding:2px 8px 6px;">持ち物に装備可能な${lbl}がありません。</div>`;
                }
                avail.forEach((id) => {
                    const it = CORE.ITEMS[id];
                    const baseStr = formatItemBaseStats(it);
                    const baseHtml = baseStr ? `<span class="eq-base-badge">${baseStr}</span>` : '';
                    const traitHtml = it.trait ? `<span class="eq-trait-badge">★ ${it.trait}</span>` : '';
                    const diffHtml = renderEquipDiffHTML(h, slot, id, false);
                    html += `<div class="item-row">
                        <div style="flex:1;min-width:0;">
                            <div><b>${it.name}</b> <span style="font-size:11px;color:#94a3b8;">×${state.inventory[id]}</span>${baseHtml}${traitHtml}</div>
                            <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${it.desc}</div>
                            ${diffHtml}
                        </div>
                        <button type="button" class="dq-btn gold sm" style="flex-shrink:0;" onclick="DQ_UI.equipItem(${heroIdx},'${slot}','${id}')">装備</button>
                    </div>`;
                });
            });
            body.innerHTML = html;
        },
        equipItem(heroIdx, slot, itemId) {
            const h = state.party[heroIdx];
            if (!h || (state.inventory[itemId] || 0) <= 0) return;
            if (h.equip[slot]) giveItem(h.equip[slot], 1);
            state.inventory[itemId]--;
            h.equip[slot] = itemId;
            audio.confirm();
            saveGame('auto');
            this.openEquipPicker(heroIdx);
            refreshFieldHUD();
        },
        unequipItem(heroIdx, slot) {
            const h = state.party[heroIdx];
            if (!h || !h.equip[slot]) return;
            giveItem(h.equip[slot], 1);
            h.equip[slot] = null;
            audio.cancel();
            saveGame('auto');
            this.openEquipPicker(heroIdx);
            refreshFieldHUD();
        },
        useFieldItem(itemId) {
            const it = CORE.ITEMS[itemId];
            if (!it || (state.inventory[itemId] || 0) <= 0) return;
            if (it.warp) { openMenuTab('rura'); return; }
            if (it.healAllParty) {
                state.inventory[itemId]--;
                state.party.forEach((h) => { h.hp = h.maxHp; h.mp = h.maxMp; h.poison = false; });
                audio.heal();
                refreshFieldHUD();
                openMenuTab('item');
                return;
            }
            const body = document.getElementById('modal-body');
            body.innerHTML = `<p style="margin-bottom:8px;"><b>${it.name}</b> を誰に使いますか？</p>` +
                state.party.map((h, hi) => `<div class="item-row"><div><b>${h.name}</b> (HP ${h.hp}/${h.maxHp} MP ${h.mp}/${h.maxMp})</div>
                    <button type="button" class="dq-btn gold sm" onclick="DQ_UI.applyFieldItem('${itemId}',${hi})">使う</button></div>`).join('') +
                `<button type="button" class="dq-btn sm" onclick="DQ_UI.openMenu('item')">← 戻る</button>`;
        },
        applyFieldItem(itemId, hi) {
            const it = CORE.ITEMS[itemId], h = state.party[hi];
            if (!it || !h || (state.inventory[itemId] || 0) <= 0) return;
            state.inventory[itemId]--;
            if (it.healHp && h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + it.healHp);
            if (it.healMp) h.mp = Math.min(h.maxMp, h.mp + it.healMp);
            if (it.curePoison) h.poison = false;
            if (it.revive && h.hp <= 0) h.hp = h.maxHp;
            if (it.permStat === 'atk') h.baseAtk += it.permVal;
            if (it.permStat === 'def') h.baseDef += it.permVal;
            if (it.permStat === 'spd') h.baseSpd += it.permVal;
            if (it.permStat === 'matk') h.baseMatk += it.permVal;
            if (it.permStat === 'hp') { h.maxHp += it.permVal; h.hp += it.permVal; }
            if (it.permStat === 'mp') { h.maxMp += it.permVal; h.mp += it.permVal; }
            audio.heal();
            refreshFieldHUD();
            openMenuTab('item');
        },
        castFieldHeal(casterIdx, skId) {
            const caster = state.party[casterIdx], sk = CORE.SKILLS[skId];
            if (!caster || !sk || caster.mp < sk.mp) return;
            if (sk.target === 'all_a') {
                caster.mp -= sk.mp;
                state.party.forEach((h) => { if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + sk.power); });
                audio.heal(); refreshFieldHUD(); openMenuTab('spell'); return;
            }
            const body = document.getElementById('modal-body');
            body.innerHTML = `<p style="margin-bottom:8px;"><b>${sk.name}</b> を誰に唱えますか？</p>` +
                state.party.map((h, hi) => `<div class="item-row"><div><b>${h.name}</b> (HP ${h.hp}/${h.maxHp})</div>
                    <button type="button" class="dq-btn gold sm" onclick="DQ_UI.applyFieldHeal(${casterIdx},'${skId}',${hi})">唱える</button></div>`).join('') +
                `<button type="button" class="dq-btn sm" onclick="DQ_UI.openMenu('spell')">← 戻る</button>`;
        },
        applyFieldHeal(ci, skId, ti) {
            const c = state.party[ci], sk = CORE.SKILLS[skId], t = state.party[ti];
            if (!c || !sk || !t || c.mp < sk.mp) return;
            c.mp -= sk.mp;
            if (sk.type === 'revive' && t.hp <= 0) t.hp = Math.round(t.maxHp * sk.power);
            else if (t.hp > 0) t.hp = Math.min(t.maxHp, t.hp + sk.power);
            audio.heal(); refreshFieldHUD(); openMenuTab('spell');
        },
        warpToTown(tid) {
            document.getElementById('modal-overlay').classList.add('hidden');
            mode = 'explore';
            const coords = { arcadia_town: [16, 15], porto_town: [11, 10], sahara_town: [15, 10], frost_village: [15, 10], ruins_camp: [13, 13] }[tid] || [16, 15];
            doWarp(tid, coords[0], coords[1], 'up', '🕊 ルーラで飛んだ！');
        },
        sailTo(dest) {
            document.getElementById('modal-overlay').classList.add('hidden');
            mode = 'explore';
            audio.confirm();
            if (dest === 'sahara') doWarp('field_ch3', 23, 3, 'left', '⛵ 大海原を越えて南の『熱砂の砂漠』へ到着!!');
            else if (dest === 'frost') doWarp('field_ch4', 14, 12, 'up', '⛵ 流氷をかき分け北の『白銀の雪原』へ到着!!');
            else if (dest === 'ruins') doWarp('field_ch5', 6, 7, 'right', '⛵ 星明かりに導かれ南東の『古代遺跡の谷』へ到着!!');
            else if (dest === 'vulcan') doWarp('field_ch6', 7, 10, 'right', '⛵ 噴煙立ち昇る南西の火山島『鍛冶里バルカン領』へ到着!!');
            else if (dest === 'demon') doWarp('field_ch7', 12, 13, 'up', '⛵ 雷鳴轟く最北の暗黒海峡『漆黒の魔王城』へ到着!!');
            else doWarp('porto_town', 24, 7, 'left', '⛵ 潮風に乗って『霧の港町ポルト』へ帰港!!');
        },
        openMap() {
            if ((mode !== 'explore' && mode !== 'modal') || !state) return;
            audio.blip();
            openMenuTab('map');
        },
        toggleBgm() {
            const on = audio.toggleBgm();
            document.getElementById('btn-bgm').textContent = on ? '🎵 BGM ON' : '🔇 BGM OFF';
        },
        togglePad() {
            const pad = document.getElementById('touch-pad');
            const wrap = document.getElementById('stage-wrap');
            if (!pad) return;
            const isHidden = pad.classList.toggle('hidden-pad');
            if (wrap) wrap.classList.toggle('pad-hidden', isHidden);
        },
        goHub() { if (state) saveGame('auto'); audio.stopBgm(); window.location.href = '../hub.html'; },
        goMain() { if (state) saveGame('auto'); audio.stopBgm(); window.location.href = '../../index.html'; }
    };

    // =========================================================================
    // 8. INPUT HANDLERS
    // =========================================================================
    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) e.preventDefault();
        const was = !!keys[e.code];
        keys[e.code] = true;
        if (!was) {
            if (e.code === 'KeyZ' || e.code === 'Enter' || e.code === 'Space') interactFront();
            else if (e.code === 'KeyX' || e.code === 'Escape') {
                if (mode === 'sign_choice' || mode === 'sign_closeup') closeSignView();
                else if (mode === 'modal') window.DQ_UI.closeModal();
                else if (mode === 'explore') window.DQ_UI.openMenu('status');
            } else if (e.code === 'KeyC') {
                if (mode === 'explore') window.DQ_UI.partyTalk();
            } else if (e.code === 'Backspace') {
                if (mode === 'modal' && window.DQ_MAP_VIEWER && window.DQ_MAP_VIEWER.isActive()) {
                    e.preventDefault(); window.DQ_MAP_VIEWER.goBack();
                }
            } else if (e.code === 'KeyM') {
                if (mode === 'explore') window.DQ_UI.openMap();
                else if (mode === 'modal') window.DQ_UI.closeModal();
            }
        }
    });
    // HUDボタン押下後にEnterで誤爆しないよう自動でフォーカスを外す
    document.addEventListener('click', (e) => {
        if (e.target && e.target.tagName === 'BUTTON') e.target.blur();
    });
    window.addEventListener('keyup', (e) => {
        keys[e.code] = false;
        if (!isDashActHeld()) autoInteractLockKey = null;
    });

    // ★本編『BACK ALLEY BRAWL』準拠：高感度スライド連続入力クロス十字キー！
    (function setupResponsiveDpad() {
        const dirBtns = {
            up: document.getElementById('p-up'),
            down: document.getElementById('p-down'),
            left: document.getElementById('p-left'),
            right: document.getElementById('p-right')
        };
        const dpadZone = document.getElementById('dpad-zone');
        let lastTouchTime = 0;
        let dpadTouchId = null;
        let dpadPointerId = null;

        function applyDpad(activeDir) {
            ['up', 'down', 'left', 'right'].forEach((d) => {
                const on = (d === activeDir);
                touchDirs[d] = on;
                const el = dirBtns[d];
                if (el) {
                    el.classList.toggle('pressed', on);
                    el.classList.toggle('active', on);
                }
            });
        }

        function computeDirFromPoint(clientX, clientY) {
            if (!dpadZone) return null;
            const rect = dpadZone.getBoundingClientRect();
            const cx = rect.left + rect.width * 0.5;
            const cy = rect.top + rect.height * 0.5;
            const dx = clientX - cx;
            const dy = clientY - cy;
            const radius = Math.max(24, Math.min(rect.width, rect.height) * 0.5);
            const deadR = Math.max(7, radius * 0.13);
            if (Math.hypot(dx, dy) < deadR) return null;
            return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        }

        if (dpadZone) {
            dpadZone.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                audio.init();
                lastTouchTime = performance.now();
                if (dpadTouchId === null && e.changedTouches && e.changedTouches.length > 0) {
                    const t = e.changedTouches[0];
                    dpadTouchId = t.identifier;
                    applyDpad(computeDirFromPoint(t.clientX, t.clientY));
                }
            }, { passive: false });

            dpadZone.addEventListener('touchmove', (e) => {
                if (e.cancelable) e.preventDefault();
                lastTouchTime = performance.now();
                if (dpadTouchId === null || !e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (t.identifier === dpadTouchId) {
                        applyDpad(computeDirFromPoint(t.clientX, t.clientY));
                        break;
                    }
                }
            }, { passive: false });

            const releaseTouch = (e) => {
                if (e.cancelable) e.preventDefault();
                lastTouchTime = performance.now();
                if (dpadTouchId === null || !e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === dpadTouchId) {
                        dpadTouchId = null;
                        applyDpad(null);
                        break;
                    }
                }
            };
            dpadZone.addEventListener('touchend', releaseTouch, { passive: false });
            dpadZone.addEventListener('touchcancel', releaseTouch, { passive: false });

            dpadZone.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastTouchTime < 450) return;
                e.preventDefault();
                audio.init();
                dpadPointerId = e.pointerId;
                try { dpadZone.setPointerCapture(e.pointerId); } catch (_) {}
                applyDpad(computeDirFromPoint(e.clientX, e.clientY));
            });
            dpadZone.addEventListener('pointermove', (e) => {
                if (dpadPointerId === null || e.pointerId !== dpadPointerId) return;
                e.preventDefault();
                applyDpad(computeDirFromPoint(e.clientX, e.clientY));
            });
            const releasePointer = (e) => {
                if (dpadPointerId === null || e.pointerId !== dpadPointerId) return;
                dpadPointerId = null;
                applyDpad(null);
            };
            dpadZone.addEventListener('pointerup', releasePointer);
            dpadZone.addEventListener('pointercancel', releasePointer);
        }

        function bindInstantAction(el, fn) {
            if (!el) return;
            let lastActTouch = 0;
            el.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastActTouch = performance.now();
                el.classList.add('pressed');
                audio.init();
                fn();
            }, { passive: false });
            const endT = () => el.classList.remove('pressed');
            el.addEventListener('touchend', endT);
            el.addEventListener('touchcancel', endT);
            el.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastActTouch < 450) return;
                e.preventDefault();
                el.classList.add('pressed');
                audio.init();
                fn();
            });
            el.addEventListener('pointerup', endT);
            el.addEventListener('pointercancel', endT);
            el.addEventListener('pointerleave', endT);
        }

        // ★「調べる・話す」ボタン：タップで即調べる／長押しで高速ダッシュ＆ぶつかり自動調べ（マルチタッチ対応！）
        const actEl = document.getElementById('p-act');
        if (actEl) {
            let actTouchId = null;
            let actPointerId = null;
            let lastActTouch = 0;

            const pressAct = () => {
                audio.init();
                actTouchHeld = true;
                actEl.classList.add('pressed', 'dash-held');
                if (mode === 'dialog') { DQ_UI.advanceDialog(); return; }
                if (mode === 'sign_choice' || mode === 'sign_closeup') { interactFront(); return; }
                if (mode === 'explore' && !moveState.moving) {
                    const map = getCurMap();
                    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.dir] || [0, 1];
                    const fx = state.px + d[0], fy = state.py + d[1];
                    if (map && hasAutoInteractableAt(map, fx, fy)) {
                        autoInteractLockKey = `${map.id}:${fx},${fy}`;
                    }
                    interactFront();
                }
            };
            const releaseAct = () => {
                actTouchHeld = false;
                autoInteractLockKey = null;
                actEl.classList.remove('pressed', 'dash-held');
            };

            actEl.addEventListener('touchstart', (e) => {
                if (e.cancelable) e.preventDefault();
                lastActTouch = performance.now();
                if (actTouchId === null && e.changedTouches && e.changedTouches.length > 0) {
                    actTouchId = e.changedTouches[0].identifier;
                    pressAct();
                }
            }, { passive: false });
            const endActTouch = (e) => {
                if (e.cancelable) e.preventDefault();
                lastActTouch = performance.now();
                if (actTouchId === null || !e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === actTouchId) {
                        actTouchId = null;
                        releaseAct();
                        break;
                    }
                }
            };
            actEl.addEventListener('touchend', endActTouch, { passive: false });
            actEl.addEventListener('touchcancel', endActTouch, { passive: false });

            actEl.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch' || performance.now() - lastActTouch < 450) return;
                e.preventDefault();
                actPointerId = e.pointerId;
                try { actEl.setPointerCapture(e.pointerId); } catch (_) {}
                pressAct();
            });
            const endActPtr = (e) => {
                if (actPointerId === null || e.pointerId !== actPointerId) return;
                actPointerId = null;
                releaseAct();
            };
            actEl.addEventListener('pointerup', endActPtr);
            actEl.addEventListener('pointercancel', endActPtr);
        }

        bindInstantAction(document.getElementById('p-talk'), () => {
            if (mode === 'explore') DQ_UI.partyTalk();
        });

        // ★マルチタッチ即時タップバインド（左手で十字キーを押しっぱなしのまま、右手で会話送り・閉じる・スキップ・看板操作ができる！）
        function bindMultiTouchTap(el, fn, opts) {
            if (!el) return;
            const stopProp = !!(opts && opts.stopProp);
            const ignoreSelector = (opts && opts.ignoreSelector) || '';
            const onlySelf = !!(opts && opts.onlySelf);
            let lastTapTouch = 0;

            el.addEventListener('touchstart', (e) => {
                if (onlySelf && e.target !== el) return;
                if (ignoreSelector && e.target && e.target.closest && e.target.closest(ignoreSelector)) return;
                if (stopProp) e.stopPropagation();
                if (e.cancelable) e.preventDefault();
                lastTapTouch = performance.now();
                audio.init();
                fn(e);
            }, { passive: false });

            el.addEventListener('click', (e) => {
                if (performance.now() - lastTapTouch < 600) return;
                if (onlySelf && e.target !== el) return;
                if (ignoreSelector && e.target && e.target.closest && e.target.closest(ignoreSelector)) return;
                if (stopProp) e.stopPropagation();
                audio.init();
                fn(e);
            });
        }

        bindMultiTouchTap(document.getElementById('dialog-skip-btn'), () => DQ_UI.skipDialog(), { stopProp: true });
        bindMultiTouchTap(document.getElementById('cutscene-skip-btn'), () => DQ_UI.skipDialog(), { stopProp: true });
        bindMultiTouchTap(document.getElementById('dialog-box'), () => DQ_UI.advanceDialog(), { ignoreSelector: '#dialog-skip-btn' });
        bindMultiTouchTap(document.getElementById('btn-sign-view'), () => DQ_UI.openSignCloseup(), { stopProp: true });
        bindMultiTouchTap(document.getElementById('btn-sign-cancel'), () => DQ_UI.closeSignView(), { stopProp: true });
        bindMultiTouchTap(document.getElementById('btn-sign-back'), () => DQ_UI.closeSignView(), { stopProp: true });
        bindMultiTouchTap(document.getElementById('sign-choice-overlay'), () => DQ_UI.closeSignView(), { onlySelf: true });
        bindMultiTouchTap(document.getElementById('sign-closeup-overlay'), () => DQ_UI.closeSignView(), { onlySelf: true });
        bindMultiTouchTap(document.getElementById('cmd-skip'), () => DQ_BATTLE.skip(), { stopProp: true });
        bindMultiTouchTap(document.getElementById('battle-log-skip'), () => DQ_BATTLE.skip(), { stopProp: true });

        // ★全UIマルチタッチ対応ブリッジ（十字キー・ダッシュボタンを左指で押しっぱなしのまま、
        //   上部メニュー・メモ・なかま・モーダル内全ボタン・戦闘コマンド・タイトル等を右指で押しても確実に反応！）
        (function setupGlobalMultiTouchBridge() {
            const MANAGED_SEL = '#dpad-zone, #p-act, #p-talk, #dialog-box, #dialog-skip-btn, #cutscene-skip-btn, #btn-sign-view, #btn-sign-cancel, #btn-sign-back, #cmd-skip, #battle-log-skip, #wm-dpad-zone';
            const pendingTaps = new Map();

            // ブリッジ経由で発火した直後のブラウザ由来合成click（二重発火）を完全ブロック
            document.addEventListener('click', (ev) => {
                if (!ev.isTrusted || !ev.target || !ev.target.closest) return;
                const el = ev.target.closest('button, [onclick]');
                if (el && el._dqMtBridgeAt && performance.now() - el._dqMtBridgeAt < 750) {
                    ev.stopImmediatePropagation();
                    ev.preventDefault();
                }
            }, true);

            document.addEventListener('touchstart', (e) => {
                const anotherFingerHeld = (dpadTouchId !== null || actTouchHeld || (e.touches && e.touches.length >= 2));
                if (!anotherFingerHeld || !e.changedTouches) return;

                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (t.identifier === dpadTouchId) continue;
                    const rawTarget = document.elementFromPoint(t.clientX, t.clientY) || t.target;
                    if (!rawTarget || !rawTarget.closest) continue;
                    if (rawTarget.closest(MANAGED_SEL)) continue;

                    const btn = rawTarget.closest('button:not(:disabled), [onclick]');
                    if (!btn || btn.disabled) continue;

                    // スクロール不要な固定バー（上部HUD・戦闘コマンド等）は即時感重視、モーダル内はスクロール誤爆防止で指離し判定
                    pendingTaps.set(t.identifier, {
                        el: btn,
                        sx: t.clientX,
                        sy: t.clientY,
                        inScroll: !!btn.closest('.modal-body, .ending-card, .title-card')
                    });
                }
            }, { passive: true, capture: true });

            const finishMultiTap = (e, cancelled) => {
                if (!e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    const rec = pendingTaps.get(t.identifier);
                    if (!rec) continue;
                    pendingTaps.delete(t.identifier);
                    if (cancelled) continue;

                    const moved = Math.hypot(t.clientX - rec.sx, t.clientY - rec.sy);
                    const maxMove = rec.inScroll ? 14 : 28;
                    if (moved > maxMove) continue;
                    if (!rec.el || !rec.el.isConnected || rec.el.disabled) continue;

                    if (e.cancelable) e.preventDefault();
                    rec.el._dqMtBridgeAt = performance.now();
                    audio.init();
                    try { rec.el.click(); } catch (_) {}
                }
            };
            document.addEventListener('touchend', (e) => finishMultiTap(e, false), { passive: false, capture: true });
            document.addEventListener('touchcancel', (e) => finishMultiTap(e, true), { passive: true, capture: true });
        })();

        const clearAllInput = () => {
            dpadTouchId = null;
            dpadPointerId = null;
            actTouchHeld = false;
            autoInteractLockKey = null;
            if (actEl) actEl.classList.remove('pressed', 'dash-held');
            applyDpad(null);
            Object.keys(keys).forEach((k) => { keys[k] = false; });
        };
        window.addEventListener('blur', clearAllInput);
        document.addEventListener('visibilitychange', () => { if (document.hidden) clearAllInput(); });
    })();

    // =========================================================================
    // 9. EXPLORATION UPDATE & RICH RETRO TILE RENDERER
    // =========================================================================
    function stepNpcWander(map) {
        const dirs = [
            { k: 'up', dx: 0, dy: -1 }, { k: 'down', dx: 0, dy: 1 },
            { k: 'left', dx: -1, dy: 0 }, { k: 'right', dx: 1, dy: 0 }
        ];
        for (let i = 0; i < npcRuntime.length; i++) {
            const rt = npcRuntime[i];
            if (!rt.def.wander) continue;
            if (!isNpcActive(rt.def)) continue;

            if (rt.moving) {
                rt.prog += 0.055; // 村人はゆったり自然な速度で歩く
                if (rt.prog >= 1) {
                    rt.moving = false;
                    rt.x = rt.tx; rt.y = rt.ty;
                    rt.waitTimer = 75 + Math.floor(Math.random() * 135);
                }
            } else {
                rt.waitTimer--;
                if (rt.waitTimer <= 0) {
                    const maxR = rt.def.wanderR || 2;
                    // 4方向をシャッフルして移動可能なマスを1つ選ぶ
                    const pickOrder = dirs.slice().sort(() => Math.random() - 0.5);
                    let moved = false;
                    for (let k = 0; k < pickOrder.length; k++) {
                        const d = pickOrder[k];
                        const nx = rt.x + d.dx, ny = rt.y + d.dy;
                        if (Math.abs(nx - rt.homeX) + Math.abs(ny - rt.homeY) > maxR) continue;
                        if ((nx === state.px && ny === state.py) || (moveState.moving && nx === moveState.tx && ny === moveState.ty)) continue;
                        if (findWarpAt(map, nx, ny)) continue; // ドアや出入口を塞がない！
                        if (isBlocked(map, nx, ny)) continue;
                        rt.dir = d.k;
                        rt.moving = true; rt.sx = rt.x; rt.sy = rt.y; rt.tx = nx; rt.ty = ny; rt.prog = 0;
                        moved = true;
                        break;
                    }
                    if (!moved) {
                        rt.dir = pickOrder[0].k;
                        rt.waitTimer = 50 + Math.floor(Math.random() * 70);
                    }
                }
            }
        }
    }

    function stepExplore() {
        frameCount++;
        if (mode === 'cutscene') { stepCutscene(); return; }
        if (isWarping || mode !== 'explore' || !state) return;
        const map = getCurMap(); if (!map) return;
        stepNpcWander(map);

        // ★龍頭マグマ砲台（火炎ジェット）接触判定（シールド柱で遮断されていない射線上で火傷！）
        if (jetCooldown > 0) jetCooldown--;
        if (map.flameJets && jetCooldown <= 0 && !moveState.moving) {
            for (let ji = 0; ji < map.flameJets.length; ji++) {
                const jt = map.flameJets[ji];
                if (!getFlameJetState(jt, frameCount).active) continue;
                const tiles = getFlameJetTiles(map, jt);
                if (tiles.some((t) => t.x === state.px && t.y === state.py)) {
                    jetCooldown = 60;
                    audio.fire();
                    audio.enemyHitParty();
                    state.party.slice(0, 4).forEach((h) => {
                        if (h.hp > 1) h.hp = Math.max(1, h.hp - Math.max(12, Math.round(h.maxHp * 0.15)));
                    });
                    warpToast = { text: '🔥 龍頭マグマ砲の業火!! 耐熱シールド柱で炎を遮れ！', timer: 76, isRed: true };
                    refreshFieldHUD();
                    break;
                }
            }
        }

        // ★巡回防衛ドローン移動＆赤色スキャナー検知判定
        if (droneCooldown > 0) droneCooldown--;
        if (droneRuntime.length > 0) {
            stepPatrolDrones(map);
            if (droneCooldown <= 0 && !moveState.moving) {
                for (let di = 0; di < droneRuntime.length; di++) {
                    const dr = droneRuntime[di];
                    const scan = getDroneScanTiles(map, dr);
                    const caught = (dr.gx === state.px && dr.gy === state.py) || scan.some((t) => t.x === state.px && t.y === state.py);
                    if (caught) {
                        droneCooldown = 75;
                        audio.encounter();
                        audio.enemyHitParty();
                        state.party.slice(0, 4).forEach((h) => {
                            if (h.hp > 1) h.hp = Math.max(1, h.hp - Math.max(10, Math.round(h.maxHp * 0.12)));
                        });
                        if (dr.def.resetX != null && dr.def.resetY != null) {
                            state.px = dr.def.resetX;
                            state.py = dr.def.resetY;
                            trail = [{ x: state.px, y: state.py, dir: 'up' }];
                        }
                        warpToast = { text: '🚨 監視ドローンに検知された!! 警戒ダメージ＆入口へ転送！', timer: 88, isRed: true };
                        refreshFieldHUD();
                        return;
                    }
                }
            }
        }

        // ★周期・氷トゲ罠の接触判定（突出中に踏んでいると極寒ダメージ！）
        if (spikeCooldown > 0) spikeCooldown--;
        if (map.spikeTraps && spikeCooldown <= 0 && !moveState.moving) {
            const spHit = map.spikeTraps.find((sp) => sp.x === state.px && sp.y === state.py && isSpikeActive(sp, frameCount).active);
            if (spHit) {
                spikeCooldown = 55;
                audio.enemyHitParty();
                audio.ice();
                const pct = spHit.dmgPct || 0.14;
                state.party.slice(0, 4).forEach((h) => {
                    if (h.hp > 1) h.hp = Math.max(1, h.hp - Math.max(8, Math.round(h.maxHp * pct)));
                });
                warpToast = { text: '❄️ 氷トゲの罠!! 前衛全員に極寒ダメージ！', timer: 72, isRed: true };
                refreshFieldHUD();
            }
        }

        if (moveState.moving) {
            moveState.prog += slidingIce ? 0.25 : (isDashActHeld() ? 0.275 : 0.145);
            if (moveState.prog >= 1) {
                moveState.moving = false;
                trail.unshift({ x: state.px, y: state.py, dir: state.dir });
                if (trail.length > 8) trail.pop();
                state.px = moveState.tx; state.py = moveState.ty;

                if (justWarpedPad && (justWarpedPad.x !== state.px || justWarpedPad.y !== state.py)) {
                    justWarpedPad = null;
                }

                // ★特定マス到達イベント（試練の洞窟前でセレスが追いかけて合流する等）
                if (map && typeof map.onStep === 'function') {
                    const stepLines = map.onStep(state, state.px, state.py);
                    if (stepLines && stepLines.length) {
                        slidingIce = false;
                        revealAroundPlayer(map, state.px, state.py);
                        showDialog(stepLines);
                        return;
                    }
                }

                const w = findWarpAt(map, state.px, state.py);
                if (w) {
                    slidingIce = false;
                    const dest = ALL_MAPS[w.to];
                    doWarp(w.to, w.tx, w.ty, w.dir, dest ? dest.name : '');
                    return;
                }

                revealAroundPlayer(map, state.px, state.py);

                // ★鏡界の双子影（ドッペルゲンガー左右反転連動パズル）
                if (map.mirrorTwin && twinState) {
                    const mdx = state.px - moveState.sx;
                    const mdy = state.py - moveState.sy;
                    const tdx = -mdx, tdy = mdy;
                    const tnx = twinState.x + tdx, tny = twinState.y + tdy;
                    if (tdx < 0) twinState.dir = 'left';
                    else if (tdx > 0) twinState.dir = 'right';
                    else if (tdy < 0) twinState.dir = 'up';
                    else if (tdy > 0) twinState.dir = 'down';
                    if (!isBlocked(map, tnx, tny)) {
                        twinState.x = tnx; twinState.y = tny;
                    }
                    const pads = map.mirrorTwin.pads || [];
                    for (let pi = 0; pi < pads.length; pi++) {
                        const pd = pads[pi];
                        if (pd.flagKey && !state.flags[pd.flagKey]) {
                            if (state.px === pd.playerX && state.py === pd.playerY && twinState.x === pd.twinX && twinState.y === pd.twinY) {
                                state.flags[pd.flagKey] = true;
                                if (map.doors) map.doors.forEach((d) => { if (d.reqFlag === pd.flagKey || d.autoOpenFlag === pd.flagKey) state.openedDoors[d.id] = true; });
                                audio.secret();
                                showDialog([{ sp: null, name: '鏡界の双子紋章', text: pd.completeMsg || '✨ プレイヤーと鏡写しの影が同時に紋章を踏み、封印扉が開かれた!!' }]);
                            }
                        }
                    }
                }

                // ★歩数連動・溶岩タイド（干満の床）判定
                if (map.lavaTides && map.lavaTides.length > 0) {
                    lavaTideStep++;
                    const tdHit = map.lavaTides.find((td) => td.x === state.px && td.y === state.py && getLavaTideState(td).flooded);
                    if (tdHit) {
                        audio.fire();
                        audio.enemyHitParty();
                        state.party.slice(0, 4).forEach((h) => {
                            if (h.hp > 1) h.hp = Math.max(1, h.hp - Math.max(12, Math.round(h.maxHp * 0.14)));
                        });
                        if (tdHit.safeX != null && tdHit.safeY != null) {
                            state.px = tdHit.safeX; state.py = tdHit.safeY;
                            trail = [{ x: state.px, y: state.py, dir: state.dir }];
                        }
                        warpToast = { text: '🌋 溶岩の満ち潮に呑まれた!! 灼熱ダメージ＆安全高台へ退避！', timer: 84, isRed: true };
                        refreshFieldHUD();
                    }
                }

                // ★星鉄鍛造クラフト：運搬中の赤熱星鉄の温度カウントダウン
                if (forgeCarry) {
                    forgeCarry.heat--;
                    if (forgeCarry.heat <= 0) {
                        forgeCarry = null;
                        audio.cancel();
                        warpToast = { text: '💨 運んでいた星鉄が冷えて固まってしまった！ 溶鉱炉からやり直そう！', timer: 90, isRed: true };
                    }
                }

                // ★薄氷の亀裂＆落とし穴ギミック（離れた瞬間に砕けて穴に、穴を踏むと地下氷牢へ落下！）
                if (map.thinIce) {
                    const prevKey = `${moveState.sx},${moveState.sy}`;
                    const prevTi = map.thinIce.find((t) => t.x === moveState.sx && t.y === moveState.sy);
                    if (prevTi && thinIceState[prevKey] === 1) {
                        thinIceState[prevKey] = 2;
                        audio.ice();
                    }
                    const curKey = `${state.px},${state.py}`;
                    const curTi = map.thinIce.find((t) => t.x === state.px && t.y === state.py);
                    if (curTi) {
                        const stVal = thinIceState[curKey] || 0;
                        if (stVal >= 2) {
                            slidingIce = false;
                            audio.enemyHitParty();
                            if (curTi.fallTo) {
                                doWarp(curTi.fallTo, curTi.tx, curTi.ty, curTi.dir || 'down', curTi.msg || '❄️ ガシャーン!! 薄氷が砕けて地下氷牢へ落ちた!!');
                                return;
                            } else {
                                state.px = curTi.resetX != null ? curTi.resetX : state.px;
                                state.py = curTi.resetY != null ? curTi.resetY : state.py;
                                trail = [{ x: state.px, y: state.py, dir: state.dir }];
                                thinIceState = {};
                                warpToast = { text: '❄️ 薄氷が崩れた！ 入口へ戻された', timer: 95, isRed: true };
                            }
                        } else if (stVal === 0) {
                            thinIceState[curKey] = 1;
                            audio.blip();
                        }
                    }
                }

                // ★太陽・月の連動床パネル判定
                if (map.plates) {
                    const pl = map.plates.find((p) => p.x === state.px && p.y === state.py);
                    if (pl && !state.flags[pl.solvedFlag]) {
                        const groupPlates = map.plates.filter((p) => p.group === pl.group);
                        groupPlates.forEach((gp) => {
                            if (typeof state.plateStates[gp.id] !== 'boolean') state.plateStates[gp.id] = !!gp.initLit;
                        });
                        (pl.toggles || [pl.idx]).forEach((ti) => {
                            const target = groupPlates.find((gp) => gp.idx === ti);
                            if (target) state.plateStates[target.id] = !state.plateStates[target.id];
                        });
                        audio.blip();
                        const allSun = groupPlates.every((gp) => !!state.plateStates[gp.id]);
                        if (allSun) {
                            state.flags[pl.solvedFlag] = true;
                            (pl.doorIds || (pl.doorId ? [pl.doorId] : [])).forEach((did) => { state.openedDoors[did] = true; });
                            audio.secret();
                            showDialog([
                                { sp: null, name: '太陽の祭壇', text: '☀️ 全てのパネルが『太陽の紋章』に揃った!!' },
                                { sp: 'braver', name: 'ブレイバー', text: pl.completeMsg || 'ゴゴゴゴッ!! 黄金の封印扉と隠し宝物庫が同時に開かれたぞ!!' }
                            ]);
                            return;
                        }
                    }
                }

                // ★星紋ワープ床判定（位相切替 phaseFlag 対応！）
                if (map.warpPads) {
                    const wp = map.warpPads.find((p) => p.x === state.px && p.y === state.py);
                    if (wp && !(justWarpedPad && justWarpedPad.x === wp.x && justWarpedPad.y === wp.y)) {
                        const isRed = !!(wp.phaseFlag && state.flags[wp.phaseFlag]);
                        const destX = (isRed && typeof wp.redToX === 'number') ? wp.redToX : wp.toX;
                        const destY = (isRed && typeof wp.redToY === 'number') ? wp.redToY : wp.toY;
                        slidingIce = false;
                        audio.magic();
                        state.px = destX;
                        state.py = destY;
                        trail = [{ x: destX, y: destY, dir: state.dir }];
                        justWarpedPad = { x: destX, y: destY };
                        const destLabel = (isRed && wp.redLabel) ? wp.redLabel : (wp.label || '');
                        if (destLabel) {
                            warpToast = { text: `✨ 転移：${destLabel}`, timer: 105, isRed };
                        }
                        revealAroundPlayer(map, state.px, state.py);
                        return;
                    }
                }

                // ★星流コンベア床（引力ベルト）強制移動判定
                if (map.conveyors) {
                    const cv = map.conveyors.find((c) => c.x === state.px && c.y === state.py);
                    if (cv && conveyorSteps < 18) {
                        const effDir = getConveyorDir(cv);
                        const ddC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[effDir] || [0, 0];
                        const nxC = state.px + ddC[0], nyC = state.py + ddC[1];
                        if (!isBlocked(map, nxC, nyC)) {
                            state.dir = effDir;
                            conveyorSteps++;
                            slidingIce = true;
                            moveState = { moving: true, sx: state.px, sy: state.py, tx: nxC, ty: nyC, prog: 0 };
                            return;
                        }
                    }
                    conveyorSteps = 0;
                }

                // ★滑る氷床 ('i') スライディング継続判定
                if (getTileChar(map, state.px, state.py) === 'i') {
                    const dd = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.dir] || [0, 0];
                    const nxI = state.px + dd[0], nyI = state.py + dd[1];
                    if (!isBlocked(map, nxI, nyI)) {
                        slidingIce = true;
                        moveState = { moving: true, sx: state.px, sy: state.py, tx: nxI, ty: nyI, prog: 0 };
                        return;
                    }
                    slidingIce = false;
                } else {
                    slidingIce = false;
                }

                // ★快適なエンカウント制御（最低安全歩数保証＋道の上はさらにエンカウント控えめ！）
                if (map.encounter && CORE.ENCOUNTER_TABLES[map.encounter]) {
                    const chUnder = getTileChar(map, state.px, state.py);
                    encounterSteps += (chUnder === ',' ? 0.55 : 1.0);
                    const minSafe = map.minEncounterSteps || 12;
                    if (encounterSteps >= minSafe && Math.random() < (map.encounterRate || 0.045)) {
                        const tbl = CORE.ENCOUNTER_TABLES[map.encounter];
                        const sum = tbl.reduce((a, b) => a + b.w, 0);
                        let r = Math.random() * sum, pick = tbl[0];
                        for (let i = 0; i < tbl.length; i++) { r -= tbl[i].w; if (r <= 0) { pick = tbl[i]; break; } }
                        startBattle(pick.enemies, false);
                        return;
                    }
                }
            }
            return;
        }

        let dx = 0, dy = 0, ndir = state.dir;
        if (keys.ArrowUp || keys.KeyW || touchDirs.up) { dy = -1; ndir = 'up'; }
        else if (keys.ArrowDown || keys.KeyS || touchDirs.down) { dy = 1; ndir = 'down'; }
        else if (keys.ArrowLeft || keys.KeyA || touchDirs.left) { dx = -1; ndir = 'left'; }
        else if (keys.ArrowRight || keys.KeyD || touchDirs.right) { dx = 1; ndir = 'right'; }

        if (dx !== 0 || dy !== 0) {
            state.dir = ndir;
            const nx = state.px + dx, ny = state.py + dy;
            // ★レール可動・黒曜耐熱シールド柱の押し移動判定
            const shp = shieldRuntime.find((sp) => sp.x === nx && sp.y === ny);
            if (shp) {
                const sx2 = nx + dx, sy2 = ny + dy;
                const inRail = sx2 >= shp.minX && sx2 <= shp.maxX && sy2 >= shp.minY && sy2 <= shp.maxY;
                if (inRail && !isBlocked(map, sx2, sy2)) {
                    shp.x = sx2; shp.y = sy2;
                    audio.potPush();
                    moveState = { moving: true, sx: state.px, sy: state.py, tx: nx, ty: ny, prog: 0 };
                }
                return;
            }
            // ★氷塊ブロック押し（倉庫番式パズル）判定
            const pb = blockRuntime.find((b) => b.x === nx && b.y === ny);
            if (pb) {
                const bx2 = nx + dx, by2 = ny + dy;
                const onSpike = (map.spikeTraps || []).some((sp) => sp.x === bx2 && sp.y === by2);
                const onWarp = !!findWarpAt(map, bx2, by2);
                const onPad = (map.warpPads || []).some((wp) => wp.x === bx2 && wp.y === by2);
                const onThin = (map.thinIce || []).some((ti) => ti.x === bx2 && ti.y === by2);
                if (!isBlocked(map, bx2, by2) && !onSpike && !onWarp && !onPad && !onThin) {
                    pb.x = bx2; pb.y = by2;
                    audio.potPush();
                    let solvedNow = false;
                    if (map.blockTargets && map.blockTargets.length > 0) {
                        const flagGroups = Array.from(new Set(map.blockTargets.map((t) => t.flagKey).filter(Boolean)));
                        flagGroups.forEach((fk) => {
                            if (state.flags[fk]) return;
                            const grpTgs = map.blockTargets.filter((t) => t.flagKey === fk);
                            const allCovered = grpTgs.every((tg) => blockRuntime.some((blk) => blk.x === tg.x && blk.y === tg.y));
                            if (allCovered) {
                                state.flags[fk] = true;
                                grpTgs.forEach((tg) => { if (tg.doorId) state.openedDoors[tg.doorId] = true; });
                                trail.unshift({ x: state.px, y: state.py, dir: state.dir });
                                if (trail.length > 8) trail.pop();
                                state.px = nx; state.py = ny;
                                moveState.moving = false;
                                solvedNow = true;
                                audio.secret();
                                showDialog([{ sp: null, name: '氷塊仕掛け', text: grpTgs[0].completeMsg || '✨ すべての氷塊が台座に収まり、封印の扉が開かれた!!' }]);
                            }
                        });
                    }
                    if (!solvedNow) {
                        if (checkLaserTargets(map)) {
                            trail.unshift({ x: state.px, y: state.py, dir: state.dir });
                            if (trail.length > 8) trail.pop();
                            state.px = nx; state.py = ny;
                            moveState.moving = false;
                        } else {
                            moveState = { moving: true, sx: state.px, sy: state.py, tx: nx, ty: ny, prog: 0 };
                        }
                    }
                }
            } else if (!isBlocked(map, nx, ny)) {
                autoInteractLockKey = null;
                moveState = { moving: true, sx: state.px, sy: state.py, tx: nx, ty: ny, prog: 0 };
            } else if (isDashActHeld()) {
                const lockKey = `${map.id}:${nx},${ny}`;
                if (autoInteractLockKey !== lockKey && hasAutoInteractableAt(map, nx, ny)) {
                    autoInteractLockKey = lockKey;
                    interactFront();
                }
            }
        }
    }


    function renderWorld() {
        ctx.fillStyle = '#070b14';
        ctx.fillRect(0, 0, V_W, V_H);
        if (!state) return;
        const map = getCurMap(); if (!map) return;
        const PX = window.DQ_PIXEL;
        if (!PX) return;

        const heroX = moveState.moving ? (moveState.sx + (moveState.tx - moveState.sx) * moveState.prog) : state.px;
        const heroY = moveState.moving ? (moveState.sy + (moveState.ty - moveState.sy) * moveState.prog) : state.py;
        const mapW = map.grid[0].length * TILE;
        const mapH = map.grid.length * TILE;

        let camX = Math.round(heroX * TILE + TILE / 2 - V_W / 2);
        let camY = Math.round(heroY * TILE + TILE / 2 - V_H / 2);
        if (mapW <= V_W) camX = -Math.floor((V_W - mapW) / 2);
        else camX = Math.max(0, Math.min(mapW - V_W, camX));
        if (mapH <= V_H) camY = -Math.floor((V_H - mapH) / 2);
        else camY = Math.max(0, Math.min(mapH - V_H, camY));

        ctx.save();
        let csOffX = 0, csOffY = 0;
        if (cutscene && cutscene.shakeTimer > 0) {
            csOffX = Math.round((Math.random() - 0.5) * 2 * cutscene.shakeMag);
            csOffY = Math.round((Math.random() - 0.5) * 2 * cutscene.shakeMag);
        }
        ctx.translate(-camX + csOffX, -camY + csOffY);

        // 1. 本格16x16 ピクセルアート・マップタイル描画
        for (let y = 0; y < map.grid.length; y++) {
            for (let x = 0; x < map.grid[0].length; x++) {
                PX.drawPixelTile(ctx, getTileChar(map, x, y), map, x, y, TILE, frameCount);
            }
        }

        // 2. ツボ押しで出現した隠し階段を描画
        if (map.pots) {
            for (let i = 0; i < map.pots.length; i++) {
                const p = map.pots[i];
                if (p.kind === 'push_pot' && state.pushedPots[p.id] && p.revealWarp) {
                    PX.drawPixelTile(ctx, 'S', map, p.revealWarp.x, p.revealWarp.y, TILE, frameCount);
                }
            }
        }

        // 2A000. 終焉の境界聖域：幻影の星橋・次元回転ブリッジ・双子影スイッチ描画
        if (map.starBeacons && state && state.litBeacons) {
            map.starBeacons.forEach((bc) => {
                if (!state.litBeacons[bc.id] || !bc.bridgeTiles) return;
                bc.bridgeTiles.forEach((bt) => {
                    const bx = bt.x * TILE, by = bt.y * TILE;
                    ctx.save();
                    ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
                    ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                    ctx.restore();
                });
            });
        }
        if (map.rotBridges) {
            map.rotBridges.forEach((rb) => {
                const tiles = getRotBridgeTiles(rb);
                tiles.forEach((t, idxT) => {
                    const bx = t.x * TILE, by = t.y * TILE;
                    ctx.save();
                    ctx.fillStyle = idxT === 0 ? 'rgba(217, 70, 239, 0.48)' : 'rgba(168, 85, 247, 0.38)';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = idxT === 0 ? '#fde047' : '#e879f9'; ctx.lineWidth = 2.2;
                    ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                    ctx.restore();
                });
            });
        }
        if (map.mirrorTwin && map.mirrorTwin.pads) {
            map.mirrorTwin.pads.forEach((pd) => {
                const solved = !!(pd.flagKey && state.flags[pd.flagKey]);
                [[pd.playerX, pd.playerY, '#38bdf8'], [pd.twinX, pd.twinY, '#e879f9']].forEach(([px, py, col]) => {
                    const bx = px * TILE, by = py * TILE;
                    ctx.save();
                    ctx.fillStyle = solved ? 'rgba(74, 222, 128, 0.40)' : 'rgba(192, 38, 211, 0.28)';
                    ctx.fillRect(bx + 4, by + 4, TILE - 8, TILE - 8);
                    ctx.strokeStyle = solved ? '#4ade80' : col; ctx.lineWidth = 2.6;
                    ctx.strokeRect(bx + 5, by + 5, TILE - 10, TILE - 10);
                    ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#fef08a'; ctx.fillText(solved ? '★' : '◈', bx + TILE * 0.5, by + TILE * 0.52);
                    ctx.restore();
                });
            });
        }

        // 2A00. 紅蓮の鍛冶神殿：歩数連動・溶岩タイド＆耐熱シールドレール＆火炎ジェット描画
        if (map.lavaTides) {
            for (let i = 0; i < map.lavaTides.length; i++) {
                const td = map.lavaTides[i];
                const ts = getLavaTideState(td);
                const bx = td.x * TILE, by = td.y * TILE;
                ctx.save();
                if (ts.flooded) {
                    ctx.fillStyle = (Math.floor(frameCount / 10) % 2 === 0) ? '#dc2626' : '#ea580c';
                    ctx.fillRect(bx + 1, by + 1, TILE - 2, TILE - 2);
                    ctx.fillStyle = '#fde047';
                    ctx.fillRect(bx + 8, by + 10, 10, 5);
                    ctx.fillRect(bx + 20, by + 24, 11, 5);
                } else if (ts.warn) {
                    ctx.fillStyle = 'rgba(234, 88, 12, 0.45)';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = (frameCount % 10 < 5) ? '#fef08a' : '#ef4444';
                    ctx.lineWidth = 2.6;
                    ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                } else {
                    ctx.fillStyle = 'rgba(68, 34, 24, 0.55)';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
                    ctx.lineWidth = 1.6;
                    ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                    ctx.font = '900 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillStyle = 'rgba(254, 215, 170, 0.85)';
                    ctx.fillText(String(ts.remain), bx + TILE * 0.5, by + TILE * 0.52);
                }
                ctx.restore();
            }
        }
        if (shieldRuntime.length > 0) {
            ctx.save();
            shieldRuntime.forEach((sp) => {
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
                ctx.lineWidth = 4;
                ctx.setLineDash([6, 4]);
                ctx.beginPath();
                ctx.moveTo((sp.minX + 0.5) * TILE, (sp.minY + 0.5) * TILE);
                ctx.lineTo((sp.maxX + 0.5) * TILE, (sp.maxY + 0.5) * TILE);
                ctx.stroke();
            });
            ctx.restore();
        }
        if (map.flameJets) {
            map.flameJets.forEach((jt) => {
                const js = getFlameJetState(jt, frameCount);
                const tiles = getFlameJetTiles(map, jt);
                ctx.save();
                if (js.warn) {
                    tiles.forEach((t) => {
                        ctx.fillStyle = (frameCount % 8 < 4) ? 'rgba(251, 146, 60, 0.34)' : 'rgba(253, 224, 71, 0.22)';
                        ctx.fillRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
                    });
                } else if (js.active) {
                    tiles.forEach((t) => {
                        ctx.fillStyle = (Math.floor(frameCount / 6) % 2 === 0) ? 'rgba(239, 68, 68, 0.82)' : 'rgba(249, 115, 22, 0.86)';
                        ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
                        ctx.fillStyle = '#fef08a';
                        ctx.fillRect(t.x * TILE + 8, t.y * TILE + 12, TILE - 16, TILE - 24);
                    });
                }
                ctx.restore();
            });
        }

        // 2A0. 虚空の星暦神殿：星流コンベア床・透過中位相壁・ドローン赤色スキャナー描画
        if (map.conveyors) {
            const shift = (frameCount * 0.9) % 16;
            for (let i = 0; i < map.conveyors.length; i++) {
                const cv = map.conveyors[i];
                const effDir = getConveyorDir(cv);
                const bx = cv.x * TILE, by = cv.y * TILE;
                ctx.save();
                ctx.fillStyle = gravityInverted ? 'rgba(217, 70, 239, 0.28)' : 'rgba(56, 189, 248, 0.28)';
                ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                ctx.strokeStyle = gravityInverted ? '#f0abfc' : '#38bdf8';
                ctx.lineWidth = 1.8;
                ctx.strokeRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                ctx.translate(bx + TILE * 0.5, by + TILE * 0.5);
                const rot = { right: 0, down: Math.PI * 0.5, left: Math.PI, up: -Math.PI * 0.5 }[effDir] || 0;
                ctx.rotate(rot);
                ctx.strokeStyle = gravityInverted ? '#fde047' : '#e0f2fe';
                ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                [-8, 4].forEach((baseX) => {
                    const ox = ((baseX + shift + 16) % 24) - 12;
                    ctx.beginPath(); ctx.moveTo(ox - 5, -7); ctx.lineTo(ox + 3, 0); ctx.lineTo(ox - 5, 7); ctx.stroke();
                });
                ctx.restore();
            }
        }
        if (map.phaseWalls) {
            const curP = (state && state.astralPhase) || 'emerald';
            for (let i = 0; i < map.phaseWalls.length; i++) {
                const pw = map.phaseWalls[i];
                const solidNow = (pw.color === curP);
                const bx = pw.x * TILE, by = pw.y * TILE;
                const isEm = (pw.color === 'emerald');
                ctx.save();
                if (solidNow) {
                    ctx.fillStyle = isEm ? 'rgba(16, 185, 129, 0.78)' : 'rgba(225, 29, 72, 0.78)';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = isEm ? '#a7f3d0' : '#fda4af';
                    ctx.lineWidth = 2.6;
                    ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                    ctx.fillStyle = 'rgba(255,255,255,0.45)';
                    ctx.fillRect(bx + 8, by + 8, TILE - 16, 5);
                } else {
                    ctx.fillStyle = isEm ? 'rgba(16, 185, 129, 0.11)' : 'rgba(225, 29, 72, 0.11)';
                    ctx.fillRect(bx + 4, by + 4, TILE - 8, TILE - 8);
                    ctx.setLineDash([4, 4]);
                    ctx.strokeStyle = isEm ? 'rgba(52, 211, 153, 0.52)' : 'rgba(251, 113, 133, 0.52)';
                    ctx.lineWidth = 1.6;
                    ctx.strokeRect(bx + 5, by + 5, TILE - 10, TILE - 10);
                }
                ctx.restore();
            }
        }
        if (droneRuntime.length > 0) {
            const pulseA = 0.28 + Math.abs(Math.sin(frameCount * 0.14)) * 0.20;
            droneRuntime.forEach((dr) => {
                const scan = getDroneScanTiles(map, dr);
                ctx.save();
                scan.forEach((t) => {
                    ctx.fillStyle = `rgba(244, 63, 94, ${pulseA.toFixed(2)})`;
                    ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = 'rgba(253, 164, 175, 0.72)';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
                });
                ctx.restore();
            });
        }

        // 2A. 零度の蒼鏡宮：薄氷・周期氷トゲ罠・氷塊ターゲット床描画
        if (map.thinIce) {
            for (let i = 0; i < map.thinIce.length; i++) {
                const ti = map.thinIce[i];
                const st = thinIceState[`${ti.x},${ti.y}`] || 0;
                const bx = ti.x * TILE, by = ti.y * TILE;
                ctx.save();
                if (st === 0) {
                    ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2;
                    ctx.beginPath(); ctx.moveTo(bx + 9, by + 10); ctx.lineTo(bx + 18, by + 17); ctx.lineTo(bx + 14, by + 26); ctx.stroke();
                } else if (st === 1) {
                    ctx.fillStyle = 'rgba(125, 211, 252, 0.62)';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.moveTo(bx + 5, by + 5); ctx.lineTo(bx + 20, by + 18); ctx.lineTo(bx + 34, by + 7);
                    ctx.moveTo(bx + 20, by + 18); ctx.lineTo(bx + 10, by + 35);
                    ctx.moveTo(bx + 20, by + 18); ctx.lineTo(bx + 32, by + 33);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = '#030816';
                    ctx.fillRect(bx + 2, by + 2, TILE - 4, TILE - 4);
                    ctx.strokeStyle = ti.fallTo ? '#38bdf8' : '#1e3a5f'; ctx.lineWidth = 2.5;
                    ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                    if (ti.fallTo) {
                        ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                        ctx.fillStyle = '#7dd3fc'; ctx.fillText('↓', bx + TILE * 0.5, by + TILE * 0.52);
                    }
                }
                ctx.restore();
            }
        }
        if (map.spikeTraps) {
            for (let i = 0; i < map.spikeTraps.length; i++) {
                const sp = map.spikeTraps[i];
                const { active, warn } = isSpikeActive(sp, frameCount);
                const bx = sp.x * TILE, by = sp.y * TILE;
                ctx.save();
                ctx.fillStyle = '#0c1f38'; ctx.fillRect(bx + 4, by + 4, TILE - 8, TILE - 8);
                ctx.strokeStyle = active ? '#7dd3fc' : (warn ? '#fde047' : '#334155');
                ctx.lineWidth = warn ? 2.5 : 1.5;
                ctx.strokeRect(bx + 4, by + 4, TILE - 8, TILE - 8);
                if (warn && (frameCount % 8 < 4)) {
                    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
                    ctx.fillRect(bx + 5, by + 5, TILE - 10, TILE - 10);
                }
                if (active) {
                    [[10, 12], [24, 12], [17, 22], [10, 30], [25, 30]].forEach(([ox, oy]) => {
                        ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.4;
                        ctx.beginPath(); ctx.moveTo(bx + ox, by + oy - 11); ctx.lineTo(bx + ox + 5, by + oy + 3); ctx.lineTo(bx + ox - 5, by + oy + 3); ctx.closePath();
                        ctx.fill(); ctx.stroke();
                    });
                } else {
                    [[10, 14], [24, 14], [17, 24], [10, 32], [25, 32]].forEach(([ox, oy]) => {
                        ctx.fillStyle = warn ? '#bae6fd' : '#1e293b';
                        ctx.beginPath(); ctx.arc(bx + ox, by + oy, 2.5, 0, Math.PI * 2); ctx.fill();
                    });
                }
                ctx.restore();
            }
        }
        if (map.blockTargets) {
            map.blockTargets.forEach((tg) => {
                const bx = tg.x * TILE, by = tg.y * TILE;
                const covered = blockRuntime.some((b) => b.x === tg.x && b.y === tg.y);
                ctx.save();
                ctx.fillStyle = covered ? 'rgba(74, 222, 128, 0.35)' : 'rgba(56, 189, 248, 0.25)';
                ctx.strokeStyle = covered ? '#4ade80' : '#fde047'; ctx.lineWidth = 2.5;
                ctx.strokeRect(bx + 5, by + 5, TILE - 10, TILE - 10);
                ctx.fillRect(bx + 8, by + 8, TILE - 16, TILE - 16);
                ctx.restore();
            });
        }

        // 2B. 新ダンジョンギミック床＆オブジェクト描画
        if (map.plates) {
            for (let i = 0; i < map.plates.length; i++) {
                const pl = map.plates[i];
                const solved = !!state.flags[pl.solvedFlag];
                const lit = solved ? true : (typeof state.plateStates[pl.id] === 'boolean' ? state.plateStates[pl.id] : !!pl.initLit);
                const bx = pl.x * TILE, by = pl.y * TILE;
                ctx.save();
                ctx.fillStyle = lit ? 'rgba(250, 204, 21, 0.34)' : 'rgba(59, 130, 246, 0.30)';
                ctx.fillRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                ctx.strokeStyle = lit ? '#fde047' : '#93c5fd';
                ctx.lineWidth = 2.5;
                ctx.strokeRect(bx + 4, by + 4, TILE - 8, TILE - 8);
                ctx.font = '900 18px sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(lit ? '☀️' : '🌙', bx + TILE * 0.5, by + TILE * 0.52);
                ctx.restore();
            }
        }
        if (map.warpPads) {
            const wpColors = { blue: '#38bdf8', red: '#fb7185', gold: '#facc15', purple: '#c084fc', green: '#4ade80', cyan: '#22d3ee', silver: '#e2e8f0' };
            for (let i = 0; i < map.warpPads.length; i++) {
                const wp = map.warpPads[i];
                const isRed = !!(wp.phaseFlag && state.flags[wp.phaseFlag]);
                const col = wp.phaseFlag ? (isRed ? '#fb7185' : '#38bdf8') : (wpColors[wp.color] || '#38bdf8');
                const cx = wp.x * TILE + TILE * 0.5, cy = wp.y * TILE + TILE * 0.5;
                const rPulse = 12.5 + Math.sin(frameCount * 0.14 + i) * 2.2;
                ctx.save();
                ctx.fillStyle = wp.phaseFlag ? (isRed ? 'rgba(69, 10, 26, 0.78)' : 'rgba(12, 34, 66, 0.78)') : 'rgba(15, 23, 42, 0.70)';
                ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = col; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.arc(cx, cy, rPulse, 0, Math.PI * 2); ctx.stroke();
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(frameCount * 0.035 * (isRed ? -1 : 1));
                ctx.strokeStyle = col; ctx.globalAlpha = 0.75; ctx.lineWidth = 1.5;
                ctx.strokeRect(-8, -8, 16, 16);
                ctx.restore();
                if (wp.badge) {
                    ctx.font = '900 11px sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(wp.badge, cx, cy + 0.5);
                }
                ctx.restore();
            }
        }
        if (map.braziers) {
            for (let i = 0; i < map.braziers.length; i++) {
                const bz = map.braziers[i];
                const lit = !!state.litBraziers[bz.id] || !!state.flags[bz.flagKey || 'cave_braziers_solved'];
                const bx = bz.x * TILE, by = bz.y * TILE;
                ctx.save();
                ctx.fillStyle = '#475569'; ctx.fillRect(bx + 10, by + 20, 20, 14);
                ctx.fillStyle = '#94a3b8'; ctx.fillRect(bx + 7, by + 16, 26, 6);
                ctx.fillStyle = bz.color || '#f97316'; ctx.fillRect(bx + 13, by + 25, 14, 5);
                if (lit) {
                    const fl = Math.sin(frameCount * 0.3 + i) * 3;
                    const fg = ctx.createRadialGradient(bx + 20, by + 12, 2, bx + 20, by + 12, 18);
                    fg.addColorStop(0, '#ffffff');
                    fg.addColorStop(0.45, bz.color || '#f97316');
                    fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
                    ctx.fillStyle = fg;
                    ctx.beginPath(); ctx.arc(bx + 20, by + 12, 18, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath();
                    ctx.moveTo(bx + 20, by + 2 + fl);
                    ctx.lineTo(bx + 27, by + 16);
                    ctx.lineTo(bx + 13, by + 16);
                    ctx.closePath(); ctx.fill();
                } else {
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(bx + 12, by + 13, 16, 4);
                }
                ctx.restore();
            }
        }
        if (map.levers) {
            for (let i = 0; i < map.levers.length; i++) {
                const lv = map.levers[i];
                const bx = lv.x * TILE, by = lv.y * TILE;
                ctx.save();
                if (lv.toggleFlag) {
                    const isRed = !!state.flags[lv.toggleFlag];
                    const pCol = isRed ? '#fb7185' : '#38bdf8';
                    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = pCol; ctx.lineWidth = 2;
                    ctx.fillRect(bx + 6, by + 23, 28, 12);
                    ctx.strokeRect(bx + 6, by + 23, 28, 12);
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(bx + 20, by + 25);
                    ctx.lineTo(isRed ? bx + 31 : bx + 9, by + 9);
                    ctx.stroke();
                    const ox = isRed ? bx + 31 : bx + 9, oy = by + 9;
                    const lg = ctx.createRadialGradient(ox, oy, 1, ox, oy, 12);
                    lg.addColorStop(0, '#ffffff');
                    lg.addColorStop(0.45, pCol);
                    lg.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = lg;
                    ctx.beginPath(); ctx.arc(ox, oy, 12, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = pCol; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.arc(ox, oy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                } else {
                    const on = !!state.activeLevers[lv.id];
                    ctx.fillStyle = '#334155'; ctx.fillRect(bx + 8, by + 24, 24, 10);
                    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(bx + 20, by + 26);
                    ctx.lineTo(on ? bx + 31 : bx + 9, by + 10);
                    ctx.stroke();
                    ctx.fillStyle = on ? '#4ade80' : '#f43f5e';
                    ctx.beginPath(); ctx.arc(on ? bx + 31 : bx + 9, by + 10, 5.5, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }
        }
        if (map.crystals) {
            for (let i = 0; i < map.crystals.length; i++) {
                const cr = map.crystals[i];
                const on = !!state.activeCrystals[cr.id] || !!state.flags[cr.flagKey];
                const cx = cr.x * TILE + TILE * 0.5, cy = cr.y * TILE + TILE * 0.5;
                const gemCol = cr.color || '#38bdf8';
                ctx.save();
                ctx.fillStyle = '#1e293b'; ctx.strokeStyle = on ? '#fde047' : '#475569'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.ellipse(cx, cy + 13, 13, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

                if (on) {
                    const bob = -3 + Math.sin(frameCount * 0.13 + i) * 3.5;
                    const cg = ctx.createRadialGradient(cx, cy + bob, 2, cx, cy + bob, 23);
                    cg.addColorStop(0, '#ffffff');
                    cg.addColorStop(0.4, gemCol);
                    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = cg;
                    ctx.beginPath(); ctx.arc(cx, cy + bob, 23, 0, Math.PI * 2); ctx.fill();

                    ctx.save();
                    ctx.translate(cx, cy + bob);
                    ctx.rotate(frameCount * 0.05 + i);
                    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 1.35); ctx.stroke();
                    ctx.restore();

                    ctx.fillStyle = gemCol;
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - 14 + bob);
                    ctx.lineTo(cx + 11, cy + bob);
                    ctx.lineTo(cx, cy + 13 + bob);
                    ctx.lineTo(cx - 11, cy + bob);
                    ctx.closePath(); ctx.fill(); ctx.stroke();

                    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - 10 + bob);
                    ctx.lineTo(cx + 4, cy - 2 + bob);
                    ctx.lineTo(cx, cy + 2 + bob);
                    ctx.lineTo(cx - 4, cy - 2 + bob);
                    ctx.closePath(); ctx.fill();

                    ctx.font = '900 11px sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
                    ctx.strokeText('★', cx, cy - 19 + bob);
                    ctx.fillStyle = '#fef08a';
                    ctx.fillText('★', cx, cy - 19 + bob);
                } else {
                    ctx.fillStyle = '#1e293b';
                    ctx.strokeStyle = gemCol; ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - 10);
                    ctx.lineTo(cx + 8, cy + 1);
                    ctx.lineTo(cx, cy + 12);
                    ctx.lineTo(cx - 8, cy + 1);
                    ctx.closePath(); ctx.fill(); ctx.stroke();

                    ctx.fillStyle = gemCol;
                    ctx.globalAlpha = 0.55;
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - 4);
                    ctx.lineTo(cx + 3.5, cy + 1);
                    ctx.lineTo(cx, cy + 6);
                    ctx.lineTo(cx - 3.5, cy + 1);
                    ctx.closePath(); ctx.fill();
                    ctx.globalAlpha = 1;
                }
                ctx.restore();
            }
        }
        if (map.riddles) {
            for (let i = 0; i < map.riddles.length; i++) {
                const rd = map.riddles[i];
                const solved = !!state.solvedRiddles[rd.group];
                const bx = rd.x * TILE, by = rd.y * TILE;
                PX.drawPixelTile(ctx, 'V', map, rd.x, rd.y, TILE, frameCount);
                ctx.save();
                ctx.strokeStyle = solved ? '#4ade80' : (rd.color || '#facc15');
                ctx.lineWidth = 2;
                ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
                ctx.font = '900 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = solved ? '#86efac' : '#fef08a';
                ctx.fillText(rd.badge || '?', bx + TILE * 0.5, by + 11);
                ctx.restore();
            }
        }

        // 3. 16x16 ドット絵宝箱
        if (map.chests) {
            for (let i = 0; i < map.chests.length; i++) {
                const ch = map.chests[i];
                const opened = !!state.openedChests[ch.id];
                PX.drawPixelObject(ctx, opened ? 'chest_open' : 'chest_closed', ch.x * TILE, ch.y * TILE, TILE, false);
            }
        }

        // 4. 16x16 ドット絵ツボ＆タル
        if (map.pots) {
            for (let i = 0; i < map.pots.length; i++) {
                const p = map.pots[i];
                const pos = getPotPos(p);
                const kind = p.kind === 'barrel' ? 'barrel' : 'pot';
                PX.drawPixelObject(ctx, kind, pos.x * TILE, pos.y * TILE, TILE, false);
            }
        }

        // 5. キャラをY座標順（奥→手前）にソートして立体的に描画！
        const drawables = [];

        // NPCs（静止＆うろうろ歩行中どちらも2コマアニメ＋4方向向き！）
        for (let i = 0; i < npcRuntime.length; i++) {
            const rt = npcRuntime[i];
            if (!isNpcActive(rt.def)) continue;
            const nx = rt.moving ? (rt.sx + (rt.tx - rt.sx) * rt.prog) : rt.x;
            const ny = rt.moving ? (rt.sy + (rt.ty - rt.sy) * rt.prog) : rt.y;
            const stepFrame = rt.moving ? (Math.floor(rt.prog * 4) % 2) : (rt.def.sprite === 'ghost' ? (Math.floor(frameCount / 18) % 2) : 0);
            drawables.push({
                sortY: ny,
                draw: () => {
                    if (rt.def.sprite && rt.def.sprite.startsWith('boss_')) {
                        const bKey = rt.def.sprite.replace('boss_', '');
                        const im = window.DQ_SPRITE_IMGS && ((window.DQ_SPRITE_IMGS.bosses && window.DQ_SPRITE_IMGS.bosses[bKey]) || (window.DQ_SPRITE_IMGS.monsters && window.DQ_SPRITE_IMGS.monsters[bKey]));
                        if (im && im.complete && im.naturalWidth > 0) {
                            ctx.imageSmoothingEnabled = true;
                            if (bKey === 'mother_kinoko' || bKey === 'mother_kinoko_dry') {
                                const cxM = nx * TILE + 20;
                                const isDry = (bKey === 'mother_kinoko_dry');
                                const bob = isDry ? 0 : (-4 + Math.sin(frameCount * 0.09) * 3);
                                ctx.save();
                                ctx.strokeStyle = isDry ? 'rgba(180, 150, 110, 0.65)' : 'rgba(163, 230, 53, 0.92)';
                                ctx.lineWidth = 2.8;
                                ctx.beginPath(); ctx.ellipse(cxM, ny * TILE + 36, 42, 13, 0, 0, Math.PI * 2); ctx.stroke();
                                ctx.shadowColor = isDry ? 'rgba(161, 130, 90, 0.55)' : 'rgba(192, 38, 211, 0.95)';
                                ctx.shadowBlur = isDry ? 10 : 22;
                                ctx.drawImage(im, nx * TILE - 32, ny * TILE - 52 + bob, 104, 104);
                                ctx.restore();
                                return;
                            }
                            if (bKey === 'abyss_nova' || bKey === 'ouroboros_omega') {
                                const cxAb = nx * TILE + 20;
                                const bob = -6 + Math.sin(frameCount * 0.08) * 4;
                                ctx.save();
                                ctx.strokeStyle = bKey === 'ouroboros_omega' ? 'rgba(253, 224, 71, 0.94)' : 'rgba(232, 121, 249, 0.92)';
                                ctx.lineWidth = 2.8;
                                ctx.beginPath(); ctx.ellipse(cxAb, ny * TILE + 36, 36, 11, 0, 0, Math.PI * 2); ctx.stroke();
                                ctx.shadowColor = bKey === 'ouroboros_omega' ? 'rgba(244, 63, 94, 0.95)' : 'rgba(192, 38, 211, 0.92)';
                                ctx.shadowBlur = 20;
                                ctx.drawImage(im, nx * TILE - 24, ny * TILE - 40 + bob, 88, 88);
                                ctx.restore();
                                return;
                            }
                            if (bKey === 'vulcanus1' || bKey === 'vulcanus2') {
                                const cxV = nx * TILE + 20;
                                const bob = -5 + Math.sin(frameCount * 0.09) * 3.5;
                                ctx.save();
                                ctx.strokeStyle = bKey === 'vulcanus2' ? 'rgba(254, 240, 138, 0.94)' : 'rgba(249, 115, 22, 0.90)';
                                ctx.lineWidth = 2.6;
                                ctx.beginPath(); ctx.ellipse(cxV, ny * TILE + 36, 34, 10, 0, 0, Math.PI * 2); ctx.stroke();
                                ctx.shadowColor = bKey === 'vulcanus2' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(249, 115, 22, 0.90)';
                                ctx.shadowBlur = 18;
                                ctx.drawImage(im, nx * TILE - 22, ny * TILE - 38 + bob, 84, 84);
                                ctx.restore();
                                return;
                            }
                            if (bKey === 'chrono_omega1' || bKey === 'chrono_omega2') {
                                const cxC = nx * TILE + 20;
                                const bob = -6 + Math.sin(frameCount * 0.08) * 3.5;
                                ctx.save();
                                ctx.strokeStyle = bKey === 'chrono_omega2' ? 'rgba(253, 224, 71, 0.92)' : 'rgba(52, 211, 153, 0.88)';
                                ctx.lineWidth = 2.6;
                                ctx.beginPath(); ctx.ellipse(cxC, ny * TILE + 36, 34, 10, 0, 0, Math.PI * 2); ctx.stroke();
                                ctx.shadowColor = bKey === 'chrono_omega2' ? 'rgba(250, 204, 21, 0.92)' : 'rgba(52, 211, 153, 0.88)';
                                ctx.shadowBlur = 18;
                                ctx.drawImage(im, nx * TILE - 22, ny * TILE - 38 + bob, 84, 84);
                                ctx.restore();
                                return;
                            }
                            if (bKey === 'seraphina1' || bKey === 'seraphina2') {
                                const cxS = nx * TILE + 20;
                                const bob = -6 + Math.sin(frameCount * 0.08) * 3.5;
                                ctx.save();
                                ctx.strokeStyle = bKey === 'seraphina2' ? 'rgba(253, 224, 71, 0.90)' : 'rgba(125, 211, 252, 0.85)';
                                ctx.lineWidth = 2.4;
                                ctx.beginPath(); ctx.ellipse(cxS, ny * TILE + 36, 32, 9, 0, 0, Math.PI * 2); ctx.stroke();
                                ctx.shadowColor = bKey === 'seraphina2' ? 'rgba(253, 224, 71, 0.9)' : 'rgba(56, 189, 248, 0.9)';
                                ctx.shadowBlur = 18;
                                ctx.drawImage(im, nx * TILE - 22, ny * TILE - 38 + bob, 84, 84);
                                ctx.restore();
                                return;
                            }
                            if (bKey === 'anubis_ra') {
                                const cxA = nx * TILE + 20, cyA = ny * TILE + 8;
                                const bob = -4 + Math.sin(frameCount * 0.08) * 3;
                                ctx.save();
                                ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
                                ctx.lineWidth = 2.2;
                                ctx.beginPath(); ctx.ellipse(cxA, ny * TILE + 36, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
                                ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
                                ctx.shadowBlur = 16;
                                ctx.drawImage(im, nx * TILE - 18, ny * TILE - 32 + bob, 76, 78);
                                ctx.restore();
                                return;
                            }
                            if (bKey === 'astral_guardian') {
                                const cxA = nx * TILE + 20, cyA = ny * TILE + 12;
                                const bob = -7 + Math.sin(frameCount * 0.09) * 4;
                                ctx.save();
                                ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
                                ctx.lineWidth = 2;
                                ctx.beginPath(); ctx.ellipse(cxA, ny * TILE + 36, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
                                ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
                                ctx.shadowBlur = 14;
                                ctx.drawImage(im, nx * TILE - 14, ny * TILE - 28 + bob, 68, 72);
                                ctx.shadowBlur = 0;
                                for (let oi = 0; oi < 3; oi++) {
                                    const oa = frameCount * 0.06 + (oi * Math.PI * 2 / 3);
                                    const ox = cxA + Math.cos(oa) * 34;
                                    const oy = cyA + bob + Math.sin(oa) * 12;
                                    ctx.fillStyle = oi === 1 ? '#fde047' : '#38bdf8';
                                    ctx.beginPath(); ctx.arc(ox, oy, 4.2, 0, Math.PI * 2); ctx.fill();
                                    ctx.fillStyle = '#ffffff';
                                    ctx.beginPath(); ctx.arc(ox, oy, 2, 0, Math.PI * 2); ctx.fill();
                                }
                                ctx.restore();
                                return;
                            }
                            const bob = Math.sin(frameCount * 0.12) * 2;
                            ctx.drawImage(im, nx * TILE - 14, ny * TILE - 28 + bob, 68, 72);
                            return;
                        }
                        if (bKey === 'mother_kinoko' || bKey === 'mother_kinoko_dry' || bKey === 'abyss_nova' || bKey === 'ouroboros_omega' || bKey === 'vulcanus1' || bKey === 'vulcanus2' || bKey === 'chrono_omega1' || bKey === 'chrono_omega2' || bKey === 'seraphina1' || bKey === 'seraphina2' || bKey === 'anubis_ra' || bKey === 'verdallos') {
                            ctx.save();
                            ctx.fillStyle = bKey === 'anubis_ra' ? '#f59e0b' : (bKey === 'verdallos' ? '#a855f7' : '#38bdf8');
                            ctx.beginPath(); ctx.arc(nx * TILE + 20, ny * TILE + 18, 16, 0, Math.PI * 2); ctx.fill();
                            ctx.restore();
                            return;
                        }
                    }
                    if (rt.def.sprite && rt.def.sprite.startsWith('mon_')) {
                        const mKey = rt.def.sprite.replace('mon_', '');
                        const im = window.DQ_SPRITE_IMGS && window.DQ_SPRITE_IMGS.monsters && window.DQ_SPRITE_IMGS.monsters[mKey];
                        if (im && im.complete && im.naturalWidth > 0) {
                            ctx.imageSmoothingEnabled = true;
                            const bob = Math.sin(frameCount * 0.16 + nx) * 3;
                            ctx.fillStyle = 'rgba(0,0,0,0.38)';
                            ctx.beginPath(); ctx.ellipse(nx * TILE + 20, ny * TILE + 34, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
                            ctx.drawImage(im, nx * TILE - 8, ny * TILE - 14 + bob, 56, 54);
                            return;
                        }
                    }
                    PX.drawPixelChar(ctx, rt.def.sprite, rt.dir, stepFrame, nx * TILE, ny * TILE, TILE);
                }
            });
        }

        // パーティ隊列（ブレイバーの後ろに前衛の他メンバー最大3人がついて歩く！）
        const heroWalkFrame = moveState.moving ? (Math.floor(moveState.prog * 2) % 2) : (Math.floor(frameCount / 28) % 2);
        const followers = state.party.slice(0, 4).filter((fh) => fh.id !== 'braver').slice(0, 3);
        for (let fi = followers.length - 1; fi >= 0; fi--) {
            const tr = trail[fi] || { x: state.px, y: state.py, dir: state.dir };
            const h = followers[fi];
            drawables.push({
                sortY: tr.y,
                draw: () => PX.drawPixelChar(ctx, h.id, tr.dir || state.dir, heroWalkFrame, tr.x * TILE, tr.y * TILE, TILE)
            });
        }

        // 主人公ブレイバー（カットシーン中の頭上エモート表示対応！）
        drawables.push({
            sortY: heroY + 0.01,
            draw: () => {
                PX.drawPixelChar(ctx, 'braver', state.dir, heroWalkFrame, heroX * TILE, heroY * TILE, TILE);
                if (cutscene && cutscene.playerEmote) {
                    ctx.save();
                    const ex = heroX * TILE + TILE * 0.5;
                    const ey = heroY * TILE - 14;
                    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.roundRect(ex - 12, ey - 12, 24, 20, 6); ctx.fill(); ctx.stroke();
                    ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#dc2626';
                    ctx.fillText(cutscene.playerEmote, ex, ey - 1);
                    ctx.restore();
                }
            }
        });

        // カットシーン用：高速ダッシュ残像＆イベントキャラ（駆け込む少年・猛ダッシュするガルド等！）
        if (cutscene) {
            if (cutscene.trails && cutscene.trails.length) {
                cutscene.trails.forEach((tr) => {
                    drawables.push({
                        sortY: tr.y - 0.05,
                        draw: () => {
                            ctx.save();
                            ctx.globalAlpha = (tr.life / tr.maxLife) * 0.48;
                            PX.drawPixelChar(ctx, tr.sprite, tr.dir, 1, tr.x * TILE, tr.y * TILE, TILE);
                            ctx.restore();
                        }
                    });
                });
            }
            Object.keys(cutscene.actors).forEach((ak) => {
                const a = cutscene.actors[ak];
                const sf = a.moving ? (Math.floor(frameCount / 4) % 2) : 0;
                drawables.push({
                    sortY: a.y + 0.02,
                    draw: () => {
                        if (a.sprite && a.sprite.startsWith('mon_')) {
                            const mKey = a.sprite.replace('mon_', '');
                            const im = window.DQ_SPRITE_IMGS && window.DQ_SPRITE_IMGS.monsters && window.DQ_SPRITE_IMGS.monsters[mKey];
                            if (im && im.complete && im.naturalWidth > 0) {
                                ctx.imageSmoothingEnabled = true;
                                const bob = Math.sin(frameCount * 0.16 + a.x) * 3;
                                ctx.fillStyle = 'rgba(0,0,0,0.38)';
                                ctx.beginPath(); ctx.ellipse(a.x * TILE + 20, a.y * TILE + 34, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
                                ctx.drawImage(im, a.x * TILE - 8, a.y * TILE - 14 + bob, 56, 54);
                            }
                        } else {
                            PX.drawPixelChar(ctx, a.sprite, a.dir, sf, a.x * TILE, a.y * TILE, TILE);
                        }
                        if (a.emote) {
                            ctx.save();
                            const ex = a.x * TILE + TILE * 0.5;
                            const ey = a.y * TILE - 14;
                            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                            ctx.beginPath(); ctx.roundRect(ex - 12, ey - 12, 24, 20, 6); ctx.fill(); ctx.stroke();
                            ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                            ctx.fillStyle = '#dc2626';
                            ctx.fillText(a.emote, ex, ey - 1);
                            ctx.restore();
                        }
                    }
                });
            });
        }

        drawables.sort((a, b) => a.sortY - b.sortY);
        for (let i = 0; i < drawables.length; i++) drawables[i].draw();

        // ★魔導宰相ネクロス等の『暗黒結界』＆クリスタル共鳴リンク＆結界破壊バースト描画！
        if (map.barrier && !state.flags[map.barrier.flagKey]) {
            const b = map.barrier;
            const bcx = (b.bossX + 0.5) * TILE;
            const bcy = (b.bossY + 0.85) * TILE;
            const grp = (map.crystals || []).filter((c) => c.flagKey === b.flagKey);
            const litCnt = grp.filter((c) => state.activeCrystals[c.id]).length;
            const cracked = litCnt > 0;
            const pulse = Math.sin(frameCount * (cracked ? 0.24 : 0.09));
            const flick = cracked && (frameCount % 18 < 3) ? 0.55 : 1.0;

            ctx.save();
            // 1) 東西の境界クリスタルから結界へ伸びる魔力エネルギー線（結界との繋がりを視覚化！）
            grp.forEach((cr, ci) => {
                const isLit = !!state.activeCrystals[cr.id];
                const crx = (cr.x + 0.5) * TILE;
                const cry = (cr.y + 0.5) * TILE;
                ctx.save();
                ctx.strokeStyle = isLit ? 'rgba(56, 189, 248, 0.72)' : 'rgba(168, 85, 247, 0.36)';
                ctx.lineWidth = isLit ? 3.2 : 2.0;
                ctx.setLineDash(isLit ? [10, 6] : [6, 8]);
                ctx.lineDashOffset = (isLit ? -frameCount * 1.4 : frameCount * 0.7) * (ci === 0 ? 1 : -1);
                ctx.beginPath();
                ctx.moveTo(crx, cry);
                ctx.quadraticCurveTo((crx + bcx) * 0.5, Math.min(cry, bcy) - 18, bcx, bcy - 10);
                ctx.stroke();
                ctx.restore();
            });

            // 2) 中央封印扉 (doorX, doorY) を覆う暗黒結界の光の壁
            const dx = b.doorX * TILE, dy = b.doorY * TILE;
            ctx.globalAlpha = flick;
            const wallG = ctx.createLinearGradient(dx, dy, dx, dy + TILE);
            wallG.addColorStop(0, 'rgba(192, 132, 252, 0.65)');
            wallG.addColorStop(0.5, 'rgba(225, 29, 72, 0.50)');
            wallG.addColorStop(1, 'rgba(88, 28, 135, 0.72)');
            ctx.fillStyle = wallG;
            ctx.fillRect(dx + 2, dy + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = cracked ? '#38bdf8' : '#e879f9';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(dx + 3, dy + 3, TILE - 6, TILE - 6);

            // 3) ネクロスを包み込む回転する暗黒結界ドーム＆六角魔方陣！
            const rDome = 54 + pulse * 3;
            const dg = ctx.createRadialGradient(bcx, bcy - 8, 10, bcx, bcy - 8, rDome);
            dg.addColorStop(0, 'rgba(147, 51, 234, 0.14)');
            dg.addColorStop(0.68, cracked ? 'rgba(56, 189, 248, 0.28)' : 'rgba(192, 132, 252, 0.28)');
            dg.addColorStop(1, 'rgba(225, 29, 72, 0.55)');
            ctx.fillStyle = dg;
            ctx.beginPath(); ctx.arc(bcx, bcy - 8, rDome, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = cracked ? 'rgba(125, 211, 252, 0.88)' : 'rgba(232, 121, 249, 0.85)';
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(bcx, bcy - 8, rDome, 0, Math.PI * 2); ctx.stroke();

            // 回転する六角結界リング
            ctx.save();
            ctx.translate(bcx, bcy - 8);
            ctx.rotate(frameCount * (cracked ? -0.025 : 0.014));
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.62)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
                const a = (Math.PI / 3) * k;
                const hx = Math.cos(a) * (rDome - 6), hy = Math.sin(a) * (rDome - 6);
                if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
            }
            ctx.closePath(); ctx.stroke();
            ctx.restore();

            // 1つ点灯済みなら結界に走る光の亀裂（ヒビ）を描画！
            if (cracked) {
                ctx.strokeStyle = '#e0f2fe';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(bcx - 32, bcy - 34); ctx.lineTo(bcx - 10, bcy - 18); ctx.lineTo(bcx - 18, bcy - 2); ctx.lineTo(bcx + 6, bcy + 14);
                ctx.moveTo(bcx + 28, bcy - 26); ctx.lineTo(bcx + 8, bcy - 10); ctx.lineTo(bcx + 20, bcy + 8);
                ctx.stroke();
            }

            // 結界ステータスラベル（頭上）
            ctx.font = '900 10px "Hiragino Kaku Gothic ProN", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const lblTxt = cracked ? '⚡ 暗黒結界（ヒビ割れ・あと1つ!）' : '🛡 暗黒結界（東西2結晶で破壊）';
            const twB = ctx.measureText(lblTxt).width + 12;
            ctx.fillStyle = 'rgba(15, 7, 30, 0.86)';
            ctx.strokeStyle = cracked ? '#38bdf8' : '#e879f9';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(bcx - twB * 0.5, bcy - rDome - 22, twB, 18, 999); ctx.fill(); ctx.stroke();
            ctx.fillStyle = cracked ? '#bae6fd' : '#f5d0fe';
            ctx.fillText(lblTxt, bcx, bcy - rDome - 13);
            ctx.restore();
        }

        // ★結界粉砕バースト演出（2つ目のクリスタル共鳴時に発動！）
        if (barrierShatterFx && barrierShatterFx.timer > 0) {
            const fx = barrierShatterFx;
            fx.timer--;
            const p = 1 - (fx.timer / fx.maxTimer);
            ctx.save();
            // 拡大する光波リング
            ctx.globalAlpha = Math.max(0, 1 - p);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 6 * (1 - p) + 1;
            ctx.beginPath(); ctx.arc(fx.cx, fx.cy, 24 + p * 180, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 3 * (1 - p) + 1;
            ctx.beginPath(); ctx.arc(fx.cx, fx.cy, 12 + p * 130, 0, Math.PI * 2); ctx.stroke();
            // 砕け散る結界の破片パーティクル
            fx.shards.forEach((sh) => {
                sh.x += sh.vx; sh.y += sh.vy; sh.vy += 0.14; sh.rot += sh.vrot;
                ctx.save();
                ctx.translate(sh.x, sh.y);
                ctx.rotate(sh.rot);
                ctx.fillStyle = sh.col;
                ctx.fillRect(-sh.sz * 0.5, -sh.sz * 0.5, sh.sz, sh.sz * 0.6);
                ctx.restore();
            });
            // 画面全体の閃光（最初の数フレーム）
            if (fx.timer > fx.maxTimer - 12) {
                const fa = ((fx.timer - (fx.maxTimer - 12)) / 12) * 0.55;
                ctx.fillStyle = `rgba(224, 242, 254, ${fa.toFixed(2)})`;
                ctx.fillRect(camX, camY, V_W, V_H);
            }
            ctx.restore();
            if (fx.timer <= 0) barrierShatterFx = null;
        }

        // ★零度の蒼鏡宮：氷塊ブロック・オーロラ光線・回転ミラー・受光プリズム描画
        if (blockRuntime.length > 0) {
            blockRuntime.forEach((b) => {
                const bx = b.x * TILE, by = b.y * TILE;
                const onTg = (map.blockTargets || []).some((tg) => tg.x === b.x && tg.y === b.y);
                ctx.save();
                ctx.fillStyle = onTg ? '#86efac' : '#7dd3fc';
                ctx.strokeStyle = onTg ? '#16a34a' : '#0284c7';
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(bx + 4, by + 4, TILE - 8, TILE - 8, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.65)';
                ctx.fillRect(bx + 8, by + 7, TILE - 20, 6);
                ctx.restore();
            });
        }
        if (map.laserSources && map.laserSources.length > 0) {
            const { segments, hitTargets } = traceLasers(map);
            ctx.save();
            segments.forEach((seg) => {
                const x1 = (seg.x1 + 0.5) * TILE, y1 = (seg.y1 + 0.5) * TILE;
                const x2 = (seg.x2 + 0.5) * TILE, y2 = (seg.y2 + 0.5) * TILE;
                ctx.strokeStyle = seg.color; ctx.globalAlpha = 0.45 + Math.sin(frameCount * 0.25) * 0.12;
                ctx.lineWidth = 9; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.95; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
            });
            ctx.globalAlpha = 1;
            map.laserSources.forEach((src) => {
                const cx = (src.x + 0.5) * TILE, cy = (src.y + 0.5) * TILE;
                ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
            });
            (map.laserTargets || []).forEach((tg) => {
                const cx = (tg.x + 0.5) * TILE, cy = (tg.y + 0.5) * TILE;
                const lit = hitTargets.some((h) => h.id === tg.id) || !!(tg.flagKey && state.flags[tg.flagKey]);
                ctx.fillStyle = lit ? '#fde047' : '#334155';
                ctx.strokeStyle = lit ? '#ffffff' : '#94a3b8'; ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(cx, cy - 15); ctx.lineTo(cx + 14, cy); ctx.lineTo(cx, cy + 15); ctx.lineTo(cx - 14, cy);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                if (lit) {
                    ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#fef08a'; ctx.fillText('★', cx, cy - 18);
                }
            });
            (map.mirrors || []).forEach((mr) => {
                const bx = mr.x * TILE, by = mr.y * TILE;
                const o = getMirrorOrient(mr);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(bx + 20, by + 20, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
                ctx.beginPath();
                if (o === '/') { ctx.moveTo(bx + 9, by + 31); ctx.lineTo(bx + 31, by + 9); }
                else { ctx.moveTo(bx + 9, by + 9); ctx.lineTo(bx + 31, by + 31); }
                ctx.stroke();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
                ctx.beginPath();
                if (o === '/') { ctx.moveTo(bx + 9, by + 31); ctx.lineTo(bx + 31, by + 9); }
                else { ctx.moveTo(bx + 9, by + 9); ctx.lineTo(bx + 31, by + 31); }
                ctx.stroke();
            });
            ctx.restore();
        }

        // ★最終章：王都アルカディア噴水陥没クレーター演出 ＆ 腐蝕の菌糸宝庫（陽光シャフト＆胞子霧）
        if (map.id === 'arcadia_town' && state && state.flags && state.flags.fountain_sinkhole_open) {
            const cxK = 16.5 * TILE, cyK = 11.5 * TILE;
            ctx.save();
            const gCr = ctx.createRadialGradient(cxK, cyK, 14, cxK, cyK, 76);
            gCr.addColorStop(0, 'rgba(168, 85, 247, 0.42)');
            gCr.addColorStop(0.6, 'rgba(132, 204, 22, 0.25)');
            gCr.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = gCr; ctx.beginPath(); ctx.arc(cxK, cyK, 76, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 2.6;
            ctx.setLineDash([7, 5]);
            ctx.beginPath(); ctx.arc(cxK, cyK, 48 + Math.sin(frameCount * 0.1) * 3, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            for (let si = 0; si < 8; si++) {
                const sx = cxK + Math.cos(frameCount * 0.04 + si * 0.8) * 36;
                const sy = cyK - ((frameCount * 0.7 + si * 13) % 52);
                ctx.fillStyle = si % 2 === 0 ? '#bef264' : '#e879f9';
                ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.font = '900 12px "Hiragino Kaku Gothic ProN", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.lineWidth = 4; ctx.strokeStyle = '#090d1a';
            ctx.strokeText('🕳️ 陥没迷宮へ', cxK, 10 * TILE - 4);
            ctx.fillStyle = '#bef264';
            ctx.fillText('🕳️ 陥没迷宮へ', cxK, 10 * TILE - 4);
            ctx.restore();
        }
        if (map.sunbeamCenter) {
            const sx = (map.sunbeamCenter.x + 0.5) * TILE;
            const sy = (map.sunbeamCenter.y + 0.5) * TILE;
            ctx.save();
            const sg = ctx.createLinearGradient(sx, sy - 260, sx, sy + 70);
            sg.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
            sg.addColorStop(0.6, 'rgba(217, 249, 157, 0.22)');
            sg.addColorStop(1, 'rgba(254, 249, 195, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.moveTo(sx - 44, sy - 260); ctx.lineTo(sx + 44, sy - 260); ctx.lineTo(sx + 88, sy + 64); ctx.lineTo(sx - 88, sy + 64); ctx.closePath(); ctx.fill();
            ctx.restore();
        }
        if (map.sporeMist) {
            ctx.save();
            ctx.fillStyle = 'rgba(26, 16, 36, 0.12)';
            ctx.fillRect(camX, camY, V_W, V_H);
            for (let si = 0; si < 26; si++) {
                const spx = camX + ((si * 131 + Math.sin(frameCount * 0.03 + si) * 28) % V_W + V_W) % V_W;
                const spy = camY + ((si * 79 - frameCount * (0.45 + (si % 3) * 0.2)) % V_H + V_H) % V_H;
                const al = 0.34 + 0.44 * Math.abs(Math.sin(frameCount * 0.07 + si));
                ctx.fillStyle = si % 3 === 0 ? `rgba(190, 242, 100, ${al.toFixed(2)})` : (si % 2 === 0 ? `rgba(232, 121, 249, ${al.toFixed(2)})` : `rgba(251, 113, 133, ${al.toFixed(2)})`);
                ctx.beginPath(); ctx.arc(spx, spy, si % 4 === 0 ? 3.0 : 1.8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // ★終焉の境界聖域：星灯ビーコン・次元ダイヤル・鏡写しの双子影・深淵オーラ描画
        if (map.starBeacons) {
            map.starBeacons.forEach((bc) => {
                const lit = !!(state && state.litBeacons && state.litBeacons[bc.id]);
                const cx = (bc.x + 0.5) * TILE, cy = (bc.y + 0.5) * TILE;
                ctx.save();
                ctx.fillStyle = lit ? '#451a03' : '#1e1b4b';
                ctx.strokeStyle = lit ? '#fde047' : '#a855f7'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(lit ? '🌟' : '🕯️', cx, cy + 1);
                ctx.restore();
            });
        }
        if (map.rotDials) {
            map.rotDials.forEach((dl) => {
                const cx = (dl.x + 0.5) * TILE, cy = (dl.y + 0.5) * TILE;
                ctx.save();
                ctx.fillStyle = '#2e1065'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(dl.x * TILE + 5, dl.y * TILE + 5, TILE - 10, TILE - 10, 7); ctx.fill(); ctx.stroke();
                ctx.font = '17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('⚙️', cx, cy + 1);
                ctx.restore();
            });
        }
        if (map.mirrorTwin && twinState) {
            const tx = twinState.x * TILE, ty = twinState.y * TILE;
            ctx.save();
            ctx.shadowColor = 'rgba(232, 121, 249, 0.95)';
            ctx.shadowBlur = 14;
            ctx.globalAlpha = 0.85;
            PX.drawPixelChar(ctx, 'ghost', twinState.dir, Math.floor(frameCount / 14) % 2, tx, ty, TILE);
            ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(tx + TILE * 0.5, ty + TILE - 4, 14, 5, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }
        if (map.abyssAura) {
            ctx.save();
            ctx.fillStyle = 'rgba(24, 6, 46, 0.12)';
            ctx.fillRect(camX, camY, V_W, V_H);
            for (let si = 0; si < 22; si++) {
                const spx = camX + ((si * 149 + Math.cos(frameCount * 0.03 + si) * 24) % V_W + V_W) % V_W;
                const spy = camY + ((si * 91 - frameCount * (0.55 + (si % 3) * 0.2)) % V_H + V_H) % V_H;
                const al = 0.30 + 0.42 * Math.abs(Math.sin(frameCount * 0.07 + si));
                ctx.fillStyle = si % 3 === 0 ? `rgba(244, 63, 94, ${al.toFixed(2)})` : (si % 2 === 0 ? `rgba(232, 121, 249, ${al.toFixed(2)})` : `rgba(253, 224, 71, ${al.toFixed(2)})`);
                ctx.beginPath(); ctx.arc(spx, spy, si % 4 === 0 ? 2.6 : 1.6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // ★紅蓮の鍛冶神殿：鍛造ステーション・龍頭砲台・耐熱シールド柱・運搬温度バー・火の粉演出
        if (map.forgeStations) {
            map.forgeStations.forEach((fs) => {
                const bx = fs.x * TILE, by = fs.y * TILE;
                ctx.save();
                ctx.fillStyle = fs.kind === 'furnace' ? '#991b1b' : (fs.kind === 'anvil' ? '#334155' : '#0369a1');
                ctx.strokeStyle = fs.kind === 'furnace' ? '#facc15' : (fs.kind === 'anvil' ? '#fb923c' : '#7dd3fc');
                ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(bx + 3, by + 3, TILE - 6, TILE - 6, 7); ctx.fill(); ctx.stroke();
                ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(fs.kind === 'furnace' ? '🔥' : (fs.kind === 'anvil' ? '🔨' : '💧'), bx + TILE * 0.5, by + TILE * 0.52);
                ctx.restore();
            });
        }
        if (map.flameJets) {
            map.flameJets.forEach((jt) => {
                const bx = jt.x * TILE, by = jt.y * TILE;
                const js = getFlameJetState(jt, frameCount);
                ctx.save();
                ctx.fillStyle = '#1f0b0b'; ctx.strokeStyle = js.active ? '#fef08a' : (js.warn ? '#f97316' : '#7f1d1d');
                ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(bx + 3, by + 3, TILE - 6, TILE - 6, 6); ctx.fill(); ctx.stroke();
                ctx.font = '17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🐉', bx + TILE * 0.5, by + TILE * 0.52);
                ctx.restore();
            });
        }
        if (shieldRuntime.length > 0) {
            shieldRuntime.forEach((sp) => {
                const bx = sp.x * TILE, by = sp.y * TILE;
                ctx.save();
                ctx.fillStyle = '#292524'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.8;
                ctx.beginPath(); ctx.roundRect(bx + 4, by + 4, TILE - 8, TILE - 8, 5); ctx.fill(); ctx.stroke();
                ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🛡️', bx + TILE * 0.5, by + TILE * 0.52);
                ctx.restore();
            });
        }
        if (forgeCarry) {
            const pxDraw = (moveState.moving ? (moveState.sx + (moveState.tx - moveState.sx) * moveState.prog) : state.px) * TILE;
            const pyDraw = (moveState.moving ? (moveState.sy + (moveState.ty - moveState.sy) * moveState.prog) : state.py) * TILE;
            const pct = Math.max(0, Math.min(1, forgeCarry.heat / (forgeCarry.maxHeat || 26)));
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(pxDraw - 6, pyDraw - 18, TILE + 12, 12);
            ctx.fillStyle = forgeCarry.stage === 'forged' ? '#38bdf8' : (pct > 0.35 ? '#f97316' : '#ef4444');
            ctx.fillRect(pxDraw - 4, pyDraw - 16, Math.round((TILE + 8) * pct), 8);
            ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.fillStyle = '#fef08a';
            ctx.fillText(`${forgeCarry.stage === 'forged' ? '🔨楔' : '🔥鉄'} ${forgeCarry.heat}`, pxDraw + TILE * 0.5, pyDraw - 20);
            ctx.restore();
        }
        if (map.forgeEmbers) {
            ctx.save();
            ctx.fillStyle = 'rgba(69, 10, 10, 0.10)';
            ctx.fillRect(camX, camY, V_W, V_H);
            for (let si = 0; si < 22; si++) {
                const spx = camX + ((si * 137 + Math.sin(frameCount * 0.04 + si) * 20) % V_W + V_W) % V_W;
                const spy = camY + ((si * 83 - frameCount * (0.65 + (si % 3) * 0.25)) % V_H + V_H) % V_H;
                const al = 0.32 + 0.42 * Math.abs(Math.sin(frameCount * 0.08 + si));
                ctx.fillStyle = si % 3 === 0 ? `rgba(254, 240, 138, ${al.toFixed(2)})` : (si % 2 === 0 ? `rgba(249, 115, 22, ${al.toFixed(2)})` : `rgba(239, 68, 68, ${al.toFixed(2)})`);
                ctx.beginPath(); ctx.arc(spx, spy, si % 4 === 0 ? 2.5 : 1.6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // ★虚空の星暦神殿：位相スイッチ・重力反転装置・巡回防衛ドローン・星海オーラ描画
        if (map.phaseSwitches) {
            const curP = (state && state.astralPhase) || 'emerald';
            map.phaseSwitches.forEach((sw) => {
                const cx = (sw.x + 0.5) * TILE, cy = (sw.y + 0.5) * TILE;
                ctx.save();
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = curP === 'emerald' ? '#10b981' : '#f43f5e';
                ctx.beginPath(); ctx.arc(cx, cy, 9 + Math.sin(frameCount * 0.12) * 1.5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 2.5, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            });
        }
        if (map.gravitySwitches) {
            map.gravitySwitches.forEach((gsw) => {
                const cx = (gsw.x + 0.5) * TILE, cy = (gsw.y + 0.5) * TILE;
                ctx.save();
                ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = gravityInverted ? '#f0abfc' : '#38bdf8'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.roundRect(gsw.x * TILE + 5, gsw.y * TILE + 5, TILE - 10, TILE - 10, 7); ctx.fill(); ctx.stroke();
                ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = '#fde047'; ctx.fillText(gravityInverted ? '⇅' : '⇵', cx, cy + 1);
                ctx.restore();
            });
        }
        if (droneRuntime.length > 0) {
            droneRuntime.forEach((dr) => {
                const cx = (dr.x + 0.5) * TILE, cy = (dr.y + 0.5) * TILE - 3 + Math.sin(frameCount * 0.14) * 2.5;
                ctx.save();
                ctx.fillStyle = 'rgba(0,0,0,0.42)';
                ctx.beginPath(); ctx.ellipse(cx, (dr.y + 0.85) * TILE, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                const eyeOff = { up: [0, -4], down: [0, 4], left: [-4, 0], right: [4, 0] }[dr.dir] || [0, 4];
                ctx.fillStyle = '#f43f5e';
                ctx.beginPath(); ctx.arc(cx + eyeOff[0], cy + eyeOff[1], 5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(cx + eyeOff[0], cy + eyeOff[1], 2.2, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            });
        }
        if (map.cosmicAura) {
            ctx.save();
            ctx.fillStyle = 'rgba(30, 10, 68, 0.12)';
            ctx.fillRect(camX, camY, V_W, V_H);
            for (let si = 0; si < 22; si++) {
                const spx = camX + ((si * 151 + frameCount * 0.4) % V_W);
                const spy = camY + ((si * 89 - frameCount * (0.45 + (si % 3) * 0.2)) % V_H + V_H) % V_H;
                const al = 0.28 + 0.40 * Math.abs(Math.sin(frameCount * 0.06 + si));
                ctx.fillStyle = si % 3 === 0 ? `rgba(253, 224, 71, ${al.toFixed(2)})` : (si % 3 === 1 ? `rgba(167, 139, 250, ${al.toFixed(2)})` : `rgba(52, 211, 153, ${al.toFixed(2)})`);
                ctx.beginPath(); ctx.arc(spx, spy, si % 4 === 0 ? 2.4 : 1.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // ★零度の蒼鏡宮：オーロラの光粒＆雪晶オーラ演出！
        if (map.auroraSnow) {
            ctx.save();
            const aurG = ctx.createLinearGradient(camX, camY, camX + V_W, camY + 140);
            aurG.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
            aurG.addColorStop(0.5, 'rgba(167, 139, 250, 0.10)');
            aurG.addColorStop(1, 'rgba(45, 212, 191, 0.08)');
            ctx.fillStyle = aurG;
            ctx.fillRect(camX, camY, V_W, V_H);
            for (let si = 0; si < 20; si++) {
                const spx = camX + ((si * 139 + Math.sin(frameCount * 0.03 + si) * 28) % V_W + V_W) % V_W;
                const spy = camY + ((si * 97 + frameCount * (0.55 + (si % 3) * 0.25)) % V_H);
                const al = 0.30 + 0.40 * Math.abs(Math.sin(frameCount * 0.06 + si));
                ctx.fillStyle = si % 3 === 0 ? `rgba(186, 230, 253, ${al.toFixed(2)})` : (si % 3 === 1 ? `rgba(196, 181, 253, ${al.toFixed(2)})` : `rgba(255, 255, 255, ${al.toFixed(2)})`);
                ctx.beginPath(); ctx.arc(spx, spy, si % 2 === 0 ? 2.2 : 1.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // ★滅砂の禁忌迷宮：舞い散る黄金の砂塵オーラ演出！
        if (map.sandstorm) {
            ctx.save();
            ctx.fillStyle = 'rgba(120, 53, 15, 0.14)';
            ctx.fillRect(camX, camY, V_W, V_H);
            for (let si = 0; si < 22; si++) {
                const spx = camX + ((si * 149 + frameCount * (1.2 + (si % 3) * 0.45)) % V_W);
                const spy = camY + ((si * 83 + Math.sin(frameCount * 0.05 + si) * 18) % V_H + V_H) % V_H;
                const al = 0.25 + 0.35 * Math.abs(Math.sin(frameCount * 0.07 + si));
                ctx.fillStyle = si % 3 === 0 ? `rgba(253, 224, 71, ${al.toFixed(2)})` : `rgba(245, 158, 11, ${al.toFixed(2)})`;
                ctx.fillRect(spx, spy, 4, 2);
            }
            ctx.restore();
        }

        // ★禁断の魔獣の森：危険エリアの妖しい深霧＆胞子オーラ演出！
        if (map.darkForest) {
            ctx.save();
            ctx.fillStyle = 'rgba(20, 8, 42, 0.34)';
            ctx.fillRect(camX, camY, V_W, V_H);
            for (let si = 0; si < 24; si++) {
                const spx = camX + ((si * 137 + frameCount * (0.45 + (si % 3) * 0.2)) % V_W);
                const spy = camY + ((si * 97 - frameCount * (0.35 + (si % 4) * 0.15)) % V_H + V_H) % V_H;
                const al = 0.28 + 0.35 * Math.abs(Math.sin(frameCount * 0.05 + si));
                ctx.fillStyle = si % 3 === 0 ? `rgba(244, 63, 94, ${al.toFixed(2)})` : `rgba(192, 132, 252, ${al.toFixed(2)})`;
                ctx.beginPath(); ctx.arc(spx, spy, 2.2 + (si % 2), 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // 6. 町の建物屋根プレート（「宿屋」「食事処」「武具」「教会」が一目でわかる！）
        if (map.buildingLabels) {
            ctx.save();
            ctx.font = '900 11px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = 0; i < map.buildingLabels.length; i++) {
                const lb = map.buildingLabels[i];
                const lx = lb.x * TILE;
                const ly = lb.y * TILE;
                const tw = ctx.measureText(lb.text).width + 14;
                ctx.fillStyle = 'rgba(8, 12, 24, 0.88)';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.roundRect(lx - tw * 0.5, ly - 10, tw, 20, 5);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#fef9c3';
                ctx.fillText(lb.text, lx, ly + 0.5);
            }
            ctx.restore();
        }

        ctx.restore();

        // 白銀の雪原・隠れ里フロストのしんしん降る雪エフェクト！
        if (map.snowy) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            for (let si = 0; si < 26; si++) {
                const sx = (si * 89 + frameCount * (0.65 + (si % 3) * 0.25)) % V_W;
                const sy = (si * 61 + frameCount * (1.15 + (si % 4) * 0.30)) % V_H;
                ctx.beginPath(); ctx.arc(sx, sy, 1.8 + (si % 2), 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        // 霧の樹海・霧の港町ポルト（クラーケス撃破前）の幻想的な霧エフェクト！
        const isMistyNow = map.misty || (map.mistyUntilFlag && !state.flags[map.mistyUntilFlag]);
        if (isMistyNow) {
            ctx.save();
            ctx.fillStyle = 'rgba(203, 213, 225, 0.17)';
            ctx.fillRect(0, 0, V_W, V_H);
            const drift = (frameCount * 0.45) % V_W;
            ctx.fillStyle = 'rgba(226, 232, 240, 0.10)';
            ctx.beginPath(); ctx.ellipse(drift, 140, 260, 75, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse((drift + 480) % V_W, 380, 310, 85, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // ★星紋位相マップ専用：現在の星位（蒼/紅）＆星結晶の進捗インジケータ
        if (map.phaseFlag) {
            const isRed = !!state.flags[map.phaseFlag];
            const crys = map.crystals || [];
            const litCnt = crys.filter((c) => state.activeCrystals[c.id] || state.flags[c.flagKey]).length;
            ctx.save();
            const bx = V_W * 0.5 - 165, by = 48, bw = 330, bh = 26;
            ctx.fillStyle = isRed ? 'rgba(69, 10, 26, 0.90)' : 'rgba(12, 34, 66, 0.90)';
            ctx.strokeStyle = isRed ? '#fb7185' : '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 999); ctx.fill(); ctx.stroke();
            ctx.font = '900 12px "Hiragino Kaku Gothic ProN", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#f8fafc';
            const phTxt = isRed ? '🔴 現在の星位：紅（裏ワープ）' : '🔵 現在の星位：蒼（表ワープ）';
            const crTxt = ` ／ ★結晶 ${litCnt}/${crys.length}`;
            ctx.fillText(phTxt + crTxt, V_W * 0.5, by + bh * 0.5 + 0.5);
            ctx.restore();
        }

        // ★終焉の境界聖域 1F：深淵の暗闇視界マスク（オフスクリーン合成でプレイヤー＆点灯ビーコン周囲を照らす！）
        if (map.darkness) {
            const litCnt = (map.starBeacons || []).filter((b) => state && state.litBeacons && state.litBeacons[b.id]).length;
            const totalB = (map.starBeacons || []).length || 1;
            if (litCnt < totalB) {
            if (!darkCanvas) {
                darkCanvas = document.createElement('canvas');
                darkCanvas.width = V_W; darkCanvas.height = V_H;
            }
            const dctx = darkCanvas.getContext('2d');
            dctx.globalCompositeOperation = 'source-over';
            dctx.clearRect(0, 0, V_W, V_H);
            const darkAlpha = Math.max(0.32, 0.88 - (litCnt / totalB) * 0.54);
            dctx.fillStyle = `rgba(4, 2, 14, ${darkAlpha.toFixed(2)})`;
            dctx.fillRect(0, 0, V_W, V_H);
            dctx.globalCompositeOperation = 'destination-out';
            const punchLight = (wx, wy, rad) => {
                const sx = wx - camX, sy = wy - camY;
                const g = dctx.createRadialGradient(sx, sy, rad * 0.22, sx, sy, rad);
                g.addColorStop(0, 'rgba(0,0,0,1)');
                g.addColorStop(0.65, 'rgba(0,0,0,0.82)');
                g.addColorStop(1, 'rgba(0,0,0,0)');
                dctx.fillStyle = g;
                dctx.beginPath(); dctx.arc(sx, sy, rad, 0, Math.PI * 2); dctx.fill();
            };
            const pDrawX = (moveState.moving ? (moveState.sx + (moveState.tx - moveState.sx) * moveState.prog) : state.px) * TILE + TILE * 0.5;
            const pDrawY = (moveState.moving ? (moveState.sy + (moveState.ty - moveState.sy) * moveState.prog) : state.py) * TILE + TILE * 0.5;
            punchLight(pDrawX, pDrawY, 155 + Math.sin(frameCount * 0.08) * 6);
            (map.starBeacons || []).forEach((bc) => {
                if (state && state.litBeacons && state.litBeacons[bc.id]) {
                    punchLight((bc.x + 0.5) * TILE, (bc.y + 0.5) * TILE, 210);
                } else {
                    punchLight((bc.x + 0.5) * TILE, (bc.y + 0.5) * TILE, 54);
                }
            });
            ctx.drawImage(darkCanvas, 0, 0);
            }
        }

        // ★ワープ転移時の行き先ルーム名トースト（今どの部屋に飛んだか一目でわかる！）
        if (warpToast.timer > 0) {
            warpToast.timer--;
            const alpha = warpToast.timer < 20 ? (warpToast.timer / 20) : 1;
            ctx.save();
            ctx.globalAlpha = alpha;
            const tw = 260, th = 28;
            const tx = V_W * 0.5 - tw * 0.5, ty = 80;
            ctx.fillStyle = warpToast.isRed ? 'rgba(136, 19, 55, 0.90)' : 'rgba(15, 23, 42, 0.90)';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, 8); ctx.fill(); ctx.stroke();
            ctx.font = '900 13px "Hiragino Kaku Gothic ProN", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fef08a';
            ctx.fillText(warpToast.text, V_W * 0.5, ty + th * 0.5 + 0.5);
            ctx.restore();
        }
    }

    // =========================================================================
    // 10. INIT & TITLE LINEUP
    // =========================================================================
    function showLock() {
        mode = 'locked';
        document.getElementById('title-overlay').classList.add('hidden');
        document.getElementById('lock-overlay').classList.remove('hidden');
    }

    function updateContinueButtonUI() {
        const btn = document.getElementById('btn-continue-auto');
        if (!btn) return;
        const slots = ['auto', '1', '2', '3'];
        let count = 0;
        for (let i = 0; i < slots.length; i++) {
            try { if (localStorage.getItem(DQ_SAVE_PREFIX + slots[i])) count++; } catch (err) {}
        }
        if (count > 0) {
            btn.classList.add('gold');
            btn.textContent = `📖 ぼうけんのしょ（つづきから・${count}件）`;
        } else {
            btn.classList.remove('gold');
            btn.textContent = '📖 ぼうけんのしょ（記録なし）';
        }
    }

    function initTitle() {
        const faces = (window.DQ_SPRITE_DATA && window.DQ_SPRITE_DATA.faces) || {};
        const lineup = document.getElementById('title-hero-lineup');
        if (lineup) {
            lineup.innerHTML = ['braver', 'ceres', 'gald', 'pippin', 'mira', 'gorosuke'].map((id) => {
                const d = CORE.HERO_DEFS[id];
                return `<div class="hero-chip"><img src="${faces[id] || ''}" alt="${d.name}"><span>${d.name}</span></div>`;
            }).join('');
        }
        updateContinueButtonUI();
        if (!isBitBraverUnlocked()) showLock();
    }

    // ブラウザを閉じたり再読み込みしても直前の状態をオートセーブ！
    window.addEventListener('beforeunload', () => {
        if (state && mode !== 'title' && mode !== 'locked') saveGame('auto');
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && state && mode !== 'title' && mode !== 'locked') saveGame('auto');
    });

    window.DQ_ENGINE = { addMemo, giveItem, addPartyMember, syncMeta, saveGame };

    initTitle();
    function loop() {
        requestAnimationFrame(loop);
        stepExplore();
        if (mode === 'modal' && window.DQ_MAP_VIEWER && window.DQ_MAP_VIEWER.isActive()) {
            frameCount++;
            window.DQ_MAP_VIEWER.tick(keys, touchDirs, frameCount);
        } else if (mode === 'battle') {
            if (window.DQ_BATTLE_FX) window.DQ_BATTLE_FX.tick();
        } else {
            renderWorld();
        }
    }
    requestAnimationFrame(loop);
})();
