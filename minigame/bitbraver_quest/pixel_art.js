// ============================================================================
// ドットクエスト!! — 本格16x16 SFC風ピクセルアート・タイル＆キャラクター描画モジュール (pixel_art.js)
// 事前オフスクリーンCanvasキャッシュにより60fps超軽量＆くっきりドット絵を実現！
// ============================================================================
(function () {
    'use strict';

    const tileCache = Object.create(null);
    const charCache = Object.create(null);

    function makeGridCanvas(grid, palette) {
        const h = grid.length;
        const w = grid[0].length;
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const c = cv.getContext('2d');
        for (let y = 0; y < h; y++) {
            const row = grid[y];
            for (let x = 0; x < w; x++) {
                const ch = row[x];
                if (ch === ' ' || ch === '.') continue;
                const col = palette[ch];
                if (col) {
                    c.fillStyle = col;
                    c.fillRect(x, y, 1, 1);
                }
            }
        }
        return cv;
    }

    function makeCanvas16(drawFn) {
        const cv = document.createElement('canvas');
        cv.width = 16; cv.height = 16;
        const c = cv.getContext('2d');
        drawFn(c);
        return cv;
    }

    // =========================================================================
    // 1. 16x16 ドット絵タイルセット定義（草原・森・山・海・家・城・洞窟・家具・小物）
    // =========================================================================
    const BASE_TILES = {};

    // 草原（2バリエーション）
    BASE_TILES.grass0 = makeGridCanvas([
        'gggggggggggggggg',
        'gglggggggggggggg',
        'gldgggggggggglgg',
        'ggggggggggggldgg',
        'gggggggggggggggg',
        'gggggglggggggggg',
        'gggggldggggggggg',
        'gggggggggggggggg',
        'ggggggggggglgggg',
        'gglgggggggldgggg',
        'gldggggggggggggg',
        'gggggggggggggggg',
        'ggggggggggggglgg',
        'ggggglggggggldgg',
        'ggggldgggggggggg',
        'gggggggggggggggg'
    ], { g: '#4b9c43', l: '#6dc458', d: '#357832' });

    BASE_TILES.grass1 = makeGridCanvas([
        'gggggggggggggggg',
        'ggggggggglgggggg',
        'ggggggggldgggggg',
        'gglggggggggggggg',
        'gldggggggggggggg',
        'ggggggggggggglgg',
        'ggggggggggggldgg',
        'ggggglgggggggggg',
        'ggggldgggggggggg',
        'gggggggggggggggg',
        'ggggggggglgggggg',
        'glggggggldgggggg',
        'ldgggggggggggggg',
        'gggggggggggggggg',
        'ggggggglgggggggg',
        'ggggggldgggggggg'
    ], { g: '#479640', l: '#68be54', d: '#31702e' });

    // 町の石畳道（温かみのある中世レンガ舗装）
    BASE_TILES.road = makeGridCanvas([
        'mmmmmmmmmmmmmmmm',
        'mllsssmmlllsssmm',
        'mlssssmmlssssssm',
        'mssssdmmssssssdm',
        'mmmmmmmmmmmmmmmm',
        'sssmmlllsssmmlls',
        'sssmmlsssssmmlss',
        'ssdmmsdddddmmsdd',
        'mmmmmmmmmmmmmmmm',
        'mlllsssmmllsssmm',
        'mlsssssmmlsssssm',
        'msssssdmmsssssdm',
        'mmmmmmmmmmmmmmmm',
        'sssmmllsssmmllls',
        'ssdmmsdddddmmsdd',
        'mmmmmmmmmmmmmmmm'
    ], { m: '#8c7258', l: '#e2caa4', s: '#cca97e', d: '#b38e66' });

    // 草原の土道
    BASE_TILES.dirt = makeGridCanvas([
        'ssssssssssssssss',
        'ssllsssssssdssss',
        'sssssssdssssssss',
        'sssssssssssllsss',
        'ssdsssssssssssss',
        'ssssssllssssssss',
        'ssssssssssssdsss',
        'ssllssssssssssss',
        'ssssssssdsssssss',
        'ssssssssssssllss',
        'sssdssssssssssss',
        'ssssssssllssssss',
        'sssssssssssssdss',
        'sllsssssdsssssss',
        'ssssssssssssslls',
        'ssssssssssssssss'
    ], { s: '#c79e6b', l: '#dcba89', d: '#a77e4e' });

    // 花壇（草原に咲く赤・黄・白の花）
    BASE_TILES.flower = makeGridCanvas([
        'gggggggggggggggg',
        'gggrrgggggyygggg',
        'ggrYrgdggyWygdgg',
        'gggrrgdgggyygdgg',
        'ggggdggggggdgggg',
        'gggggggggggggggg',
        'ggggggwwwggggggg',
        'gggggwYwwgdggggg',
        'ggggggwwwgdggggg',
        'ggyyggggdgggrrgg',
        'gyWygdgggggrYrgd',
        'ggyygdggggggrrgd',
        'gggdggggggggdggg',
        'gggggglggggggggg',
        'gggggldggggggggg',
        'gggggggggggggggg'
    ], { g: '#4b9c43', l: '#6dc458', d: '#2c6629', r: '#ef4444', y: '#facc15', w: '#f8fafc', Y: '#fef08a', W: '#fb923c' });

    // 森の木（王道ドラクエ風の丸く立体的な巨木＋落ち影）
    BASE_TILES.tree = makeGridCanvas([
        'gggggkkkkkkggggg',
        'gggkkllllllkkggg',
        'ggkllLLLLllllkgg',
        'gkllLLllLLlllgkg',
        'gkllLllllllgggkg',
        'klllggggggggdddk',
        'kllgggggggdddddk',
        'kggggggddddddddk',
        'kggddddddddddddk',
        'gkddddddddddddkg',
        'ggkkddddddddkkgg',
        'ggggkkbbbbkkgggg',
        'gggggkBbbbkggggg',
        'gggsskbBbbkssggg',
        'ggsssskkkkssssgg',
        'ggggssssssssgggg'
    ], { g: '#4b9c43', k: '#14331b', L: '#8be063', l: '#5ec248', d: '#28662c', b: '#7a4924', B: '#a36838', s: '#255226' });

    // 山・岩山（立体的な山岳ドット）
    BASE_TILES.mountain = makeGridCanvas([
        'gggggggkkggggggg',
        'ggggggkWWkgggggg',
        'gggggkWWwwkggggg',
        'ggggkWWwwsskgggg',
        'gggkwwllssddkggg',
        'ggkwwllsssdddkgg',
        'gkwwllssssddddkg',
        'gkwllsssssddddkg',
        'kwlllssddssddddk',
        'klllssddddssdddk',
        'kllssddddddssddk',
        'klssddddddddssdk',
        'kssddddddddddddk',
        'kddddddddddddddk',
        'gkkkkkkkkkkkkkkg',
        'gggggggggggggggg'
    ], { g: '#4b9c43', k: '#29221d', W: '#f1f5f9', w: '#cbd5e1', l: '#a8927c', s: '#7f6956', d: '#574638' });

    // 水・池（2フレーム波アニメ）
    BASE_TILES.water0 = makeGridCanvas([
        'bbbbbbbbbbbbbbbb',
        'bbllbbbbbbbbbbbb',
        'bbbbbbbbbbllbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbwwllbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbbbbbbllbb',
        'bllbbbbbbbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbllbbbbbbbb',
        'bbbbbbbbbbbwwlbb',
        'bbbbbbbbbbbbbbbb',
        'bbbwwlbbbbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbbllbbbbbb',
        'bbbbbbbbbbbbbbbb'
    ], { b: '#1d75c2', l: '#49a6eb', w: '#bae6fd' });

    BASE_TILES.water1 = makeGridCanvas([
        'bbbbbbbbbbbbbbbb',
        'bbbbllbbbbbbbbbb',
        'bbbbbbbbbbbbllbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbwwllbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbllbbbbbbbbbbbb',
        'bbbbbbbbbbllbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbbllbbbbbb',
        'bwwlbbbbbbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbwwlbbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbbbbllbbbb',
        'bbbbbbbbbbbbbbbb'
    ], { b: '#1a6eb8', l: '#49a6eb', w: '#bae6fd' });

    // 瓦屋根（色バリエーション対応：赤・青・緑・白水色・茶）
    function makeRoofTile(pal) {
        return makeGridCanvas([
            'kkkkkkkkkkkkkkkk',
            'hhhhhhhhhhhhhhhh',
            'mmmdmmmdmmmdmmmd',
            'mmlmmmlmmmlmmmlm',
            'dddddddddddddddd',
            'dmmmdmmmdmmmdmmm',
            'lmmmlmmmlmmmlmmm',
            'dddddddddddddddd',
            'mmmdmmmdmmmdmmmd',
            'mmlmmmlmmmlmmmlm',
            'dddddddddddddddd',
            'dmmmdmmmdmmmdmmm',
            'lmmmlmmmlmmmlmmm',
            'ssssssssssssssss',
            'kkkkkkkkkkkkkkkk',
            'eeeeeeeeeeeeeeee'
        ], pal);
    }
    const ROOF_PALS = {
        red:    { k: '#3b0d0d', h: '#f87171', l: '#ef4444', m: '#b91c1c', d: '#7f1d1d', s: '#5c1414', e: '#2b0909' },
        blue:   { k: '#0c1f3d', h: '#60a5fa', l: '#3b82f6', m: '#1d4ed8', d: '#1e3a8a', s: '#172554', e: '#091529' },
        green:  { k: '#0c2918', h: '#4ade80', l: '#22c55e', m: '#15803d', d: '#14532d', s: '#0f3d21', e: '#071f11' },
        church: { k: '#1e293b', h: '#f0f9ff', l: '#bae6fd', m: '#38bdf8', d: '#0284c7', s: '#0369a1', e: '#0c4a6e' },
        brown:  { k: '#291507', h: '#d99b66', l: '#b4743f', m: '#8c5226', d: '#5e3415', s: '#42230c', e: '#261306' }
    };
    Object.keys(ROOF_PALS).forEach((rk) => { BASE_TILES['roof_' + rk] = makeRoofTile(ROOF_PALS[rk]); });

    // 中世ハーフティンバー外壁（漆喰＋木骨＋窓付きバリエーション！）
    BASE_TILES.wall_town = makeGridCanvas([
        'bbbbbbbbbbbbbbbb',
        'bwwwwwwbbwwwwwwb',
        'bwWwwwwbbwWwwwwb',
        'bwwwwwwbbwwwwwwb',
        'bwwwwwwbbwwwwwwb',
        'bdddddbbbddddddb',
        'bbbbbbbbbbbbbbbb',
        'bwwwwwwbbwwwwwwb',
        'bwwwwwwbbwwwwwwb',
        'bwwwwwwbbwwwwwwb',
        'bdddddbbbddddddb',
        'kkkkkkkkkkkkkkkk',
        'kssskssskssskssk',
        'ksSsksSsksSsksSk',
        'kdddkdddkdddkddk',
        'kkkkkkkkkkkkkkkk'
    ], { b: '#5c3a21', w: '#e8dec8', W: '#f7f2e7', d: '#cfc0a5', k: '#334155', s: '#788496', S: '#9aa6b8' });

    BASE_TILES.wall_town_win = makeGridCanvas([
        'bbbbbbbbbbbbbbbb',
        'bwwwwwwbbwwwwwwb',
        'bwwkkkkkkkkkkwwb',
        'bwwkLLkkllkLkwwb',
        'bwwkLkkkllkkkwwb',
        'bwwkkkkkkkkkkwwb',
        'bwwkllkkLLkLkwwb',
        'bwwkllkkllkkkwwb',
        'bwwkkkkkkkkkkwwb',
        'bwwbbbbbbbbbbwwb',
        'bddddddddddddddb',
        'kkkkkkkkkkkkkkkk',
        'kssskssskssskssk',
        'ksSsksSsksSsksSk',
        'kdddkdddkdddkddk',
        'kkkkkkkkkkkkkkkk'
    ], { b: '#5c3a21', w: '#e8dec8', d: '#cfc0a5', k: '#2b1b10', L: '#bae6fd', l: '#38bdf8', s: '#788496', S: '#9aa6b8' });

    // 王城の白亜石壁＆胸壁
    BASE_TILES.wall_castle = makeGridCanvas([
        'kkWWkkWWkkWWkkWW',
        'kkWWkkWWkkWWkkWW',
        'kkkkkkkkkkkkkkkk',
        'kWWWWWkkWWWWWkkW',
        'kWsssskkWsssskkW',
        'kssssdkkssssdkks',
        'kkkkkkkkkkkkkkkk',
        'sskkWWWWWkkWWWWW',
        'sskkWsssskkWssss',
        'ddkkssssdkkssssd',
        'kkkkkkkkkkkkkkkk',
        'kWWWWWkkWWWWWkkW',
        'kWsssskkWsssskkW',
        'kssssdkkssssdkks',
        'kdddddkkdddddkkd',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#334155', W: '#f1f5f9', s: '#cbd5e1', d: '#94a3b8' });

    // 屋内の木板壁
    BASE_TILES.wall_indoor = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'dddddddddddddddd',
        'bbbbbbbbbbbbbbbb',
        'blbbblbbblbbblbb',
        'blbbblbbblbbblbb',
        'bbbbbbbbbbbbbbbb',
        'kmmmmmmmmmmmmmmk',
        'kllmmllmmllmmllk',
        'kmmmmmmmmmmmmmmk',
        'kmmddmmddmmddmmk',
        'kmmmmmmmmmmmmmmk',
        'kllmmllmmllmmllk',
        'kmmmmmmmmmmmmmmk',
        'kddddddddddddddk',
        'kssssksssskssssk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#1f1208', d: '#3d2210', b: '#593318', l: '#8c5a32', m: '#6e4221', s: '#2b180b' });

    // 木製ドア（町）＆城門（城）＆洞窟入口
    BASE_TILES.door_town = makeGridCanvas([
        'bbbbbbbbbbbbbbbb',
        'bwwkkkkkkkkkkwwb',
        'bwkddbbbbbbddkwb',
        'bwkdbllbbllbdkuw',
        'bwkdbllbbllbdkwb',
        'bwkdbmmbbmmbdkwb',
        'bwkdbmmbbmmbdkwb',
        'bwkdkkkkkkkkdkwb',
        'bwkdbmmbbmmbdkwb',
        'bwkdbmmbbmGbdkwb',
        'bwkdbmmbbmmbdkwb',
        'bwkdbddbbddbdkwb',
        'bwkdbddbbddbdkwb',
        'bwkddddddddddkwb',
        'ksskkkkkkkkkkssk',
        'kkkkkkkkkkkkkkkk'
    ], { b: '#5c3a21', w: '#e8dec8', u: '#e8dec8', k: '#1f1209', d: '#45240e', m: '#7c4720', l: '#9e6234', G: '#fde047', s: '#788496' });

    BASE_TILES.door_castle = makeGridCanvas([
        'kkkkkkWWWWkkkkkk',
        'kkkWWkkkkkkWWkkk',
        'kkWkkbbbbbbkkWkk',
        'kWkkbllbbllbkkWk',
        'kWkbGllbbllGbkwk',
        'kWkbmmmbbmmmbkWk',
        'kWkbmmmbbmmmbkWk',
        'kWkbbbbkkbbbbkWk',
        'kWkbmmmbbmmmbkWk',
        'kWkbmmGbbGmmbkWk',
        'kWkbmmmbbmmmbkWk',
        'kWkbdddkkdddbkWk',
        'kWkbdddkkdddbkWk',
        'kWkbbbbkkbbbbkWk',
        'kWkkkkkkkkkkkkWk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#1e293b', W: '#e2e8f0', w: '#e2e8f0', b: '#451a03', m: '#78350f', l: '#92400e', d: '#3b1502', G: '#fde047' });

    BASE_TILES.door_cave = makeGridCanvas([
        'rrrrkkkkkkkkrrrr',
        'rrkkddddddddkkrr',
        'rkddkkkkkkkkddkr',
        'rkdkkkkkkkkkkdkr',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk',
        'kdkkkkkkkkkkkkdk'
    ], { r: '#57534e', d: '#292524', k: '#09090b' });

    // 屋内木床・城大理石・城カーペット・洞窟床・洞窟岩壁
    BASE_TILES.wood_floor = makeGridCanvas([
        'dddddddddddddddd',
        'llllllldllllllld',
        'mmmmmmmdmmmmmmmd',
        'mmmmmmmdmmmmmmmd',
        'dddddddddddddddd',
        'mmmdllllllldmmmm',
        'mmmdmmmmmmmdmmmm',
        'mmmdmmmmmmmdmmmm',
        'dddddddddddddddd',
        'llllllldllllllld',
        'mmmmmmmdmmmmmmmd',
        'mmmmmmmdmmmmmmmd',
        'dddddddddddddddd',
        'mmmdllllllldmmmm',
        'mmmdmmmmmmmdmmmm',
        'mmmdmmmmmmmdmmmm'
    ], { l: '#a87447', m: '#8f5e35', d: '#694121' });

    BASE_TILES.marble = makeGridCanvas([
        'llllllllmmmmmmmm',
        'lWWWWWWlmssssssm',
        'lWWWWWWlmssssssm',
        'lWWWWWWlmssssssm',
        'lWWWWWWlmssssssm',
        'lWWWWWWlmssssssm',
        'lWWWWWWlmssssssm',
        'dddddddddddddddd',
        'mmmmmmmmllllllll',
        'mssssssmlWWWWWWl',
        'mssssssmlWWWWWWl',
        'mssssssmlWWWWWWl',
        'mssssssmlWWWWWWl',
        'mssssssmlWWWWWWl',
        'mssssssmlWWWWWWl',
        'dddddddddddddddd'
    ], { l: '#f1f5f9', W: '#e2e8f0', m: '#cbd5e1', s: '#b6c3d4', d: '#94a3b8' });

    BASE_TILES.carpet = makeGridCanvas([
        'ggrrrrrrrrrrrrgg',
        'gYrrrrrrrrrrrrYg',
        'ggrrRRRRRRRRrrgg',
        'gYrrRRRRRRRRrrYg',
        'ggrrrrrrrrrrrrgg',
        'gYrrrrrrrrrrrrYg',
        'ggrrRRRRRRRRrrgg',
        'gYrrRRRRRRRRrrYg',
        'ggrrrrrrrrrrrrgg',
        'gYrrrrrrrrrrrrYg',
        'ggrrRRRRRRRRrrgg',
        'gYrrRRRRRRRRrrYg',
        'ggrrrrrrrrrrrrgg',
        'gYrrrrrrrrrrrrYg',
        'ggrrRRRRRRRRrrgg',
        'gYrrRRRRRRRRrrYg'
    ], { r: '#b91c1c', R: '#dc2626', g: '#b45309', Y: '#fde047' });

    BASE_TILES.cave_floor = makeGridCanvas([
        'mmmmmmmmmmmmmmmm',
        'mmlmmmmmmmdmmmmm',
        'mmmmmmmmmmmmmmmm',
        'mmmmmmmdmmmmmlmm',
        'mmdmmmmmmmmmmmmm',
        'mmmmmmmmlmmmmmmm',
        'mmmmmmmmmmmmmdmm',
        'mmmmmmmmmmmmmmmm',
        'mmlmmmmmmmdmmmmm',
        'mmmmmmmmmmmmmmmm',
        'mmmmmdmmmmmmlmmm',
        'mmmmmmmmmmmmmmmm',
        'mmmmlmmmmmmmmmmm',
        'mmmmmmmmmdmmmmmm',
        'mmdmmmmmmmmmlmmm',
        'mmmmmmmmmmmmmmmm'
    ], { m: '#574e47', l: '#6e645b', d: '#403832' });

    BASE_TILES.cave_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kllllllkkllllllk',
        'klmmmmkklmmmmmkk',
        'kmmmmmkkmmmmmmmk',
        'kmmdddkkmmmddddk',
        'kkddddkkkdddddkk',
        'kllmmmmkkllmmmmk',
        'klmmmmmkklmmmmmk',
        'kmmmmddkkmmmdddk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk',
        'kdddddskkdddddsk',
        'ksssssskkssssssk',
        'ksssssskkssssssk',
        'ksssssskkssssssk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#171311', l: '#73655a', m: '#52473f', d: '#38302b', s: '#241e1b' });

    // 出口マット・階段（下り／上り）
    BASE_TILES.exit_mat = makeGridCanvas([
        'mmmmmmmmmmmmmmmm',
        'mmkkkkkkkkkkkkmm',
        'mmkYYYYYYYYYYkmm',
        'mmkYrrrrrrrrYkmm',
        'mmkYrRRRRRRrYkmm',
        'mmkYrRRRRRRrYkmm',
        'mmkYrRRYYRRrYkmm',
        'mmkYrRRYYRRrYkmm',
        'mmkYrRRRRRRrYkmm',
        'mmkYrRRRRRRrYkmm',
        'mmkYrrrrrrrrYkmm',
        'mmkYYYYYYYYYYkmm',
        'mmkkkkkkkkkkkkmm',
        'mmmmmmmmmmmmmmmm',
        'mmmmmmmmmmmmmmmm',
        'mmmmmmmmmmmmmmmm'
    ], { m: '#8f5e35', k: '#450a0a', Y: '#fde047', r: '#b91c1c', R: '#ef4444' });

    BASE_TILES.stairs_down = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kllllllllllllllk',
        'kmmmmmmmmmmmmmmk',
        'kdkkkkkkkkkkkkkk',
        'kdkllllllllllllk',
        'kdkmmmmmmmmmmmmk',
        'kdkdkkkkkkkkkkkk',
        'kdkdkllllllllllk',
        'kdkdkmmmmmmmmmmk',
        'kdkdkdkkkkkkkkkk',
        'kdkdkdkllllllllk',
        'kdkdkdkddddddddk',
        'kdkdkdkkkkkkkkkk',
        'kdkdkdkkkkkkkkkk',
        'kdkdkdkkkkkkkkkk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#09090b', l: '#cbd5e1', m: '#64748b', d: '#334155' });

    BASE_TILES.stairs_up = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kWWWWWWWWWWWWWWk',
        'kllllllllllllllk',
        'kkkkkkkkkkkkkkkk',
        'kWWWWWWWWWWWWWWk',
        'kllllllllllllllk',
        'kmmmmmmmmmmmmmmk',
        'kkkkkkkkkkkkkkkk',
        'kllllllllllllllk',
        'kmmmmmmmmmmmmmmk',
        'kkkkkkkkkkkkkkkk',
        'kmmmmmmmmmmmmmmk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#1e293b', W: '#f8fafc', l: '#cbd5e1', m: '#94a3b8', d: '#64748b' });

    // =========================================================================
    // 2. リアルな16x16 ドット絵家具＆小物（本棚・タンス・ベッド・暖炉・カウンター・テーブル・井戸・ツボ・タル・宝箱）
    // =========================================================================
    BASE_TILES.bed = makeGridCanvas([
        '..kkkkkkkkkkkk..',
        '..kbbbbbbbbbbk..',
        '..kbllllllllbk..',
        '..kbbbbbbbbbbk..',
        '..kWwwwwwwwwWk..',
        '..kWwwWWWWwwWk..',
        '..kWwwwwwwwwWk..',
        '..krrrrrrrrrrk..',
        '..krRRRRRRRRrk..',
        '..krRRRRRRRRrk..',
        '..krrrrrrrrrrk..',
        '..krrrrrrrrrrk..',
        '..kddddddddddk..',
        '..kbbbbbbbbbbk..',
        '..kbbk....kbbk..',
        '..kkkk....kkkk..'
    ], { k: '#291507', b: '#78421b', l: '#b06d38', W: '#e2e8f0', w: '#f8fafc', r: '#b91c1c', R: '#ef4444', d: '#7f1d1d' });

    BASE_TILES.bookshelf = makeGridCanvas([
        '.kkkkkkkkkkkkkk.',
        '.kbbbbbbbbbbbbk.',
        '.kbRRbBBbYYbGGk.',
        '.kbRRbBBbYYbGGk.',
        '.kbRRbBBbYYbGGk.',
        '.kddddddddddddk.',
        '.kbbbbbbbbbbbbk.',
        '.kbWWbPPbRRbBBk.',
        '.kbWWbPPbRRbBBk.',
        '.kbWWbPPbRRbBBk.',
        '.kddddddddddddk.',
        '.kbbbbbbbbbbbbk.',
        '.kbGGbYYbBBbWWk.',
        '.kbGGbYYbBBbWWk.',
        '.kbbbbbbbbbbbbk.',
        '.kkkkkkkkkkkkkk.'
    ], { k: '#241206', b: '#6e3d19', d: '#3d1f0a', R: '#ef4444', B: '#3b82f6', Y: '#eab308', G: '#22c55e', W: '#f8fafc', P: '#a855f7' });

    BASE_TILES.dresser = makeGridCanvas([
        '..kkkkkkkkkkkk..',
        '.kllllllllllllk.',
        '.klmmmmmmmmmmlk.',
        '.kkkkkkkkkkkkkk.',
        '..kmmmmmmmmmmk..',
        '..kmddmYYmddmk..',
        '..kmmmmmmmmmmk..',
        '..kddddddddddk..',
        '..kmmmmmmmmmmk..',
        '..kmddmYYmddmk..',
        '..kmmmmmmmmmmk..',
        '..kddddddddddk..',
        '..kmmmmmmmmmmk..',
        '..kddddddddddk..',
        '..kddk....kddk..',
        '..kkkk....kkkk..'
    ], { k: '#261306', l: '#ba7d48', m: '#8c5528', d: '#5c3415', Y: '#fde047' });

    BASE_TILES.fireplace0 = makeGridCanvas([
        '.kkkkkkkkkkkkkk.',
        '.krrrkrrrrkrrrk.',
        '.kdddkddddkdddk.',
        '.kkkkkkkkkkkkkk.',
        '.krrkkkkkkkkrrk.',
        '.kdkkkkkkkkkkdk.',
        '.kdkkkkffkkkkdk.',
        '.kdkkkfYYfkkkdk.',
        '.kdkkffYYffkkdk.',
        '.kdkkfYYYYfkkdk.',
        '.kdkkfYWWYfkkdk.',
        '.kdkkffffffkkdk.',
        '.kdkbbkbbkbbkdk.',
        '.kkkkkkkkkkkkkk.',
        '.kssssssssssssk.',
        '.kkkkkkkkkkkkkk.'
    ], { k: '#1c1917', r: '#9a3412', d: '#7c2d12', f: '#f97316', Y: '#fde047', W: '#ffffff', b: '#451a03', s: '#78716c' });

    BASE_TILES.fireplace1 = makeGridCanvas([
        '.kkkkkkkkkkkkkk.',
        '.krrrkrrrrkrrrk.',
        '.kdddkddddkdddk.',
        '.kkkkkkkkkkkkkk.',
        '.krrkkkkkkkkrrk.',
        '.kdkkkkkkkkkkdk.',
        '.kdkkkffkkkkkdk.',
        '.kdkkkffYfkkkdk.',
        '.kdkkfYYYYfkkdk.',
        '.kdkffYWWYffkdk.',
        '.kdkkfYYYYfkkdk.',
        '.kdkkffffffkkdk.',
        '.kdkbbkbbkbbkdk.',
        '.kkkkkkkkkkkkkk.',
        '.kssssssssssssk.',
        '.kkkkkkkkkkkkkk.'
    ], { k: '#1c1917', r: '#9a3412', d: '#7c2d12', f: '#ea580c', Y: '#facc15', W: '#fef9c3', b: '#451a03', s: '#78716c' });

    BASE_TILES.counter = makeGridCanvas([
        '................',
        '................',
        'kkkkkkkkkkkkkkkk',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'kkkkkkkkkkkkkkkk',
        'dmmmdmmmmmmmdmmd',
        'dmmmdmmmmmmmdmmd',
        'dmmmdmmmmmmmdmmd',
        'dmmmdmmmmmmmdmmd',
        'dmmmdmmmmmmmdmmd',
        'dmmmdmmmmmmmdmmd',
        'dddddddddddddddd',
        'kkkkkkkkkkkkkkkk',
        'ssssssssssssssss',
        '................'
    ], { k: '#291507', l: '#d49a62', m: '#9e6231', d: '#693d1a', s: 'rgba(0,0,0,0.3)' });

    BASE_TILES.table = makeGridCanvas([
        '................',
        '..kkkkkkkkkkkk..',
        '.kllllllllllllk.',
        '.klmmWWmmYYmmlk.',
        '.klmWWWWmYmmmlk.',
        '.klmmWWmmYYmmlk.',
        '.klmmmmmmmmmmlk.',
        '.kddddddddddddk.',
        '.kkkkkkkkkkkkkk.',
        '..kddk....kddk..',
        '..kddk....kddk..',
        '..kddk....kddk..',
        '..kddk....kddk..',
        '..kkkk....kkkk..',
        '................',
        '................'
    ], { k: '#291507', l: '#c98d55', m: '#9c602e', d: '#633817', W: '#f8fafc', Y: '#facc15' });

    BASE_TILES.well = makeGridCanvas([
        '..kkkkkkkkkkkk..',
        '.krrrrrrrrrrrrk.',
        '.kddddddddddddk.',
        '..kbbk....kbbk..',
        '..kbkkYYYYkkbk..',
        '..kbbk.kk.kbbk..',
        '..kbbk.kk.kbbk..',
        '.kssskkkkkksssk.',
        'kssSskkkkkksSssk',
        'ksssskkkkkkssssk',
        'ksSssddddddsSssk',
        'kssSssssssssSssk',
        'kdddddddddddddsk',
        '.kddddddddddddk.',
        '..kkkkkkkkkkkk..',
        '................'
    ], { k: '#1e293b', r: '#b91c1c', d: '#475569', b: '#78350f', Y: '#fde047', s: '#94a3b8', S: '#cbd5e1' });

    BASE_TILES.sign = makeGridCanvas([
        '................',
        '..kkkkkkkkkkkk..',
        '.kllllllllllllk.',
        '.klmmddddddmmlk.',
        '.klmmmmmmmmmmlk.',
        '.klmmddddmmmmlk.',
        '.klmmmmmmmmmmlk.',
        '.kddddddddddddk.',
        '..kkkkkddkkkkk..',
        '......kddk......',
        '......kddk......',
        '......kddk......',
        '......kddk......',
        '.....skddks.....',
        '.....skkkks.....',
        '................'
    ], { k: '#291507', l: '#d6a16b', m: '#a8703b', d: '#69401c', s: 'rgba(0,0,0,0.28)' });

    BASE_TILES.throne = makeGridCanvas([
        '...kkYYYYYYkk...',
        '..kYYrrrrrrYYk..',
        '..kYrRRRRRRrYk..',
        '..kYrRRYYRRrYk..',
        '..kYrRRRRRRrYk..',
        '..kYrrrrrrrrYk..',
        '.kYYkkkkkkkkYYk.',
        '.kYrrrrrrrrrrYk.',
        '.kYrRRRRRRRRrYk.',
        '.kYrRRRRRRRRrYk.',
        '.kYrrrrrrrrrrYk.',
        '.kYYYYYYYYYYYYk.',
        '.kddk......kddk.',
        '.kddk......kddk.',
        '.kkkk......kkkk.',
        '................'
    ], { k: '#291507', Y: '#fde047', d: '#a16207', r: '#991b1b', R: '#dc2626' });

    BASE_TILES.altar = makeGridCanvas([
        '......kYYk......',
        '......kYYk......',
        '....kkYYYYkk....',
        '....kkYYYYkk....',
        '......kYYk......',
        '..kWWkkYYkkWWk..',
        '.kWWWWWWWWWWWWk.',
        '.kWbbbbbbbbbbWk.',
        '.kWbbYYYYYYbbWk.',
        '.kWbbYWWWWYbbWk.',
        '.kWbbYYYYYYbbWk.',
        '.kWbbbbbbbbbbWk.',
        '.kddddddddddddk.',
        '.kkkkkkkkkkkkkk.',
        '................',
        '................'
    ], { k: '#1e293b', Y: '#fde047', W: '#f8fafc', b: '#2563eb', d: '#94a3b8' });

    BASE_TILES.sealed_door = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kssssssssssssssk',
        'ksddddddddddddsk',
        'ksdddkCCCCkdddsk',
        'ksddkCWWWWCkddsk',
        'ksddkCWCCWCkddsk',
        'ksddkCWWWWCkddsk',
        'ksdddkCCCCkdddsk',
        'ksddddkCCkddddsk',
        'ksddddkCCkddddsk',
        'ksdddkCCCCkdddsk',
        'ksddddddddddddsk',
        'ksddddddddddddsk',
        'kssssssssssssssk',
        'kkkkkkkkkkkkkkkk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#0f172a', s: '#64748b', d: '#334155', C: '#38bdf8', W: '#e0f2fe' });

    // ツボ（通常・押しツボ）・木タル・宝箱（閉・開）
    BASE_TILES.pot = makeGridCanvas([
        '................',
        '.....kkkkkk.....',
        '....kllllllk....',
        '....kddddddk....',
        '.....kmmmmk.....',
        '...kkllmmmmkk...',
        '..kllmmmmmmmkk..',
        '..klmmWWWWmmmk..',
        '..klmmWmmmmmkk..',
        '..kmmmmmmmmmkk..',
        '..kmmmmmmmddkk..',
        '...kmmmmmdddk...',
        '....kddddddk....',
        '....skkkkkks....',
        '.....ssssss.....',
        '................'
    ], { k: '#2b1307', l: '#e08e51', m: '#b8612c', d: '#7a3a14', W: '#fde6c4', s: 'rgba(0,0,0,0.3)' });

    BASE_TILES.push_pot = makeGridCanvas([
        '................',
        '.....kkkkkk.....',
        '....kYYYYYYk....',
        '....kddddddk....',
        '.....krrrrk.....',
        '...kkllrrrrkk...',
        '..kllrrrrrrrkk..',
        '..klrYWWWWYrrk..',
        '..klrrYYYYrrkk..',
        '..krrrrrrrrrkk..',
        '..krrrrrrrddkk..',
        '...krrrrrdddk...',
        '....kddddddk....',
        '....skkkkkks....',
        '.....ssssss.....',
        '................'
    ], { k: '#360909', l: '#f87171', r: '#dc2626', d: '#7f1d1d', Y: '#fde047', W: '#fef9c3', s: 'rgba(0,0,0,0.3)' });

    BASE_TILES.barrel = makeGridCanvas([
        '................',
        '...kkkkkkkkkk...',
        '..kllllllllllk..',
        '..kmmmmmmmmmmk..',
        '..kssssssssssk..',
        '..kmmkmmmmkmmk..',
        '..kmmkmmmmkmmk..',
        '..kmmkmmmmkmmk..',
        '..kmmkmmmmkmmk..',
        '..kssssssssssk..',
        '..kddkddddkddk..',
        '..kddkddddkddk..',
        '..kddddddddddk..',
        '..skkkkkkkkkks..',
        '...ssssssssss...',
        '................'
    ], { k: '#291507', l: '#c78a4e', m: '#945b2b', d: '#633917', s: '#64748b' });

    BASE_TILES.chest_closed = makeGridCanvas([
        '................',
        '................',
        '..kkkkkkkkkkkk..',
        '.kYYYYYYYYYYYYk.',
        '.kYlllYllYlllYk.',
        '.kYmmmYmmYmmmYk.',
        '.kYYYYYYYYYYYYk.',
        '.kYmmmYkkYmmmYk.',
        '.kYmmmYkkYmmmYk.',
        '.kYdddYkkYdddYk.',
        '.kYdddYddYdddYk.',
        '.kYYYYYYYYYYYYk.',
        '.skkkkkkkkkkkks.',
        '..ssssssssssss..',
        '................',
        '................'
    ], { k: '#291507', Y: '#facc15', l: '#b45309', m: '#92400e', d: '#5c2808', s: 'rgba(0,0,0,0.3)' });

    BASE_TILES.chest_open = makeGridCanvas([
        '..kkkkkkkkkkkk..',
        '.kYYYYYYYYYYYYk.',
        '.kYddddddddddYk.',
        '.kYddddddddddYk.',
        '.kYYYYYYYYYYYYk.',
        '.kYkkYWWWWYkkYk.',
        '.kYkkYYYYYYkkYk.',
        '.kYYYYYYYYYYYYk.',
        '.kYmmmYkkYmmmYk.',
        '.kYdddYkkYdddYk.',
        '.kYdddYddYdddYk.',
        '.kYYYYYYYYYYYYk.',
        '.skkkkkkkkkkkks.',
        '..ssssssssssss..',
        '................',
        '................'
    ], { k: '#291507', Y: '#facc15', W: '#fef9c3', m: '#92400e', d: '#451a03', s: 'rgba(0,0,0,0.3)' });


    // 噴水（町の広場シンボル・2コマ水しぶきアニメ！）
    BASE_TILES.fountain0 = makeGridCanvas([
        '......wWWw......',
        '.....wbWWbw.....',
        '....wbbWWbbw....',
        '.....wbssbw.....',
        '...kksssssskk...',
        '..kssbbbbbbssk..',
        '.ksbbwWWWWwbbks.',
        '.ksbbbssssbbbks.',
        '.ksbbbbssbbbbks.',
        '.kssbbbbbbbbssk.',
        '..kssssssssssk..',
        '..ksSSssssSSsk..',
        '..kddddddddddk..',
        '...kkkkkkkkkk...',
        '....ssssssss....',
        '................'
    ], { k: '#1e293b', s: '#94a3b8', S: '#cbd5e1', d: '#64748b', b: '#0284c7', w: '#38bdf8', W: '#e0f2fe' });

    BASE_TILES.fountain1 = makeGridCanvas([
        '.....wWWWWw.....',
        '....wbbWWbbw....',
        '...wbbbWWbbbw...',
        '.....wbssbw.....',
        '...kksssssskk...',
        '..kssbbbbbbssk..',
        '.ksbwwWWWWwwbks.',
        '.ksbbbssssbbbks.',
        '.ksbbwbssbwbbks.',
        '.kssbbbbbbbbssk.',
        '..kssssssssssk..',
        '..ksSSssssSSsk..',
        '..kddddddddddk..',
        '...kkkkkkkkkk...',
        '....ssssssss....',
        '................'
    ], { k: '#1e293b', s: '#94a3b8', S: '#cbd5e1', d: '#64748b', b: '#0284c7', w: '#7dd3fc', W: '#ffffff' });

    // 武器ラック（お城・武器庫用）
    BASE_TILES.weapon_rack = makeGridCanvas([
        '.kW..kW..kW..kW.',
        '.kW..kW..kW..kW.',
        '.kW..kW..kW..kW.',
        'kkkkkkkkkkkkkkkk',
        'kllllWlllWlllWlk',
        'kmmmmWmmmWmmmWmk',
        'kkkkkkkkkkkkkkkk',
        '.kmm.kW..kW..km.',
        '.kmm.kW..kW..km.',
        '.kmm.kY..kY..km.',
        '.kmm.kdk.kdk.km.',
        'kkkkkkkkkkkkkkkk',
        'kddddddddddddddk',
        '.kddk......kddk.',
        '.kkkk......kkkk.',
        '................'
    ], { k: '#1e130b', l: '#ba7d48', m: '#8c5528', d: '#5c3415', W: '#e2e8f0', Y: '#fde047' });

    // 甲冑像（お城・大広間＆宝物殿の象徴！）
    BASE_TILES.armor_statue = makeGridCanvas([
        '.....krrrrk.....',
        '....kssssssk....',
        '....ksWkkWsk....',
        '....ksskkssk....',
        '...kksssssskk...',
        '..ksSSsYYsSSsk..',
        '..kssSsYYsSssk..',
        '..kssskkkksssk..',
        '..kddksssskddk..',
        '...kkssddsskk...',
        '....ksskkssk....',
        '....kddkkddk....',
        '...kkkkkkkkkk...',
        '..kddddddddddk..',
        '..kkkkkkkkkkkk..',
        '................'
    ], { k: '#1e293b', r: '#dc2626', s: '#94a3b8', S: '#cbd5e1', W: '#f8fafc', d: '#475569', Y: '#facc15' });

    // 城の石橋（お堀を渡る橋・通行可能！）
    BASE_TILES.bridge = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'kddddddddddddddk',
        'kssskssskssskssk',
        'ksSsksSsksSsksSk',
        'kssskssskssskssk',
        'kddddddddddddddk',
        'kssskssskssskssk',
        'ksSsksSsksSsksSk',
        'kssskssskssskssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#1e293b', l: '#e2e8f0', m: '#94a3b8', d: '#64748b', s: '#cbd5e1', S: '#f1f5f9' });

    // バルコニー石柵（屋上バルコニー用）
    BASE_TILES.balcony_rail = makeGridCanvas([
        '................',
        '................',
        'kkkkkkkkkkkkkkkk',
        'WWWWWWWWWWWWWWWW',
        'ssssssssssssssss',
        'kkkkkkkkkkkkkkkk',
        'ksskksskksskkssk',
        'ksSkksSkksSkksSk',
        'ksskksskksskkssk',
        'kddkkddkkddkkddk',
        'ksskksskksskkssk',
        'kddkkddkkddkkddk',
        'kkkkkkkkkkkkkkkk',
        'ssssssssssssssss',
        'dddddddddddddddd',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#1e293b', W: '#f8fafc', s: '#cbd5e1', S: '#e2e8f0', d: '#94a3b8' });

    // バルコニーの空タイル（城の上から見下ろす青空＆雲）
    BASE_TILES.sky = makeGridCanvas([
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbwwwwwbbbbbbbb',
        'bbwWWWWWwbbbbbbb',
        'bbwwwwwwwbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbbbbbbbbbb',
        'bbbbbbbbbbwwwwbb',
        'bbbbbbbbbwwWWwwb',
        'bbbbbbbbbbwwwwbb',
        'bbbbbbbbbbbbbbbb',
        'llllllllllllllll',
        'llllllllllllllll',
        'cccccccccccccccc',
        'cccccccccccccccc',
        'cccccccccccccccc'
    ], { b: '#2563eb', l: '#3b82f6', c: '#60a5fa', w: '#e0f2fe', W: '#ffffff' });


    // === 第2章・第3章 拡張16x16ピクセルタイル ===
    // 港の木の桟橋（通行可能）
    BASE_TILES.wood_pier = makeGridCanvas([
        'bbbbbbbbbbbbbbbb',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'dddddddddddddddd',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'dddddddddddddddd',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'dddddddddddddddd',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'dddddddddddddddd',
        'kkmmkkkkkkkkmmkk',
        'kkddkkkkkkkkddkk',
        'bbbbbbbbbbbbbbbb'
    ], { b: '#1d75c2', l: '#c48d56', m: '#9c6634', d: '#693f1a', k: '#3d220c' });

    // 帆船（港に停泊中の大帆船！）
    BASE_TILES.sail_ship = makeGridCanvas([
        'bbbbbbbkkbbbbbbb',
        'bbbbbbkWWkbbbbbb',
        'bbbbbkkWWWkbbbbb',
        'bbbbkWWWWWWkbbbb',
        'bbbkWWWWWwwWkbbb',
        'bbkWWWWWWwwwkbbb',
        'bbkWWWWWWwwwkbbb',
        'bbkkkkkkkkkkkbbb',
        'bbbbbbbkkbbbbbbb',
        'bkkkkkkkkkkkkkkb',
        'kllllllllllllllk',
        'kmmmmYmmmmYmmmmk',
        'kkddddddddddddkk',
        'bbkkkkkkkkkkkkbb',
        'bwwbbbbbbbbbbwwb',
        'bbbbbbbbbbbbbbbb'
    ], { b: '#1d75c2', w: '#bae6fd', k: '#1e1b18', W: '#f8fafc', l: '#b4743f', m: '#854d21', d: '#522c0e', Y: '#fde047' });

    // 水没の古神殿の蒼い石床＆珊瑚石壁＆共鳴の鐘
    BASE_TILES.temple_floor = makeGridCanvas([
        'dddddddddddddddd',
        'dllllllmdllllllm',
        'dlmmmmmdlmsssssm',
        'dlmmmmmdlmsssssm',
        'dlmmmmmdlmsssssm',
        'dmmmmmmddssssssd',
        'dddddddddddddddd',
        'dmsssssddllllllm',
        'dmsssssdmlmmmmmm',
        'dmsssssdmlmmmmmm',
        'dmsssssdmlmmmmmm',
        'dssssssddmmmmmmm',
        'dddddddddddddddd',
        'dllllllmdllllllm',
        'dlmmmmmdlmsssssm',
        'dddddddddddddddd'
    ], { d: '#1e3a5f', l: '#4786b8', m: '#316a99', s: '#285a85' });

    BASE_TILES.temple_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kllllllkkllggllk',
        'klmmmmkklmggggmk',
        'kmmmmmkkmmmmmmmk',
        'kmmdddkkmmmddddk',
        'kkddddkkkdddddkk',
        'kllmmmmkkllmmmmk',
        'klmmmmmkklmrrrmk',
        'kmmmmddkkmmrrmdk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk',
        'ksssssskkssssssk',
        'ksssssskkssssssk',
        'kddddddkkddddddk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#0c1b2e', l: '#3c7da8', m: '#26587d', d: '#183b57', s: '#11293d', g: '#22c55e', r: '#f43f5e' });

    BASE_TILES.bell_pillar = makeGridCanvas([
        '....kkkkkkkk....',
        '...kYYYYYYYYk...',
        '..kYYWWWWWWYYk..',
        '..kYWWWWWWWWYk..',
        '..kYYYYYYYYYYk..',
        '.kYYYYYYYYYYYYk.',
        '.kYYddYYYYddYYk.',
        '.kYYYYYYYYYYYYk.',
        'kYYYYYYYYYYYYYYk',
        'kdddddddddddddYk',
        'kkkkkkYYYYkkkkkk',
        '.....kYYYYk.....',
        '...kksssssskk...',
        '..kssssssssssk..',
        '..kddddddddddk..',
        '..kkkkkkkkkkkk..'
    ], { k: '#1e293b', Y: '#facc15', W: '#fef9c3', d: '#a16207', s: '#94a3b8' });

    // 砂漠の砂地（2種）・砂漠の道・ヤシの木・サボテン
    BASE_TILES.sand0 = makeGridCanvas([
        'ssssssssssssssss',
        'ssllllssssssssss',
        'ssssssddssssssss',
        'ssssssssssssssss',
        'ssssssssssllllss',
        'ssssssssssssssdd',
        'ssssssssssssssss',
        'ssssllllssssssss',
        'ssssssssddssssss',
        'ssssssssssssssss',
        'sllllsssssssssss',
        'sssssddsssssssss',
        'ssssssssssssssss',
        'sssssssssllllsss',
        'sssssssssssssdds',
        'ssssssssssssssss'
    ], { s: '#e0b36c', l: '#f0cb8b', d: '#c2924c' });

    BASE_TILES.sand1 = makeGridCanvas([
        'ssssssssssssssss',
        'sssssssssllllsss',
        'sssssssssssssdds',
        'ssssssssssssssss',
        'ssllllssssssssss',
        'ssssssddssssssss',
        'ssssssssssssssss',
        'ssssssssssllllss',
        'ssssssssssssssdd',
        'ssssssssssssssss',
        'sssssllllsssssss',
        'sssssssssddsssss',
        'ssssssssssssssss',
        'sllllsssssssssss',
        'sssssddsssssssss',
        'ssssssssssssssss'
    ], { s: '#dcae66', l: '#edc787', d: '#bd8d48' });

    BASE_TILES.palm_tree = makeGridCanvas([
        '..kkkk....kkkk..',
        '.kllllkkkkllllk.',
        'klLLllllllLLlllk',
        'kllgggkkkkgggllk',
        '.kgggkkbbkkgggk.',
        '..kkk.kBbk.kkk..',
        '.....kkbbkk.....',
        '......kBbk......',
        '......kbbk......',
        '......kBbk......',
        '......kbbk......',
        '......kBbk......',
        '.....kkbbkk.....',
        '....sskkkkss....',
        '...ssssssssss...',
        '................'
    ], { k: '#14331b', L: '#86efac', l: '#4ade80', g: '#16a34a', b: '#854d21', B: '#b4743f', s: 'rgba(0,0,0,0.28)' });

    BASE_TILES.cactus_tile = makeGridCanvas([
        '......kkkk......',
        '.....kllllk.....',
        '.....klGGgk.....',
        '.kkk.klGGgk.kkk.',
        'klllkklGGgkklllk',
        'klGgkklGGgkklGgk',
        'klGgkklGGgkklGgk',
        'klGgkkkGGgkkGGgk',
        '.kGGGGGggGGGGgk.',
        '..kkkkkGGgkkkk..',
        '.....klGGgk.....',
        '.....klGGgk.....',
        '.....kGGGGk.....',
        '....skkkkkks....',
        '.....ssssss.....',
        '................'
    ], { k: '#14331b', l: '#4ade80', G: '#16a34a', g: '#15803d', s: 'rgba(0,0,0,0.28)' });

    // 砂漠のバザール天幕屋根＆日干しレンガ壁＆ピラミッド黄金砂岩
    BASE_TILES.roof_desert = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'rrWWrrWWrrWWrrWW',
        'rrWWrrWWrrWWrrWW',
        'RRwwRRwwRRwwRRww',
        'RRwwRRwwRRwwRRww',
        'rrWWrrWWrrWWrrWW',
        'rrWWrrWWrrWWrrWW',
        'RRwwRRwwRRwwRRww',
        'RRwwRRwwRRwwRRww',
        'rrWWrrWWrrWWrrWW',
        'rrWWrrWWrrWWrrWW',
        'ddggddggddggddgg',
        'YYYYYYYYYYYYYYYY',
        'ddggddggddggddgg',
        'kkkkkkkkkkkkkkkk',
        'eeeeeeeeeeeeeeee'
    ], { k: '#451a03', r: '#dc2626', R: '#b91c1c', W: '#fef3c7', w: '#fde68a', d: '#7f1d1d', g: '#d97706', Y: '#facc15', e: '#290f02' });

    BASE_TILES.wall_desert = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'llllllllllllllll',
        'mmmmmmmmmmmmmmmm',
        'mmmdmmmmmmmmdmmm',
        'mmmmmmmmmmmmmmmm',
        'dddddddddddddddd',
        'mmmmmmmmdmmmmmmm',
        'mmmmmmmmmmmmmmmm',
        'mmmdmmmmmmmmmmmm',
        'dddddddddddddddd',
        'mmmmmmmmmmmdmmmm',
        'mmmmmmmmmmmmmmmm',
        'dddddddddddddddd',
        'ssssssssssssssss',
        'ssssssssssssssss',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#57361a', l: '#f0d3a1', m: '#d9b173', d: '#b88d51', s: '#99703c' });

    BASE_TILES.wall_desert_win = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'llllllllllllllll',
        'mmmmkkkkkkkkmmmm',
        'mmmkBBBBBBBBkmmm',
        'mmkBBbBBBBbBBkmm',
        'mmkBBBBBBBBBBkmm',
        'mmkBBbBBBBbBBkmm',
        'mmkBBBBBBBBBBkmm',
        'mmkkkkkkkkkkkkmm',
        'mmYYYYYYYYYYYYmm',
        'dddddddddddddddd',
        'mmmmmmmmmmmmmmmm',
        'dddddddddddddddd',
        'ssssssssssssssss',
        'ssssssssssssssss',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#452811', l: '#f0d3a1', m: '#d9b173', d: '#b88d51', s: '#99703c', B: '#1e3a8a', b: '#38bdf8', Y: '#f59e0b' });

    BASE_TILES.pyramid_floor = makeGridCanvas([
        'dddddddddddddddd',
        'dllllllmdllllllm',
        'dlmmmmmdlmsssssm',
        'dlmmmmmdlmsssssm',
        'dlmmmmmdlmsssssm',
        'dmmmmmmddssssssd',
        'dddddddddddddddd',
        'dmsssssddllllllm',
        'dmsssssdmlmmmmmm',
        'dmsssssdmlmmmmmm',
        'dmsssssdmlmmmmmm',
        'dssssssddmmmmmmm',
        'dddddddddddddddd',
        'dllllllmdllllllm',
        'dlmmmmmdlmsssssm',
        'dddddddddddddddd'
    ], { d: '#6e4d23', l: '#d4ab6a', m: '#b88d4d', s: '#a37b3f' });

    BASE_TILES.pyramid_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kllllllkkllllllk',
        'klmYYmkklmYYmmkk',
        'kmmYYmkkmmYYmmmk',
        'kmmdddkkmmmddddk',
        'kkddddkkkdddddkk',
        'kllmmmmkkllmmmmk',
        'klmmmmmkklmmmmmk',
        'kmmmmddkkmmmdddk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk',
        'ksssssskkssssssk',
        'ksssssskkssssssk',
        'kddddddkkddddddk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#36220b', l: '#c99b4f', m: '#9e7432', d: '#704f1e', s: '#543913', Y: '#facc15' });


    // === 第4章（雪山フロスト＆凍てつく古城）・第5章（古代遺跡＆星屑の塔）16x16タイル ===
    BASE_TILES.snow0 = makeGridCanvas([
        'wwwwwwwwwwwwwwww',
        'wwllwwwwwwwwwwww',
        'wwwwwwwwwwsswwww',
        'wwwwwwwwwwwwwwww',
        'wwwwwwllwwwwwwww',
        'wwwwwwwwwwwwwwss',
        'wwwwwwwwwwwwwwww',
        'wwsswwwwwwwwwwww',
        'wwwwwwwwwwllwwww',
        'wwwwwwwwwwwwwwww',
        'wwwwwwsswwwwwwww',
        'wllwwwwwwwwwwwww',
        'wwwwwwwwwwwwssww',
        'wwwwwwwwwwwwwwww',
        'wwwwllwwwwwwwwww',
        'wwwwwwwwwwwwwwww'
    ], { w: '#e2eef8', l: '#ffffff', s: '#bdd5ea' });

    BASE_TILES.snow1 = makeGridCanvas([
        'wwwwwwwwwwwwwwww',
        'wwwwwwwwllwwwwww',
        'wwsswwwwwwwwwwww',
        'wwwwwwwwwwwwwwww',
        'wwwwwwwwwwwwllww',
        'wwwwwwsswwwwwwww',
        'wwwwwwwwwwwwwwww',
        'wwwwllwwwwwwwwww',
        'wwwwwwwwwwwwssww',
        'wwwwwwwwwwwwwwww',
        'wllwwwwwwwwwwwww',
        'wwwwwwwwsswwwwww',
        'wwwwwwwwwwwwwwww',
        'wwsswwwwwwllwwww',
        'wwwwwwwwwwwwwwww',
        'wwwwwwwwwwwwwwww'
    ], { w: '#dce9f5', l: '#ffffff', s: '#b6d0e6' });

    BASE_TILES.snow_tree = makeGridCanvas([
        'wwwwwwkkkkwwwwww',
        'wwwwwkWWWWkwwwww',
        'wwwwkWWwwWWkwwww',
        'wwwkWllWWllWkwww',
        'wwkllllkkllllkww',
        'wwkWWggggggWWkww',
        'wkWWggllllggWWkw',
        'wkWggddddddggWkw',
        'kWWgddddddddgWWk',
        'kggddddddddddggk',
        'wkddddddddddddkw',
        'wwwkkbbbbbbkkwww',
        'wwwwwkBbbbkwwwww',
        'wwwsskbBbbksswww',
        'wwsssskkkkssssww',
        'wwwwsssssssswwww'
    ], { w: '#e2eef8', k: '#162938', W: '#ffffff', l: '#38bdf8', g: '#1e6b52', d: '#144a3c', b: '#6b3e1f', B: '#945b30', s: '#9fb8cf' });

    BASE_TILES.roof_snow = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'WWWWWWWWWWWWWWWW',
        'WWllWWllWWllWWll',
        'llssllssllssllss',
        'bbbbbbbbbbbbbbbb',
        'bWWbbWWbbWWbbWWb',
        'bllbbllbbllbbllb',
        'dddddddddddddddd',
        'mmmdmmmdmmmdmmmd',
        'mmlmmmlmmmlmmmlm',
        'dddddddddddddddd',
        'dmmmdmmmdmmmdmmm',
        'lmmmlmmmlmmmlmmm',
        'ssssssssssssssss',
        'kkkkkkkkkkkkkkkk',
        'eeeeeeeeeeeeeeee'
    ], { k: '#1e293b', W: '#ffffff', l: '#e0f2fe', s: '#93c5fd', b: '#1e3a8a', m: '#2563eb', d: '#1d4ed8', e: '#0f172a' });

    BASE_TILES.ice_floor = makeGridCanvas([
        'llllllllllllllll',
        'lWWlllllllssllll',
        'lWllllllllllllll',
        'llllllssllllllll',
        'llllllllllllWWll',
        'llssllllllllWlll',
        'llllllllllllllll',
        'ssssssssssssssss',
        'llllllllllWWllll',
        'llllssllllWlllll',
        'llllllllllllllll',
        'lWWllllllllllssl',
        'lWllllllllllllll',
        'llllllssllllllll',
        'llllllllllllllll',
        'ssssssssssssssss'
    ], { l: '#bae6fd', W: '#f0f9ff', s: '#7dd3fc' });

    BASE_TILES.ice_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kWWWWWWkkWWWWWWk',
        'kWllllkklWllllkk',
        'klllllkklllllllk',
        'kllssskklllssssk',
        'kksssskkkssssskk',
        'kWWllllkkWWllllk',
        'kWlllllkklWllllk',
        'kllllsskklllsssk',
        'ksssssskkssssssk',
        'kkkkkkkkkkkkkkkk',
        'kddddsskkddddssk',
        'kddddddkkddddddk',
        'kddddddkkddddddk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#0c4a6e', W: '#e0f2fe', l: '#7dd3fc', s: '#38bdf8', d: '#0284c7' });

    BASE_TILES.ruins_ground = makeGridCanvas([
        'mmmmmmmmmmmmmmmm',
        'mmggmmmmmmmmllmm',
        'mmggmmmmmmmmmmmm',
        'mmmmmmmmddmmmmmm',
        'mmmmmmmmmmmmmmmm',
        'mmmmllmmmmmmggmm',
        'mmmmmmmmmmmmggmm',
        'mddmmmmmmmmmmmmm',
        'mmmmmmmmllmmmmmm',
        'mmmmmmmmmmmmmmmm',
        'mmmggmmmmmmmddmm',
        'mmmggmmmmmmmmmmm',
        'mmmmmmmmmmmmmmmm',
        'mllmmmmmmggmmmmm',
        'mmmmmmmmmggmmddm',
        'mmmmmmmmmmmmmmmm'
    ], { m: '#5d6b58', l: '#778770', d: '#455241', g: '#3d8042' });

    // ★星屑の塔・床（明るく落ち着いた白銀〜薄藍の大理石タイル：壁と一目で区別できる！）
    BASE_TILES.ruins_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmgl',
        'glmmmmmmlmmmmmml',
        'glmmSmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmgl',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmSmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#4b587c', l: '#9fb0d4', m: '#8495ba', d: '#6c7da3', S: '#cbd5f5' });

    // ★星屑の塔・壁（重厚な漆黒・深紺の立体石壁＋上部縁取り＋控えめな古代金帯！）
    BASE_TILES.ruins_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbdddbbbbdddbbk',
        'kbbdddbbbbdddbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'kssYYssssssYYssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#050814', t: '#3b4a78', b: '#1c2541', s: '#13192e', d: '#0b0f1e', Y: '#d97706' });

    BASE_TILES.rune_pillar = makeGridCanvas([
        '...kkkkkkkkkk...',
        '..kssssssssssk..',
        '..ksCCYYYYCCsk..',
        '..ksCWWWWWWCsk..',
        '..ksCCYYYYCCsk..',
        '..kssssssssssk..',
        '...ksddCCddsk...',
        '...ksdCWWCdsk...',
        '...ksddCCddsk...',
        '...ksddddddsk...',
        '...ksddYYddsk...',
        '...ksddddddsk...',
        '..kssssssssssk..',
        '..kddddddddddk..',
        '..kkkkkkkkkkkk..',
        '................'
    ], { k: '#0f172a', s: '#94a3b8', d: '#475569', C: '#38bdf8', W: '#e0f2fe', Y: '#fde047' });

    // ★滑る氷床（ツルツル光る結晶氷タイル）
    BASE_TILES.ice_slide = makeGridCanvas([
        'LLLLLLLLLLLLLLLL',
        'LBBBBBBBBBBBBBBM',
        'LBWWBBBBBBBBBBBM',
        'LBBWWBBBBBBWBBBM',
        'LBBBWWBBBBWWBBBM',
        'LBBBBBBBBWWBBBBM',
        'LBBBBBBBWWBBBBBM',
        'LBBBBBBBBBBBBBBM',
        'LBBWBBBBBBBBBBBM',
        'LBBWWBBBBBBBBBBM',
        'LBBBWWBBBBBWBBBM',
        'LBBBBWWBBBWWBBBM',
        'LBBBBBBBBWWBBBBM',
        'LBBBBBBBBBBBBBBM',
        'LMMMMMMMMMMMMMMM',
        'MMMMMMMMMMMMMMMM'
    ], { L: '#e0f2fe', B: '#7dd3fc', W: '#ffffff', M: '#38bdf8' });

    // ★癒やしの泉（石枠＋輝くエメラルドの聖水＋金色キラキラ・2コマアニメ！）
    BASE_TILES.heal_spring0 = makeGridCanvas([
        '....kkkkkkkk....',
        '..kkSSSSSSSSkk..',
        '.kSSCCCCCCCCSSk.',
        '.kSCBBBBBBBBCSk.',
        'kSCBBWWBBBBBBCSk',
        'kSCBWYBBBBBBBCSk',
        'kSCBBBBBBBWWBCSk',
        'kSCBBBBBBWWBBCSk',
        'kSCBWBBBBBBBBCSk',
        'kSCBBBBBBBBWBCSk',
        'kSCBBBBBBWYWBCsk',
        '.kSCBBBBBBBBCSk.',
        '.kSSCCCCCCCCSSk.',
        '..kkSSddddSSkk..',
        '....kkkkkkkk....',
        '................'
    ], { k: '#0f172a', S: '#cbd5e1', d: '#64748b', C: '#0284c7', B: '#2dd4bf', W: '#ffffff', Y: '#fef08a', s: '#cbd5e1' });

    BASE_TILES.heal_spring1 = makeGridCanvas([
        '....kkkkkkkk....',
        '..kkSSSSSSSSkk..',
        '.kSSCCCCCCCCSSk.',
        '.kSCBBBBBBBBCSk.',
        'kSCBBBBBBWWBBCSk',
        'kSCBBBBBWYWBBCSk',
        'kSCBWWBBBBBBBCSk',
        'kSCBWBBBBBWBBCSk',
        'kSCBBBBBBBWWBCSk',
        'kSCBBYWWBBBBBCSk',
        'kSCBBBBBBBBBBCSk',
        '.kSCBBBBWBBBCSk.',
        '.kSSCCCCCCCCSSk.',
        '..kkSSddddSSkk..',
        '....kkkkkkkk....',
        '................'
    ], { k: '#0f172a', S: '#e2e8f0', d: '#64748b', C: '#0ea5e9', B: '#5eead4', W: '#ffffff', Y: '#fde047' });

    // ★第6章：火山大陸『鍛冶里バルカン』＆『灼熱の熔岩洞』専用タイル群！
    BASE_TILES.volcano_ground = makeGridCanvas([
        'dddddddddddddddd',
        'dmmmmmmmmmmmmmmd',
        'dmllmmddmmmmmmdm',
        'dmmmmmmmmmmllmdm',
        'dmmmmddmmmmmmmdm',
        'dmmmmmmmmmmmmmdm',
        'dmddmmmmmmddmmdm',
        'dmmmmmmmmmmmmmdm',
        'dmmmmllmmmmmmmdm',
        'dmmmmmmmmddmmmdm',
        'dmllmmmmmmmmmmdm',
        'dmmmmmmmmllmmmdm',
        'dmmmddmmmmmmmmdm',
        'dmmmmmmmmmmmdddm',
        'dmmmmmmmmmmmmmmd',
        'dddddddddddddddd'
    ], { d: '#272026', m: '#44373c', l: '#625056' });

    BASE_TILES.lava0 = makeGridCanvas([
        'rrrrrooorrrrrrrr',
        'rrrroYYoorrrrrrr',
        'rrroYYYYorrrrroo',
        'rrrroYYorrrroYYo',
        'rrrrroorrrroYYor',
        'rrrrrrrrrrrooorr',
        'ooorrrrrrrrrrrrr',
        'YYoorrrrrooorrrr',
        'YYorrrrroYYoorrr',
        'oorrrrroYYYYorrr',
        'rrrrrrrroYYorrrr',
        'rrrrrrrrroorrrro',
        'rrrrrooorrrrrroY',
        'rrrroYYoorrrrroY',
        'rrrroYYorrrrrroo',
        'rrrrroorrrrrrrrr'
    ], { r: '#b91c1c', o: '#f97316', Y: '#fde047' });

    BASE_TILES.lava1 = makeGridCanvas([
        'rrrrrrrrrrooorrr',
        'rrooorrrroYYoorr',
        'roYYoorrroYYorrr',
        'roYYYYorrrroorrr',
        'rroYYorrrrrrrrrr',
        'rrroorrrrrrrooor',
        'rrrrrrrrrrroYYor',
        'rrrrrrooorroYYor',
        'rrrrroYYoorroorr',
        'rrrroYYYYorrrrrr',
        'rrrrroYYorrrrrrr',
        'oorrrroorrrrrrrr',
        'YYorrrrrrrrrroor',
        'YYoorrrroorroYYo',
        'ooorrrroYYoorYYo',
        'rrrrrrrrooorroor'
    ], { r: '#991b1b', o: '#ea580c', Y: '#fef08a' });

    BASE_TILES.lava_floor = makeGridCanvas([
        'dddddddddddddddd',
        'dlllllllmdlllllm',
        'dlmmmmmmlmmmmmmd',
        'dlmmmmmmlmmmmmmm',
        'dlmmmmmmlmmmmmmm',
        'dmmmmmmmddmmmmmd',
        'dddddddddddddddd',
        'dmmmmmmddllllllm',
        'dmmmmmmmdmmmmmmm',
        'dmmmmmmmdmmmmmmm',
        'dmmmmmmmdmmmmmmm',
        'dmmmmmmmddmmmmmd',
        'dddddddddddddddd',
        'dlllllllmdlllllm',
        'dlmmmmmmlmmmmmmm',
        'dddddddddddddddd'
    ], { d: '#3b241c', l: '#8c624d', m: '#6e4938' });

    BASE_TILES.lava_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbboobbbbbbbbk',
        'kbbboYYobbbdbbbk',
        'kbbbbddbbbbdbbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'ksssssskkssssssk',
        'kssddsskksoosssk',
        'kssddsskkoYYossk',
        'ksssssskksoosssk',
        'kddddddkkddddddk',
        'kddddddkkddddddk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#09070a', t: '#573b34', b: '#2b1b18', s: '#1e1210', d: '#140c0a', o: '#ea580c', Y: '#fde047' });

    BASE_TILES.lava_bridge = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kssssssssssssssk',
        'ksddddddddddddsk',
        'kssYssssssssYssk',
        'kssssssssssssssk',
        'kddddddddddddddk',
        'kssssssssssssssk',
        'ksddddddddddddsk',
        'kssssssssssssssk',
        'kddddddddddddddk',
        'kssssssssssssssk',
        'ksddddddddddddsk',
        'kssYssssssssYssk',
        'kssssssssssssssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#0f172a', s: '#94a3b8', d: '#475569', Y: '#f59e0b' });

    BASE_TILES.roof_vulcan = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'krrrrrrrrrrrrrrk',
        'krrrooorrrroorrk',
        'krrrrrrrrrrrrrrk',
        'kddddddddddddddk',
        'krrrrrrrrrrrrrrk',
        'krrrrrooorrrrrrk',
        'krrrrrrrrrrrrrrk',
        'kddddddddddddddk',
        'krrrrrrrrrrrrrrk',
        'krrrooorrrroorrk',
        'krrrrrrrrrrrrrrk',
        'kddddddddddddddk',
        'kYYYYYYYYYYYYYYk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#1c0a0a', r: '#991b1b', o: '#dc2626', d: '#450a0a', Y: '#f59e0b' });

    BASE_TILES.wall_vulcan = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kllllllkkllllllk',
        'klmmmmmkklmmmmmk',
        'kmmddmmkkmmddmmk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk',
        'kmmkkllllllkkmmk',
        'kmmkklmmmmmkkmrk',
        'kddkkmmYYmmkkddk',
        'kddkkddddddkkddk',
        'kkkkkkkkkkkkkkkk',
        'kllllllkkllllllk',
        'klmmmmmkklmmmmmk',
        'kddddddkkddddddk',
        'kddddddkkddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#0f0c0e', l: '#64545a', m: '#473a3f', d: '#292024', Y: '#f97316', r: '#ef4444' });

    // ★第7章：漆黒の魔王城専用タイル群（床と壁のコントラスト抜群＆荘厳なラスダン演出！）
    BASE_TILES.demon_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmSmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmSmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#3b2c4e', l: '#8c7aa6', m: '#73618c', d: '#584870', S: '#c4b5fd' });

    BASE_TILES.demon_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbdddbbbbdddbbk',
        'kbbdrdbbbbdrdbbk',
        'kbbdddbbbbdddbbk',
        'kkkkkkkkkkkkkkkk',
        'kssPPssssssPPssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#05020a', t: '#581c87', b: '#1e1030', s: '#140921', d: '#0b0414', r: '#e11d48', P: '#9333ea' });

    BASE_TILES.demon_carpet = makeGridCanvas([
        'yyyyyyyyyyyyyyyy',
        'rrrrrrrrrrrrrrrr',
        'rrRRRRRRRRRRRRrr',
        'rrRrrrrddrrrrRrr',
        'rrRrrrdYYdrrrRrr',
        'rrRrrrdYYdrrrRrr',
        'rrRrrrrddrrrrRrr',
        'rrRRRRRRRRRRRRrr',
        'rrRRRRRRRRRRRRrr',
        'rrRrrrrddrrrrRrr',
        'rrRrrrdYYdrrrRrr',
        'rrRrrrdYYdrrrRrr',
        'rrRrrrrddrrrrRrr',
        'rrRRRRRRRRRRRRrr',
        'rrrrrrrrrrrrrrrr',
        'yyyyyyyyyyyyyyyy'
    ], { y: '#f59e0b', r: '#7f1d1d', R: '#b91c1c', d: '#450a0a', Y: '#fde047' });

    BASE_TILES.abyss_void0 = makeGridCanvas([
        'dddddddddddddddd',
        'ddppdddddddddddd',
        'dppppdddddddppdd',
        'ddppdddddddppppd',
        'ddddddddddddppdd',
        'dddddddddddddddd',
        'dddddddppddddddd',
        'ddddddpPPpdddddd',
        'ddddddpPPpdddddd',
        'dddddddppddddddd',
        'dddddddddddddddd',
        'ddppdddddddddddd',
        'dppppdddddddppdd',
        'ddppdddddddppppd',
        'ddddddddddddppdd',
        'dddddddddddddddd'
    ], { d: '#090314', p: '#3b0764', P: '#a855f7' });

    BASE_TILES.abyss_void1 = makeGridCanvas([
        'dddddddddddddddd',
        'ddddddddppdddddd',
        'dddddddppppddddd',
        'ddddddddppdddddd',
        'ddppdddddddddddd',
        'dpPPpdddddddppdd',
        'dpPPpddddddpPPpd',
        'ddppddddddddppdd',
        'dddddddddddddddd',
        'ddddddddddddppdd',
        'ddppdddddddppppd',
        'dppppdddddddppdd',
        'ddppdddddddddddd',
        'dddddddppddddddd',
        'ddddddpPPpdddddd',
        'dddddddddddddddd'
    ], { d: '#0c041a', p: '#4c1d95', P: '#e879f9' });

    // ★裏ダンジョン『滅砂の禁忌迷宮』専用タイル（明るい黄金砂岩床 vs 漆黒ブロンズ壁で視認性抜群！）
    BASE_TILES.desert_ex_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmSmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmSmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#785124', l: '#e8c07d', m: '#cf9e53', d: '#a67633', S: '#fef08a' });

    BASE_TILES.desert_ex_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbYYbbbbbbYYbbk',
        'kbbCCbbbbbbCCbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'kssYYssssssYYssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#0c0705', t: '#78481d', b: '#2b1b12', s: '#1c110b', d: '#120a07', Y: '#d97706', C: '#0ea5e9' });

    BASE_TILES.quicksand0 = makeGridCanvas([
        'dddddddddddddddd',
        'ddmmmmmddddddddd',
        'dmllllmmddddmmdd',
        'dmlYYlmmddmmllmd',
        'dmllllmmdmllYYmd',
        'ddmmmmmdmmllllmd',
        'dddddddddmllmmdd',
        'ddddmmddddmmdddd',
        'ddmmllmmdddddddd',
        'dmlYYllmmddmmddd',
        'dmllllmmdmmllmdm',
        'ddmmmmmddmlYYlmd',
        'dddddddddmllllmd',
        'ddmmddddddmmmmdd',
        'dmllmddddddddddd',
        'dddddddddddddddd'
    ], { d: '#451a03', m: '#78350f', l: '#b45309', Y: '#f59e0b' });

    BASE_TILES.quicksand1 = makeGridCanvas([
        'dddddddddddddddd',
        'ddddddmmmmmddddd',
        'dmdddmmllllmdddd',
        'dmdmmmmlYYlmdmdd',
        'dmmllllmlllmllmd',
        'ddmllmmmmmmdllmd',
        'dddmmdddddddmmdd',
        'ddddddddmmdddddd',
        'dddddddmmllmdddd',
        'ddmmddmllYYlmddd',
        'dmllmdmllllmmdmd',
        'dmlYYmdmmmmmdmmd',
        'dmllmmddddddmmdd',
        'ddmmddddddmmdddd',
        'dddddddddmllmddd',
        'dddddddddddddddd'
    ], { d: '#3b1502', m: '#71300c', l: '#a14807', Y: '#fbbf24' });

    // ★裏ダンジョン『零度の蒼鏡宮』専用タイル（透明感のある明るい蒼鏡大理石床 vs 深紺氷晶壁！）
    BASE_TILES.frost_palace_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmSmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmSmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmSmmml',
        'glmmmmmmlmmmmmml',
        'glmmSmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#4c7ea8', l: '#dbeafe', m: '#bae6fd', d: '#7dd3fc', S: '#ffffff' });

    BASE_TILES.frost_palace_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbCCbbbbbbCCbbk',
        'kbbSSbbbbbbSSbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'kssCCssssssCCssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#020617', t: '#1d4ed8', b: '#0f172a', s: '#091124', d: '#040914', C: '#38bdf8', S: '#e0f2fe' });

    BASE_TILES.frost_chasm0 = makeGridCanvas([
        'dddddddddddddddd',
        'ddmmdddddddddddd',
        'dmmmmdddddddccdd',
        'ddmmdddddddccccd',
        'ddddddddddddccdd',
        'dddddddccddddddd',
        'ddddddccccdddddd',
        'dddddddccddddddd',
        'dddddddddddddddd',
        'ddccddddddddmmdd',
        'dccccddddddmmmmd',
        'ddccddddddddmmdd',
        'dddddddddddddddd',
        'dddddddmmddddddd',
        'ddddddmmmmdddddd',
        'dddddddddddddddd'
    ], { d: '#020817', m: '#0c2342', c: '#1d4ed8' });

    BASE_TILES.frost_chasm1 = makeGridCanvas([
        'dddddddddddddddd',
        'ddddddddccdddddd',
        'dddddddccccddddd',
        'ddddddddccdddddd',
        'ddmmdddddddddddd',
        'dmmmmdddddddmmdd',
        'ddmmdddddddmmmmd',
        'ddddddddddddmmdd',
        'dddddddddddddddd',
        'ddddddddddddccdd',
        'ddccdddddddccccd',
        'dccccdddddddccdd',
        'ddccdddddddddddd',
        'dddddddccddddddd',
        'ddddddccccdddddd',
        'dddddddddddddddd'
    ], { d: '#030b1f', m: '#0f2d52', c: '#38bdf8' });

    // ★裏ダンジョン『虚空の星暦神殿』専用タイル（明るい星白・象牙石床 vs 深宇宙オブシディアン＆黄金星紋壁！）
    BASE_TILES.astral_ex_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmGmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmSmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmGmmml',
        'glmmmmmmlmmmmmml',
        'glmmSmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#4b446e', l: '#e9e4f5', m: '#cfc6e6', d: '#a799cc', G: '#facc15', S: '#67e8f9' });

    BASE_TILES.astral_ex_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbGGbbbbbbGGbbk',
        'kbbEEbbbbbbEEbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'kssGGssssssGGssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#070514', t: '#6d28d9', b: '#1a1236', s: '#110c24', d: '#090616', G: '#eab308', E: '#34d399' });

    BASE_TILES.cosmic_void0 = makeGridCanvas([
        'dddddddddddddddd',
        'ddpddddddddddddp',
        'ddppddddddSddddd',
        'ddpddddddddddddd',
        'ddddddddppppdddd',
        'dddGdddpddddpddd',
        'ddddddddppppdddd',
        'dddddddddddddddd',
        'ddppddddddddGddd',
        'dppppddddddddddd',
        'ddppdddddddSdddd',
        'dddddddddddddddd',
        'dddddddppddddddd',
        'ddSdddppppdddddd',
        'dddddddppddddGdd',
        'dddddddddddddddd'
    ], { d: '#050312', p: '#2e1065', S: '#a5f3fc', G: '#fde047' });

    BASE_TILES.cosmic_void1 = makeGridCanvas([
        'dddddddddddddddd',
        'ddpdddddddSddddp',
        'ddppdddddddddddd',
        'ddpdddGddddddddd',
        'ddddddddppppdddd',
        'dddddddpddddpddd',
        'ddddddddppppddSd',
        'dddddddddddddddd',
        'ddppdddddddddddd',
        'dppppdddGddddddd',
        'ddppdddddddddddd',
        'ddSddddddddddddd',
        'dddddddppddddGdd',
        'ddddddppppdddddd',
        'dddddddppddddddd',
        'dddddddddddddddd'
    ], { d: '#070419', p: '#3b0764', S: '#e0f2fe', G: '#fef08a' });

    // ★裏ダンジョン『紅蓮の鍛冶神殿』専用タイル（明るい鍛鉄石床 vs 黒曜＆溶岩脈の鍛冶壁！）
    BASE_TILES.vulcan_ex_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmEmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmEmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmEmmml',
        'glmmmmmmlmmmmmml',
        'glmmEmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#57362b', l: '#e7d5c9', m: '#cfaea0', d: '#a68274', E: '#f97316' });

    BASE_TILES.vulcan_ex_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbFFbbbbbbFFbbk',
        'kbbYYbbbbbbYYbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'kssFFssssssFFssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#0c0505', t: '#991b1b', b: '#271212', s: '#1c0c0c', d: '#120707', F: '#ea580c', Y: '#fde047' });

    BASE_TILES.forge_lava0 = makeGridCanvas([
        'dddddddddddddddd',
        'ddffdddddddddddd',
        'dffffddddddyyddd',
        'ddffddddddyyyydd',
        'dddddddddddffddd',
        'ddddddffdddddddd',
        'dddddffffddddddd',
        'ddddddffdddddddd',
        'dddddddddddddddd',
        'ddyyddddddddffdd',
        'dyyyyddddddffffd',
        'ddffddddddddffdd',
        'dddddddddddddddd',
        'dddddddfyddddddd',
        'ddddddyyyydddddd',
        'dddddddddddddddd'
    ], { d: '#7f1d1d', f: '#ea580c', y: '#facc15' });

    BASE_TILES.forge_lava1 = makeGridCanvas([
        'dddddddddddddddd',
        'ddddddddyydddddd',
        'dddddddyyyyddddd',
        'ddddddddffdddddd',
        'ddffdddddddddddd',
        'dffffddddddffddd',
        'ddffddddddffffdd',
        'dddddddddddffddd',
        'dddddddddddddddd',
        'ddddddddddddyydd',
        'ddffdddddddyyyyd',
        'dffffdddddddffdd',
        'ddffdddddddddddd',
        'dddddddyyddddddd',
        'ddddddyyyydddddd',
        'dddddddddddddddd'
    ], { d: '#991b1b', f: '#f97316', y: '#fef08a' });

    // ★最終裏ダンジョン『終焉の境界聖域』専用タイル（見やすい淡紫・白銀の境界石床 vs 深淵黒曜＆紅紫亀裂壁！）
    BASE_TILES.abyss_ex_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmRmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmPmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmRmmml',
        'glmmmmmmlmmmmmml',
        'glmmPmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#4c2c66', l: '#e9dff5', m: '#cbbbe0', d: '#9c86bd', R: '#f43f5e', P: '#c084fc' });

    BASE_TILES.abyss_ex_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbPPbbbbbbPPbbk',
        'kbbRRbbbbbbRRbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'kssPPssssssPPssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#06030d', t: '#7e22ce', b: '#1a0b2e', s: '#120720', d: '#0a0414', P: '#d946ef', R: '#fb7185' });

    BASE_TILES.abyss_rift0 = makeGridCanvas([
        'dddddddddddddddd',
        'ddpddddddddddddp',
        'ddppddddddRddddd',
        'ddpddddddddddddd',
        'ddddddddppppdddd',
        'dddRdddpddddpddd',
        'ddddddddppppdddd',
        'dddddddddddddddd',
        'ddppddddddddPddd',
        'dppppddddddddddd',
        'ddppdddddddRdddd',
        'dddddddddddddddd',
        'dddddddppddddddd',
        'ddPdddppppdddddd',
        'dddddddppddddRdd',
        'dddddddddddddddd'
    ], { d: '#04020a', p: '#3b0764', P: '#e879f9', R: '#f43f5e' });

    BASE_TILES.abyss_rift1 = makeGridCanvas([
        'dddddddddddddddd',
        'ddpdddddddRddddp',
        'ddppdddddddddddd',
        'ddpdddPddddddddd',
        'ddddddddppppdddd',
        'dddddddpddddpddd',
        'ddddddddppppddRd',
        'dddddddddddddddd',
        'ddppdddddddddddd',
        'dppppdddRddddddd',
        'ddppdddddddddddd',
        'ddPddddddddddddd',
        'dddddddppddddPdd',
        'ddddddppppdddddd',
        'dddddddppddddddd',
        'dddddddddddddddd'
    ], { d: '#060310', p: '#4c1d95', P: '#f0abfc', R: '#fb7185' });

    // ★最終章・噴水陥没迷宮『腐蝕の菌糸宝庫』専用タイル（苔むした古代王家石床 vs 菌糸と毒キノコが這う腐蝕壁！）
    BASE_TILES.kinoko_floor = makeGridCanvas([
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmMmmmlmmmmmml',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmPmmml',
        'glmmmmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg',
        'glllllllgllllllg',
        'glmmmmmmlmmmmmml',
        'glmmmmmmlmmMmmml',
        'glmmmmmmlmmmmmml',
        'glmmPmmmlmmmmmml',
        'gddddddggddddddg',
        'gggggggggggggggg'
    ], { g: '#4b5542', l: '#dce6cf', m: '#bac9a8', d: '#8fa37c', M: '#84cc16', P: '#c084fc' });

    BASE_TILES.kinoko_wall = makeGridCanvas([
        'kkkkkkkkkkkkkkkk',
        'kttttttttttttttk',
        'ktbbbbbbbbbbbbtk',
        'kbbbbbbbbbbbbbbk',
        'kbbPPbbbbbbGGbbk',
        'kbbRRbbbbbbYYbbk',
        'kbbbbbbbbbbbbbbk',
        'kkkkkkkkkkkkkkkk',
        'kssGGssssssPPssk',
        'kssssssssssssssk',
        'ksskkkkkkkkkkssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kssddddddddddssk',
        'kddddddddddddddk',
        'kkkkkkkkkkkkkkkk'
    ], { k: '#090d07', t: '#3f6212', b: '#1e2618', s: '#151c11', d: '#0d120a', P: '#a855f7', R: '#ec4899', G: '#84cc16', Y: '#bef264' });

    BASE_TILES.kinoko_chasm0 = makeGridCanvas([
        'dddddddddddddddd',
        'ddgddddddddddddp',
        'ddggddddddPddddd',
        'ddgddddddddddddd',
        'ddddddddggggdddd',
        'dddPdddgddddgddd',
        'ddddddddggggdddd',
        'dddddddddddddddd',
        'ddppddddddddGddd',
        'dppppddddddddddd',
        'ddppdddddddPdddd',
        'dddddddddddddddd',
        'dddddddggddddddd',
        'ddGdddggggdddddd',
        'dddddddggddddPdd',
        'dddddddddddddddd'
    ], { d: '#080e07', g: '#365314', p: '#581c87', G: '#a3e635', P: '#e879f9' });

    BASE_TILES.kinoko_chasm1 = makeGridCanvas([
        'dddddddddddddddd',
        'ddgdddddddPddddp',
        'ddggdddddddddddd',
        'ddgdddGddddddddd',
        'ddddddddggggdddd',
        'dddddddgddddgddd',
        'ddddddddggggddPd',
        'dddddddddddddddd',
        'ddppdddddddddddd',
        'dppppdddGddddddd',
        'ddppdddddddddddd',
        'ddPddddddddddddd',
        'dddddddggddddGdd',
        'ddddddggggdddddd',
        'dddddddggddddddd',
        'dddddddddddddddd'
    ], { d: '#0b1209', g: '#4d7c0f', p: '#6b21a8', G: '#bef264', P: '#f0abfc' });

    // =========================================================================
    // 3. 本格16x16 ドット絵キャラクター（全15種 × 4方向 × 2コマ歩行アニメ！）
    // =========================================================================
    const CHAR_SPECS = {
        braver:    { skin: '#fbd3b0', hair: '#1e293b', band: '#2563eb', body: '#2563eb', trim: '#fde047', cape: '#dc2626', pants: '#334155', boots: '#78350f', style: 'hero' },
        ceres:     { skin: '#fde0c8', hair: '#facc15', band: '#38bdf8', body: '#f8fafc', trim: '#38bdf8', cape: '#bae6fd', pants: '#e0f2fe', boots: '#94a3b8', style: 'priestess' },
        gald:      { skin: '#efc09b', hair: '#6b3f24', band: '#94a3b8', body: '#334155', trim: '#cbd5e1', cape: '#1e3a8a', pants: '#451a03', boots: '#291507', style: 'hero' },
        pippin:    { skin: '#fbd3b0', hair: '#b45309', band: '#dc2626', body: '#65a30d', trim: '#fef08a', cape: '#b45309', pants: '#a16207', boots: '#78350f', style: 'chef' },
        sailor:    { skin: '#f5c7a3', hair: '#451a03', band: '#f8fafc', body: '#0284c7', trim: '#f8fafc', cape: '#0369a1', pants: '#1e3a8a', boots: '#1e293b', style: 'innkeeper' },
        captain:   { skin: '#eba97d', hair: '#334155', band: '#facc15', body: '#1e3a8a', trim: '#fde047', cape: '#0f172a', pants: '#1e293b', boots: '#09090b', style: 'minister' },
        desert_m:  { skin: '#e8b384', hair: '#291507', band: '#facc15', body: '#fef3c7', trim: '#d97706', cape: '#b45309', pants: '#78350f', boots: '#451a03', style: 'minister' },
        dancer:    { skin: '#f5c7a3', hair: '#1e1b4b', band: '#facc15', body: '#e11d48', trim: '#fde047', cape: '#be123c', pants: '#9f1239', boots: '#b45309', style: 'woman' },
        lord:      { skin: '#f5c7a3', hair: '#475569', band: '#facc15', body: '#7e22ce', trim: '#facc15', cape: '#581c87', pants: '#3b0764', boots: '#1e1b4b', style: 'king' },
        mira:      { skin: '#fde6d6', hair: '#312e81', band: '#facc15', body: '#4c1d95', trim: '#facc15', cape: '#1e1b4b', pants: '#1e1b4b', boots: '#2e1065', style: 'mage' },
        gorosuke:  { skin: '#94a3b8', hair: '#64748b', band: '#fde047', body: '#64748b', trim: '#facc15', cape: '#475569', pants: '#475569', boots: '#334155', style: 'golem' },
        snow_eld:  { skin: '#f5c7a3', hair: '#f8fafc', band: '#38bdf8', body: '#0284c7', trim: '#e0f2fe', cape: '#0369a1', pants: '#1e3a8a', boots: '#334155', style: 'elder' },
        scholar_f: { skin: '#fde0c8', hair: '#7c2d12', band: '#38bdf8', body: '#0f766e', trim: '#fef08a', cape: '#115e59', pants: '#134e4a', boots: '#451a03', style: 'woman' },
        king:      { skin: '#fbd3b0', hair: '#f8fafc', band: '#facc15', body: '#dc2626', trim: '#fde047', cape: '#991b1b', pants: '#7f1d1d', boots: '#451a03', style: 'king' },
        soldier:   { skin: '#fbd3b0', hair: '#94a3b8', band: '#ef4444', body: '#3b82f6', trim: '#cbd5e1', cape: '#1d4ed8', pants: '#475569', boots: '#1e293b', style: 'soldier' },
        elder:     { skin: '#f5c7a3', hair: '#e2e8f0', band: '#e2e8f0', body: '#92400e', trim: '#d6a16b', cape: '#78350f', pants: '#451a03', boots: '#291507', style: 'elder' },
        priest:    { skin: '#fbd3b0', hair: '#cbd5e1', band: '#1d4ed8', body: '#f8fafc', trim: '#facc15', cape: '#1e3a8a', pants: '#1e3a8a', boots: '#1e293b', style: 'priest' },
        minister:  { skin: '#f5c7a3', hair: '#e2e8f0', band: '#7e22ce', body: '#6b21a8', trim: '#facc15', cape: '#581c87', pants: '#3b0764', boots: '#1e1b4b', style: 'minister' },
        woman:     { skin: '#fde0c8', hair: '#7c2d12', band: '#f472b6', body: '#ec4899', trim: '#f8fafc', cape: '#fbcfe8', pants: '#be185d', boots: '#78350f', style: 'woman' },
        innkeeper: { skin: '#fde0c8', hair: '#78350f', band: '#f8fafc', body: '#f59e0b', trim: '#f8fafc', cape: '#fef3c7', pants: '#b45309', boots: '#78350f', style: 'innkeeper' },
        chef:      { skin: '#fde0c8', hair: '#451a03', band: '#ef4444', body: '#f8fafc', trim: '#ea580c', cape: '#fed7aa', pants: '#7c2d12', boots: '#451a03', style: 'chef' },
        merchant:  { skin: '#f0bc94', hair: '#451a03', band: '#d97706', body: '#15803d', trim: '#f59e0b', cape: '#166534', pants: '#78350f', boots: '#451a03', style: 'merchant' },
        dad:       { skin: '#eba97d', hair: '#3f2e22', band: '#dc2626', body: '#7c2d12', trim: '#94a3b8', cape: '#451a03', pants: '#292524', boots: '#1c1917', style: 'smith' },
        villager:  { skin: '#fbd3b0', hair: '#78350f', band: '#60a5fa', body: '#3b82f6', trim: '#e2e8f0', cape: '#1d4ed8', pants: '#334155', boots: '#451a03', style: 'villager' },
        villager2: { skin: '#fbd3b0', hair: '#451a03', band: '#22c55e', body: '#16a34a', trim: '#fef08a', cape: '#15803d', pants: '#57534e', boots: '#451a03', style: 'villager' },
        drunk:     { skin: '#fca5a5', hair: '#57534e', band: '#fb7185', body: '#9f1239', trim: '#fde68a', cape: '#881337', pants: '#334155', boots: '#1e293b', style: 'villager' },
        rogue:     { skin: '#e8c4a6', hair: '#312e81', band: '#581c87', body: '#3b0764', trim: '#a855f7', cape: '#1e1b4b', pants: '#0f172a', boots: '#09090b', style: 'rogue' },
        kid:       { skin: '#fde0c8', hair: '#b45309', band: '#facc15', body: '#eab308', trim: '#ffffff', cape: '#ca8a04', pants: '#1d4ed8', boots: '#78350f', style: 'kid' },
        maid:      { skin: '#fde0c8', hair: '#5c3a21', band: '#f8fafc', body: '#1e293b', trim: '#f8fafc', cape: '#334155', pants: '#0f172a', boots: '#1e293b', style: 'innkeeper' },
        knight:    { skin: '#fbd3b0', hair: '#94a3b8', band: '#facc15', body: '#64748b', trim: '#fde047', cape: '#b91c1c', pants: '#334155', boots: '#1e293b', style: 'soldier' },
        ghost:     { skin: '#e0f2fe', hair: '#7dd3fc', band: '#bae6fd', body: '#38bdf8', trim: '#f0f9ff', cape: '#0284c7', pants: '#38bdf8', boots: '#0284c7', style: 'ghost' }
    };

    function buildCharSprite(typeKey, dir, frame) {
        const sp = CHAR_SPECS[typeKey] || CHAR_SPECS.villager;
        return makeCanvas16((c) => {
            const K = '#14111a';
            const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

            if (sp.style === 'golem') {
                // 愛嬌たっぷり古代石巨人ゴロスケ（苔肩＋琥珀の瞳＋胸の古代ルーン！）
                const dy = frame === 1 ? 1 : 0;
                c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(2, 14, 12, 2);
                px(4, 1 + dy, 8, 5, '#94a3b8'); px(3, 2 + dy, 10, 4, '#94a3b8');
                px(4, 1 + dy, 8, 1, K); px(3, 2 + dy, 1, 4, K); px(12, 2 + dy, 1, 4, K);
                if (dir !== 'up') {
                    const ex = dir === 'left' ? 4 : (dir === 'right' ? 8 : 5);
                    px(ex, 3 + dy, 2, 2, '#f59e0b'); px(ex + 4, 3 + dy, 2, 2, '#f59e0b');
                    px(ex, 3 + dy, 1, 1, '#fef08a'); px(ex + 4, 3 + dy, 1, 1, '#fef08a');
                }
                // 巨体＆苔肩＆胸の金色ルーン円！
                px(2, 6 + dy, 12, 6, '#64748b'); px(3, 6 + dy, 10, 5, '#94a3b8');
                px(1, 6 + dy, 2, 5, '#64748b'); px(13, 6 + dy, 2, 5, '#64748b');
                px(10, 6 + dy, 4, 2, '#4ade80'); px(11, 5 + dy, 2, 1, '#22c55e'); // 肩の苔！
                px(6, 7 + dy, 4, 3, '#fde047'); px(7, 8 + dy, 2, 1, '#64748b'); // 胸ルーン！
                // 太い足（2コマ歩行）
                if (frame === 0) { px(3, 12, 4, 3, '#475569'); px(9, 12, 4, 3, '#475569'); }
                else { px(2, 12, 4, 3, '#475569'); px(10, 12, 4, 2, '#475569'); }
                return;
            }

            if (sp.style === 'ghost') {
                // ゆらゆら浮遊するドット絵幽霊！
                const dy = frame === 1 ? 1 : 0;
                px(5, 2 + dy, 6, 1, K); px(4, 3 + dy, 8, 9, sp.body);
                px(5, 3 + dy, 6, 8, sp.skin);
                px(3, 4 + dy, 1, 8, K); px(12, 4 + dy, 1, 8, K);
                px(4, 12 + dy, 2, 2, sp.body); px(7, 12 + dy, 2, 2, sp.body); px(10, 12 + dy, 2, 2, sp.body);
                if (dir !== 'up') {
                    const ex = dir === 'left' ? 5 : (dir === 'right' ? 8 : 6);
                    px(ex, 6 + dy, 1, 2, K); px(ex + 3, 6 + dy, 1, 2, K);
                }
                return;
            }

            const isKid = (sp.style === 'kid');
            const yOff = (isKid ? 2 : 0) + (frame === 1 ? 1 : 0);

            // 足元の影
            c.fillStyle = 'rgba(0,0,0,0.32)';
            c.fillRect(4, 14, 8, 2);

            // 1. 背面マント・長い髪（下向き/横向き）
            if (sp.style === 'hero' || sp.style === 'king' || sp.style === 'minister') {
                px(3, 7 + yOff, 10, 6 - (isKid ? 1 : 0), sp.cape);
            }
            if (sp.style === 'priestess') {
                // セレスの長い金髪
                px(3, 3 + yOff, 10, 8, sp.hair);
                px(4, 10 + yOff, 8, 2, sp.hair);
            }

            // 2. 頭部アウトライン＆顔
            px(4, 1 + yOff, 8, 1, K);
            px(3, 2 + yOff, 1, 5, K); px(12, 2 + yOff, 1, 5, K);
            px(4, 2 + yOff, 8, 5, sp.skin);

            // 髪・帽子・兜・王冠（職種で完全差別化！）
            if (sp.style === 'king') {
                px(4, 0 + yOff, 1, 2, '#facc15'); px(7, 0 + yOff, 2, 2, '#facc15'); px(11, 0 + yOff, 1, 2, '#facc15');
                px(4, 1 + yOff, 8, 2, '#fde047'); px(7, 1 + yOff, 2, 1, '#ef4444');
                if (dir !== 'up') px(5, 6 + yOff, 6, 2, '#f8fafc'); // 王様の白ひげ
            } else if (sp.style === 'soldier') {
                px(4, 0 + yOff, 8, 4, '#cbd5e1'); px(6, 0 + yOff, 4, 1, '#ef4444'); // 銀兜＋赤羽
                px(4, 3 + yOff, 8, 1, '#475569');
            } else if (sp.style === 'elder') {
                px(4, 1 + yOff, 8, 2, '#f5c7a3'); // ツルッと頭
                px(3, 2 + yOff, 2, 3, '#e2e8f0'); px(11, 2 + yOff, 2, 3, '#e2e8f0'); // 側頭白髪
                if (dir !== 'up') px(5, 6 + yOff, 6, 3, '#f8fafc'); // 長い白ひげ
            } else if (sp.style === 'priest') {
                px(5, 0 + yOff, 6, 3, '#1e3a8a'); px(7, 1 + yOff, 2, 1, '#fde047'); // 司祭帽
            } else if (sp.style === 'minister') {
                px(4, 0 + yOff, 8, 3, '#7e22ce'); px(5, 1 + yOff, 6, 1, '#fde047');
                if (dir !== 'up') px(6, 6 + yOff, 4, 2, '#e2e8f0');
            } else if (sp.style === 'innkeeper') {
                px(4, 1 + yOff, 8, 2, '#f8fafc'); // 白い三角巾！
                px(3, 2 + yOff, 2, 3, sp.hair); px(11, 2 + yOff, 2, 3, sp.hair);
            } else if (sp.style === 'chef' || sp.style === 'smith') {
                px(4, 1 + yOff, 8, 2, sp.hair);
                px(4, 2 + yOff, 8, 1, sp.band); // 鉢巻・赤いバンダナ！
            } else if (sp.style === 'woman') {
                px(6, 0 + yOff, 4, 2, sp.hair); // お団子ヘア！
                px(4, 1 + yOff, 8, 2, sp.hair);
                px(3, 2 + yOff, 2, 4, sp.hair); px(11, 2 + yOff, 2, 4, sp.hair);
            } else if (sp.style === 'rogue') {
                px(3, 1 + yOff, 10, 4, '#3b0764'); // 怪しい紫フード！
                px(4, 2 + yOff, 8, 2, '#1e1b4b');
            } else if (sp.style === 'hero') {
                px(4, 0 + yOff, 2, 2, sp.hair); px(7, 0 + yOff, 3, 2, sp.hair); px(10, 0 + yOff, 2, 2, sp.hair);
                px(4, 1 + yOff, 8, 2, sp.hair);
                px(4, 2 + yOff, 8, 1, sp.band); // ブレイバーの青いバンダナ！
                if (dir === 'left') px(12, 2 + yOff, 2, 1, sp.band);
                if (dir === 'right') px(2, 2 + yOff, 2, 1, sp.band);
            } else if (sp.style === 'mage') {
                px(6, 0 + yOff, 4, 1, '#312e81'); px(4, 1 + yOff, 8, 1, '#4c1d95');
                px(2, 2 + yOff, 12, 1, '#312e81'); px(6, 1 + yOff, 3, 1, '#facc15'); // 魔女のとんがり帽＋金バックル!
                px(3, 3 + yOff, 2, 4, '#312e81'); px(11, 3 + yOff, 2, 4, '#312e81');
            } else if (sp.style === 'priestess') {
                px(4, 1 + yOff, 8, 2, sp.hair);
                px(5, 2 + yOff, 6, 1, '#38bdf8'); // 水色ティアラ
            } else {
                px(4, 1 + yOff, 8, 2, sp.hair);
                px(3, 2 + yOff, 2, 2, sp.hair); px(11, 2 + yOff, 2, 2, sp.hair);
            }

            // 向きに応じた顔（目）＆上向き時の後頭部
            if (dir === 'up') {
                px(4, 2 + yOff, 8, 5, sp.style === 'soldier' ? '#cbd5e1' : (sp.style === 'rogue' ? '#3b0764' : sp.hair));
                if (sp.style === 'hero') px(4, 3 + yOff, 8, 1, sp.band);
            } else if (dir === 'left') {
                px(5, 4 + yOff, 1, 2, K);
                px(8, 2 + yOff, 4, 4, sp.style === 'soldier' ? '#94a3b8' : sp.hair);
            } else if (dir === 'right') {
                px(10, 4 + yOff, 1, 2, K);
                px(4, 2 + yOff, 4, 4, sp.style === 'soldier' ? '#94a3b8' : sp.hair);
            } else {
                px(5, 4 + yOff, 2, 2, K); px(9, 4 + yOff, 2, 2, K);
                px(5, 4 + yOff, 1, 1, '#ffffff'); px(9, 4 + yOff, 1, 1, '#ffffff');
            }

            // 3. 胴体・服・腕
            const bodyH = isKid ? 4 : 5;
            px(4, 7 + yOff, 8, bodyH, sp.body);
            px(3, 7 + yOff, 1, bodyH, K); px(12, 7 + yOff, 1, bodyH, K);
            px(5, 8 + yOff, 6, 1, sp.trim); // ベルト／襟ライン
            if (sp.style === 'priestess' || sp.style === 'woman' || sp.style === 'innkeeper' || sp.style === 'chef') {
                px(4, 9 + yOff, 8, 3, sp.body);
                px(6, 9 + yOff, 4, 3, sp.trim); // エプロン／法衣中央装飾
            }
            // 両手（歩行に合わせて前後に揺れる）
            const armL = frame === 1 ? 9 : 8;
            const armR = frame === 1 ? 8 : 9;
            px(3, armL + yOff, 1, 2, sp.skin);
            px(12, armR + yOff, 1, 2, sp.skin);

            // 4. 持ち物（職業の識別度UP!）
            if (sp.style === 'hero') {
                // 背中の剣の柄 / 盾の縁
                px(12, 7 + yOff, 2, 4, '#cbd5e1'); px(13, 8 + yOff, 1, 2, '#3b82f6');
            } else if (sp.style === 'soldier') {
                // 銀の槍！
                px(13, 2 + yOff, 1, 11, '#78350f'); px(13, 1 + yOff, 1, 3, '#f8fafc');
            } else if (sp.style === 'priestess' || sp.style === 'elder') {
                px(13, 4 + yOff, 1, 9, '#b45309');
                if (sp.style === 'priestess') px(13, 3 + yOff, 2, 2, '#7dd3fc');
            } else if (sp.style === 'king') {
                px(13, 5 + yOff, 1, 7, '#fde047'); px(13, 4 + yOff, 2, 2, '#ef4444');
            }

            // 5. 脚＆ブーツ（2コマ歩行アニメ！）
            const legY = 7 + bodyH + yOff;
            if (legY < 15) {
                if (frame === 0) {
                    px(5, legY, 2, 2, sp.pants); px(9, legY, 2, 2, sp.pants);
                    px(5, Math.min(14, legY + 1), 2, 1, sp.boots); px(9, Math.min(14, legY + 1), 2, 1, sp.boots);
                } else {
                    px(4, legY, 2, 2, sp.pants); px(10, legY, 2, 1, sp.pants);
                    px(4, Math.min(14, legY + 1), 2, 1, sp.boots); px(10, legY, 2, 1, sp.boots);
                }
            }
        });
    }

    function getCharSprite(typeKey, dir, frame) {
        const key = `${typeKey}_${dir}_${frame}`;
        if (!charCache[key]) charCache[key] = buildCharSprite(typeKey, dir, frame);
        return charCache[key];
    }

    // 建物ごとの屋根色判定（王都アルカディアの屋根をカラフル＆一目でわかるように！）
    function resolveRoofKey(map, x, y) {
        if (map.id === 'arcadia_town') {
            if (y <= 7) return x < 16 ? 'roof_blue' : 'roof_red';
            if (y <= 13) return x < 16 ? 'roof_green' : 'roof_church';
            return 'roof_brown';
        }
        if (map.id === 'porto_town') {
            if (y <= 6) return x < 15 ? 'roof_blue' : 'roof_red';
            if (y <= 12) return x < 15 ? 'roof_green' : 'roof_church';
            return 'roof_brown';
        }
        if (map.id === 'sahara_town') return 'roof_desert';
        if (map.id === 'frost_village') return 'roof_snow';
        if (map.id === 'ruins_camp') return 'roof_blue';
        if (map.id === 'vulcan_village') return 'roof_vulcan';
        return 'roof_red';
    }

    function drawPixelTile(ctx, ch, map, x, y, tileSize, frameCount) {
        const px = x * tileSize, py = y * tileSize;
        ctx.imageSmoothingEnabled = false;
        const isTown = (map.id === 'arcadia_town' || map.id === 'porto_town' || map.id === 'sahara_town' || map.id === 'frost_village' || map.id === 'ruins_camp' || map.id === 'vulcan_village');
        const isVulcan = (map.id.startsWith('field_ch6') || map.id === 'vulcan_village' || map.id.startsWith('vulcan_inn') || map.id.startsWith('vulcan_eatery') || map.id.startsWith('vulcan_shop') || map.id.startsWith('vulcan_church') || map.id === 'vulcan_forge');
        const isVulcanEx = map.id.startsWith('vulcan_ex_');
        const isLavaCave = map.id.startsWith('lava_cave');
        const isAbyssEx = map.id.startsWith('abyss_ex_');
        const isKinokoVault = map.id === 'fountain_abyss_vault';
        const isDemonCastle = map.id.startsWith('demon_castle') || map.id.startsWith('field_ch7');
        const isSnow = (map.id.startsWith('field_ch4') || map.id === 'frost_village');
        const isIceCastle = map.id.startsWith('frost_castle');
        const isFrostEx = map.id.startsWith('frost_ex_');
        const isRuins = (map.id.startsWith('field_ch5') || map.id === 'ruins_camp');
        const isAstralEx = map.id.startsWith('astral_ex_');
        const isTower = map.id.startsWith('stardust_tower');
        const isCastle = map.id.startsWith('arcadia_castle');
        const isBalcony = map.id === 'arcadia_castle_balcony';
        const isChurch = map.id.endsWith('_church');
        const isTemple = map.id.startsWith('sunken_temple');
        const isDesert = (map.id.startsWith('field_ch3') || map.id === 'sahara_town');
        const isPyramid = map.id.startsWith('pyramid_');
        const isDesertEx = map.id.startsWith('desert_ex_');
        const isIndoor = !isTown && !map.id.startsWith('field_') && !map.id.startsWith('cave_') && !isTemple && !isPyramid && !isDesertEx && !isIceCastle && !isFrostEx && !isAstralEx && !isVulcanEx && !isAbyssEx && !isKinokoVault && !isTower && !isLavaCave && !map.id.startsWith('demon_castle') && !map.id.endsWith('_well') && !map.id.endsWith('_cellar');

        const isDungeon = map.id.startsWith('cave_') || isTemple || isPyramid || isDesertEx || isIceCastle || isFrostEx || isAstralEx || isVulcanEx || isAbyssEx || isKinokoVault || isTower || isLavaCave || map.id.startsWith('demon_castle') || map.id.endsWith('_well') || map.id.endsWith('_cellar');
        const dungeonFloor = isTemple ? BASE_TILES.temple_floor : (isDesertEx ? BASE_TILES.desert_ex_floor : (isPyramid ? BASE_TILES.pyramid_floor : (isFrostEx ? BASE_TILES.frost_palace_floor : (isIceCastle ? BASE_TILES.ice_floor : (isAstralEx ? BASE_TILES.astral_ex_floor : (isTower ? BASE_TILES.ruins_floor : (isVulcanEx ? BASE_TILES.vulcan_ex_floor : (isLavaCave ? BASE_TILES.lava_floor : (isKinokoVault ? BASE_TILES.kinoko_floor : (isAbyssEx ? BASE_TILES.abyss_ex_floor : (map.id.startsWith('demon_castle') ? BASE_TILES.demon_floor : (isCastle ? BASE_TILES.marble : BASE_TILES.cave_floor))))))))))));

        const isField = map.id.startsWith('field_');
        const outdoorGround = isDesert ? (((x + y) % 2 === 0) ? BASE_TILES.sand0 : BASE_TILES.sand1)
            : (isSnow ? (((x + y) % 2 === 0) ? BASE_TILES.snow0 : BASE_TILES.snow1)
            : (map.id.startsWith('field_ch7') ? BASE_TILES.demon_floor : (isVulcan ? BASE_TILES.volcano_ground : (isRuins ? BASE_TILES.ruins_ground : (((x + y) % 2 === 0) ? BASE_TILES.grass0 : BASE_TILES.grass1)))));

        // 1. 下地床
        let baseImg = null;
        if (ch === 'i') {
            baseImg = BASE_TILES.ice_slide;
        } else if (ch === 'o') {
            baseImg = isField ? outdoorGround : dungeonFloor;
        } else if (isField && (ch === 'V' || ch === 'A' || ch === 'N')) {
            baseImg = outdoorGround;
        } else if (isDungeon && (ch === 'P' || ch === 'V' || ch === 'F' || ch === 'A')) {
            baseImg = dungeonFloor;
        } else if (ch === '.' || ch === '#' || ch === 'F' || ch === 'P' || ch === 'I' || ch === '^') {
            if (isBalcony) baseImg = BASE_TILES.marble;
            else if (isDesert) baseImg = ((x + y) % 2 === 0) ? BASE_TILES.sand0 : BASE_TILES.sand1;
            else if (isSnow) baseImg = ((x + y) % 2 === 0) ? BASE_TILES.snow0 : BASE_TILES.snow1;
            else if (map.id.startsWith('field_ch7')) baseImg = BASE_TILES.demon_floor;
            else if (isVulcan) baseImg = BASE_TILES.volcano_ground;
            else if (isRuins) baseImg = BASE_TILES.ruins_ground;
            else baseImg = ((x + y) % 2 === 0) ? BASE_TILES.grass0 : BASE_TILES.grass1;
        } else if (ch === ',' || ch === 'O') {
            baseImg = (isTown || isDesert) ? BASE_TILES.road : BASE_TILES.dirt;
        } else if (ch === 'Q') {
            if (isLavaCave || map.id.startsWith('demon_castle') || (map.id === 'field_ch6' && x > 10) || map.id === 'field_ch6_east' || map.id === 'vulcan_village' || isVulcanEx) baseImg = BASE_TILES.lava_bridge;
            else baseImg = (map.id === 'porto_town' || map.id === 'field_ch1_south' || map.id === 'field_ch3' || map.id === 'field_ch4' || map.id === 'field_ch5' || map.id === 'field_ch6' || map.id === 'field_ch7') ? BASE_TILES.wood_pier : BASE_TILES.bridge;
        } else if (ch === 'Z') {
            baseImg = BASE_TILES.sail_ship;
        } else if (ch === '_' || ch === 'B' || ch === 'K' || ch === 'T' || ch === 'L' || ch === 'C' || ch === 'H' || ch === 'E' || ch === 'M' || ch === 'V' || ch === 'J') {
            baseImg = (isCastle || isChurch) ? BASE_TILES.marble : BASE_TILES.wood_floor;
        } else if (ch === '=' || ch === 'A') {
            if (map.id === 'arcadia_castle_throne' && x >= 7 && x <= 9 && y >= 2 && y <= 10) baseImg = BASE_TILES.carpet;
            else if (map.id === 'arcadia_castle_hall' && ((x >= 9 && x <= 11 && y >= 2 && y <= 13) || (y === 7 && x >= 1 && x <= 19))) baseImg = BASE_TILES.carpet;
            else if (isChurch && x === 6 && y >= 2 && y <= 8) baseImg = BASE_TILES.carpet;
            else if (map.id.startsWith('demon_castle')) baseImg = BASE_TILES.demon_carpet;
            else baseImg = BASE_TILES.marble;
        } else if (ch === ':' || ch === 'S' || ch === 'U' || ch === 'G' || ch === 'N') {
            baseImg = dungeonFloor;
        } else if (ch === '~') {
            if (isKinokoVault) baseImg = (Math.floor(frameCount / 18) % 2 === 0) ? BASE_TILES.kinoko_chasm0 : BASE_TILES.kinoko_chasm1;
            else if (isAbyssEx) baseImg = (Math.floor(frameCount / 18) % 2 === 0) ? BASE_TILES.abyss_rift0 : BASE_TILES.abyss_rift1;
            else if (isVulcanEx) baseImg = (Math.floor(frameCount / 16) % 2 === 0) ? BASE_TILES.forge_lava0 : BASE_TILES.forge_lava1;
            else if (isAstralEx) baseImg = (Math.floor(frameCount / 20) % 2 === 0) ? BASE_TILES.cosmic_void0 : BASE_TILES.cosmic_void1;
            else if (isFrostEx) baseImg = (Math.floor(frameCount / 22) % 2 === 0) ? BASE_TILES.frost_chasm0 : BASE_TILES.frost_chasm1;
            else if (isDesertEx) baseImg = (Math.floor(frameCount / 18) % 2 === 0) ? BASE_TILES.quicksand0 : BASE_TILES.quicksand1;
            else if (map.id.startsWith('demon_castle')) baseImg = (Math.floor(frameCount / 20) % 2 === 0) ? BASE_TILES.abyss_void0 : BASE_TILES.abyss_void1;
            else if (isLavaCave || map.id === 'vulcan_village' || (map.id === 'field_ch6' && x >= 9) || map.id === 'field_ch6_east') baseImg = (Math.floor(frameCount / 18) % 2 === 0) ? BASE_TILES.lava0 : BASE_TILES.lava1;
            else baseImg = isBalcony ? BASE_TILES.sky : ((Math.floor(frameCount / 22) % 2 === 0) ? BASE_TILES.water0 : BASE_TILES.water1);
        } else if (ch === 'X') {
            if (isTemple) baseImg = BASE_TILES.temple_wall;
            else if (isDesertEx || map.id === 'field_ch3_south') baseImg = BASE_TILES.desert_ex_wall;
            else if (isPyramid) baseImg = BASE_TILES.pyramid_wall;
            else if (isFrostEx || map.id === 'field_ch4_north') baseImg = BASE_TILES.frost_palace_wall;
            else if (isIceCastle) baseImg = BASE_TILES.ice_wall;
            else if (isKinokoVault) baseImg = BASE_TILES.kinoko_wall;
            else if (isAbyssEx || map.id === 'field_ch7_east') baseImg = BASE_TILES.abyss_ex_wall;
            else if (isVulcanEx || map.id === 'field_ch6_east') baseImg = BASE_TILES.vulcan_ex_wall;
            else if (isAstralEx || map.id === 'field_ch5_east') baseImg = BASE_TILES.astral_ex_wall;
            else if (isTower) baseImg = BASE_TILES.ruins_wall;
            else if (isDemonCastle) baseImg = BASE_TILES.demon_wall;
            else if (isLavaCave || isVulcan) baseImg = BASE_TILES.lava_wall;
            else baseImg = BASE_TILES.cave_wall;
        } else if (ch === 'R') {
            baseImg = BASE_TILES[resolveRoofKey(map, x, y)];
        } else if (ch === 'W') {
            if (isCastle || (map.id === 'arcadia_town' && y <= 1)) baseImg = BASE_TILES.wall_castle;
            else if (isIndoor) baseImg = map.id.startsWith('sahara_') ? BASE_TILES.wall_desert : (map.id.startsWith('vulcan_') ? BASE_TILES.wall_vulcan : BASE_TILES.wall_indoor);
            else if (isDemonCastle) baseImg = BASE_TILES.demon_wall;
            else if (isVulcan) baseImg = BASE_TILES.wall_vulcan;
            else if (isDesert) baseImg = (x % 2 === 1) ? BASE_TILES.wall_desert_win : BASE_TILES.wall_desert;
            else baseImg = ((x % 2 === 1) && y !== 6 && y !== 12 && y !== 18) ? BASE_TILES.wall_town_win : BASE_TILES.wall_town;
        } else if (ch === 'D') {
            if (map.id === 'arcadia_town' && y <= 1) baseImg = BASE_TILES.door_castle;
            else if (map.id.startsWith('field_') && ((map.id === 'field_ch1' && x > 18) || (map.id === 'field_ch2' && x > 18) || (map.id === 'field_ch3' && x < 10) || map.id === 'field_ch3_south' || (map.id === 'field_ch4' && x < 10) || map.id === 'field_ch4_north' || (map.id === 'field_ch5' && x > 18) || map.id === 'field_ch5_east' || (map.id === 'field_ch6' && x > 18) || map.id === 'field_ch6_east' || map.id.startsWith('field_ch7'))) baseImg = BASE_TILES.door_castle;
            else baseImg = BASE_TILES.door_town;
        }

        if (baseImg) ctx.drawImage(baseImg, px, py, tileSize, tileSize);

        // 2. 上乗せオブジェクト
        let overImg = null;
        if (ch === '#') overImg = isDesert ? BASE_TILES.palm_tree : (isSnow ? BASE_TILES.snow_tree : BASE_TILES.tree);
        else if (ch === '^') overImg = isDesert ? BASE_TILES.cactus_tile : BASE_TILES.mountain;
        else if (ch === 'F') overImg = BASE_TILES.flower;
        else if (ch === 'I') overImg = BASE_TILES.well;
        else if (ch === 'P') overImg = BASE_TILES.sign;
        else if (ch === 'O') overImg = (Math.floor(frameCount / 14) % 2 === 0) ? BASE_TILES.fountain0 : BASE_TILES.fountain1;
        else if (ch === 'o') overImg = (Math.floor(frameCount / 16) % 2 === 0) ? BASE_TILES.heal_spring0 : BASE_TILES.heal_spring1;
        else if (ch === 'M') overImg = BASE_TILES.weapon_rack;
        else if (ch === 'V') overImg = BASE_TILES.armor_statue;
        else if (ch === 'J') overImg = BASE_TILES.balcony_rail;
        else if (ch === 'N') overImg = isTower ? BASE_TILES.rune_pillar : BASE_TILES.bell_pillar;
        else if (ch === 'E') overImg = BASE_TILES.exit_mat;
        else if (ch === 'S') overImg = BASE_TILES.stairs_down;
        else if (ch === 'U') overImg = BASE_TILES.stairs_up;
        else if (ch === 'B') overImg = BASE_TILES.bed;
        else if (ch === 'K') overImg = BASE_TILES.bookshelf;
        else if (ch === 'T') overImg = BASE_TILES.dresser;
        else if (ch === 'L') overImg = (Math.floor(frameCount / 10) % 2 === 0) ? BASE_TILES.fireplace0 : BASE_TILES.fireplace1;
        else if (ch === 'C') overImg = BASE_TILES.counter;
        else if (ch === 'H') overImg = BASE_TILES.table;
        else if (ch === 'A') overImg = (isCastle || map.id.startsWith('demon_castle')) ? BASE_TILES.throne : BASE_TILES.altar;
        else if (ch === 'G') overImg = BASE_TILES.sealed_door;

        if (overImg) ctx.drawImage(overImg, px, py, tileSize, tileSize);
    }

    function drawPixelObject(ctx, kind, px, py, tileSize, extraPulse) {
        ctx.imageSmoothingEnabled = false;
        const img = BASE_TILES[kind];
        if (img) ctx.drawImage(img, px, py, tileSize, tileSize);
        if (kind === 'push_pot' && extraPulse) {
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(px + tileSize * 0.62, py + tileSize * 0.42, 4, 4);
        }
    }

    function drawPixelChar(ctx, typeKey, dir, frame, px, py, tileSize) {
        ctx.imageSmoothingEnabled = false;
        const img = getCharSprite(typeKey, dir || 'down', frame ? 1 : 0);
        // 少し縦に大きく見せて存在感UP（足元をタイル下端に合わせる）
        const sz = Math.round(tileSize * 1.08);
        const ox = Math.round((tileSize - sz) * 0.5);
        const oy = Math.round(tileSize - sz - 2);
        ctx.drawImage(img, px + ox, py + oy, sz, sz);
    }

    window.DQ_PIXEL = {
        drawPixelTile,
        drawPixelObject,
        drawPixelChar,
        BASE_TILES
    };
})();
