'use strict';
/**
 * BACK ALLEY BRAWL 2D — Phase 3: 試合前掛け合い ＆ 勝利セリフエンジン (js/banter.js)
 * - 特定マッチ限定の専用掛け合い（15組以上＋病院スタッフ同士の身内掛け合い）
 * - 全43キャラ対応の個性別 試合前セリフ＆勝利セリフ
 * - Canvas上へのスタイリッシュな非ブロッキング掛け合い吹き出し描画（操作を止めない設計）
 */
(function (root) {
    const HOSPITAL_STAFF_IDS = new Set([
        'incho', 'matron', 'sayuri', 'stretcher', 'roentgen', 'drskull', 'aiki'
    ]);

    // 特定マッチ限定の専用掛け合い（順不同で自動マッチング）
    const SPECIAL_MATCHUP_BANTER = [
        {
            a: 'ryuji', b: 'takeshi',
            lineA: 'たけし…今夜の路地裏、決着をつけようぜ！',
            lineB: '上等だ龍！俺の拳が先に沈めるぜ！'
        },
        {
            a: 'chronos', b: 'cinemanoir',
            lineA: '時を止める私に、フィルムの逆再生が通じるかな？',
            lineB: '止めた刻すら、2秒前に巻き戻してお目にかける。'
        },
        {
            a: 'bitbraver', b: 'error98',
            lineA: 'バグの気配…！この世界のシステム異常は僕が討つ！',
            lineB: '[!] 勇者.exe は応答していません。強制終了します。'
        },
        {
            a: 'mofumofu', b: 'kouramaru',
            lineA: 'わぁ♪ 固そうな甲羅だね〜！（…中、見せて？）',
            lineB: 'お前の背中の方がヤバいだろ！俺の殻は絶対に割らせん！'
        },
        {
            a: 'hellshred', b: 'aiki',
            lineA: '爆音LIVEの始まりだ！電話なんか切って拳を上げろ!!',
            lineB: 'ちょっと待って、今サウナの店長から着信が…うるさいな！'
        },
        {
            a: 'kurogane', b: 'musashi',
            lineA: '機密兵器『零式』か…現場の火力で叩き潰してやる！',
            lineB: '銃弾も戦車砲も、我が二刀の次元斬の前では無力。'
        },
        {
            a: 'azazel', b: 'father',
            lineA: '黙示録の使徒よ…神も悪魔も、終末の審判に跪け。',
            lineB: '堕天の翼よ。我が背後の悪魔と天上の神が裁きを下す！'
        },
        {
            a: 'maou', b: 'ryuji',
            lineA: 'よくぞ辿り着いたな小僧…路地裏ごと灰にしてくれる！',
            lineB: '魔王だろうが関係ねぇ！俺のデニムと拳は燃え尽きねぇぜ！'
        },
        {
            a: 'dragon', b: 'maou',
            lineA: 'グォォォッ!! 魔王の玉座、古龍の紅蓮で焼き尽くす！',
            lineB: '面白い…翼ある獣よ、我が黒雷で地に叩き落としてやる！'
        },
        {
            a: 'totonoi', b: 'aiki',
            lineA: 'おうAIKI！今日は極上のロウリュでととのわせてやるぜ！',
            lineB: 'いや、うちのサウナ店長の方が熱いんで呼びますね（ポチッ）'
        },
        {
            a: 'gallo', b: 'gigapump',
            lineA: 'コケッ!! 200kgスクワットの前じゃお前の筋肉もヒヨコだぜ！',
            lineB: 'フハハ！殴られるほど俺のパンプは巨大化するぞ鶏野郎！'
        },
        {
            a: 'sayuri', b: 'matron',
            lineA: '師長！今日の夜勤シフト、さすがに無茶すぎます!!',
            lineB: '口答えはインシデント扱いよ。絶対指導で叩き直してあげる！'
        },
        {
            a: 'gensan', b: 'bacteria',
            lineA: '衛生管理は命だ！激辛ラー油と強火の中華鍋で完全除菌してやる！',
            lineB: 'ギチギチ…高温耐性株へ変異開始…コロニー増殖…！'
        },
        {
            a: 'locker404', b: 'hanako',
            lineA: '…404番ロッカー、空きアリ。怪異同士、中へ入ルカ？',
            lineB: 'ウフフ…呪いのテレビと包丁、ロッカーごと祟ってあげる…'
        },
        {
            a: 'incho', b: 'slotjack',
            lineA: 'フハハ！そのスロット機ごと現金一括で買い取ってやろう！',
            lineB: 'ガチャン！777揃えば院長の資産も全額ジャックポットだぜ！'
        }
    ];

    // キャラ固有の汎用イントロセリフ
    const CHAR_INTRO_LINES = {
        ryuji: '路地裏のプライド、見せてやるぜ！',
        takeshi: 'ガードの上からブチ抜いてやるよ！',
        aiki: 'あ、もしもし？今からちょっと喧嘩するんで折り返します。',
        sayuri: 'お注射の時間ですよ？暴れると痛くしますからね♪',
        hanako: '……うしろ、気をつけてね……？',
        keita: '今日の本命は俺だ！万馬券クラスの蹴り、食らいな！',
        ume: '最近の若いもんは軟弱じゃのう…杖でシメてやろうか！',
        tyrant: 'キェェェ…鮮魚ノ如ク、暴レテヤル…！',
        gallo: 'コケコッコー!! 筋肉とバーベルは裏切らねぇぜ！',
        incho: 'フハハ！札束の重み、その顔面に刻み込んでやろう！',
        gensan: 'へいお待ち！地獄の激辛中華鍋、味わってきな！',
        baby: 'バブゥッ!!（錆びた包丁をガチャガチャ鳴らしている）',
        kraken: 'ゴボボ…ドラム缶の暗がりへ引きずり込んでやる…！',
        drskull: 'カカカッ！解剖学の実習台になってもらおうか！',
        totonoi: 'さぁ、極上の熱波と水風呂でととのう時間だぜ！',
        stretcher: 'ピーポー…救急搬送開始。画面端まで直行だ。',
        bacteria: 'ジュルル…感染拡大…全システムを侵食スル…',
        roentgen: '動かないでください。骨格まで透視して差し上げます。',
        traffic: '信号ルール厳守！赤信号で動いたら即・罰金雷撃だ！',
        slotjack: 'ジャラジャラ〜！今夜の運試し、リールを回せ!!',
        pulserobo: '除細動システム起動。360ジュール、充電完了。',
        phantom: '……姿が消えた時、お前の敗北は決まる……',
        doppel: '僕と影、2人分の時間差攻撃を見切れるかな？',
        gigapump: 'さぁ殴ってこい！ダメージが俺の筋肉を巨大化させる！',
        dragon: 'グォォォッ!! 空を制する古龍の業火を味わえ！',
        chronos: 'チクタク…お前の時間はここで終わりだ。',
        vending: 'ガコンッ！つめた〜い氷結か、あったか〜い火傷か選べ！',
        maou: 'フハハハ！我が前に立つ愚か者よ、奈落へ沈め！',
        venus: '濃硫酸の嵐と惑星重力に耐えられるかしら？',
        abyss: 'すべての光も拳も、事象の地平線へ飲み込まれよ。',
        helios: '6000℃の太陽フレアの前で、燃え尽きるがいい！',
        locker404: 'ガタッ…404番ロッカー開扉…覗クナ…',
        azazel: '終末の審判を下す。堕天の翼から逃れる術はない。',
        kurogane: '整列ッ！戦場の現実ってやつを叩き込んでやる！',
        bitbraver: 'ぼうけんの はじまりだ！ レベルをあげて うちたおす！',
        hellshred: 'ボリュームMAX!! 地獄のギターリフで吹き飛べ!!',
        error98: '[!] ERROR_98.EXE 起動。システムを強制終了します。',
        cinemanoir: 'さぁ、カメラを回そうか。名場面の幕開けだ。',
        mofumofu: 'みんな〜♪ モフモフ様だよ！（※背中のチャックは見ないでね）',
        kouramaru: '鉄壁の甲羅に死角なし！……ぜ、絶対に割るなよ!?',
        musashi: '機密プロトコル『零式』起動。一閃にて断つ。',
        father: '祈るがいい。神の聖光と悪魔の黒爪が同時に降り注ぐ。',
        matron: 'あら、ずいぶん元気ね？師長の絶対指導、受けてみなさい！',
        smiledummy: 'にこにこ♪ いっぱい練習してね！'
    };

    // キャラ固有の勝利セリフ
    const CHAR_VICTORY_LINES = {
        ryuji: '「へっ、これが路地裏の流儀だ。またいつでも相手してやるぜ！」',
        takeshi: '「ガードが甘ぇんだよ！ジムで出直してきな！」',
        aiki: '「お疲れっしたー！あ、はい店長、今終わりました！」',
        sayuri: '「はい、お大事にどうぞ♪ 次の検診も待ってますね！」',
        hanako: '「……まだ終わらないよ……次も、呼ぶからね……」',
        keita: '「大穴的中ッ!! さぁ、祝勝会は焼肉だぜ！」',
        ume: '「ほっほっほ、まだまだ若いもんには負けんよ！」',
        tyrant: '「ビチビチッ…新鮮ナ勝利ダ…！」',
        gallo: '「コケッ!! 明日もスクワット1000回だぜ!!」',
        incho: '「フハハハ！治療費は1000万円、現金一括で頼むぞ！」',
        gensan: '「お粗末さま！熱いうちに食うのが一番だろ？」',
        baby: '「バブッ!!（満足げにおしゃぶりをくわえ直した）」',
        kraken: '「ゴボボ…イカスミまみれにしてやったぜ…」',
        drskull: '「カカカッ！実に美しい骨格だったぞ！」',
        totonoi: '「どうだ、完全に『ととのった』だろ？最高だぜ！」',
        stretcher: '「搬送完了。安静にしておけ。」',
        bacteria: '「コロニー増殖完了…次ノ宿主ヲ探索中…」',
        roentgen: '「異常所見多数。しっかり休養してくださいね。」',
        traffic: '「違反切符を切っておいたぞ！安全運転を心がけろ！」',
        slotjack: '「777 JACKPOT!! 今日の引きは最高だぜ！」',
        pulserobo: '「対象ノ無力化ヲ確認。バイタル安定。」',
        phantom: '「……見えない恐怖に勝てる者などいない……」',
        doppel: '「拍手喝采！影との二重奏、楽しんでもらえたかい？」',
        gigapump: '「最高にパンプしたぜ!! プロテインをくれ!!」',
        dragon: '「グォォォッ!! 焦土の覇者はこの古龍なり！」',
        chronos: '「……そして時は動き出し、お前の敗北だけが残る。」',
        vending: '「ガコンッ！お買い上げありがとうございました！」',
        maou: '「フハハハ！塵芥め、魔王の足元にひれ伏せ！」',
        venus: '「美しさと重力の前では、誰も立っていられないのよ。」',
        abyss: '「すべては静寂の闇へ還った……」',
        helios: '「太陽に挑んだ勇気だけは褒めてやろう。」',
        locker404: '「ガチャン…404番ロッカー、施錠完了…」',
        azazel: '「審判は下った。これが終末の定めだ。」',
        kurogane: '「作戦完了！根性叩き直してやったぞ、休め！」',
        bitbraver: '「やったね！ けいけんち と ゴールド を てにいれた！」',
        hellshred: '「サンキュー路地裏!! アンコールはいつでも歓迎だぜ!!」',
        error98: '「対象データは正常に削除されました。[OK]」',
        cinemanoir: '「……そして、幕は下りた。実に見事な名演だったよ。」',
        mofumofu: '「えへへ♪ 応援ありがとね！（ジジジ…チャック閉めなきゃ）」',
        kouramaru: '「ふぅ…甲羅さえ無傷なら余裕だぜ！（※割れてたら見ないでくれ〜！）」',
        musashi: '「斬るべきものは斬った。プロトコル終了。」',
        father: '「神の慈悲と悪魔の裁き、しかと受け取ったか。」',
        matron: '「ふぅ…さて、次の病棟ラウンドへ行くわよ！」',
        smiledummy: '「にこにこ♪」'
    };

    const banterState = {
        active: false,
        timer: 0,
        maxTimer: 118,
        p1Id: null,
        p2Id: null,
        p1Name: '',
        p2Name: '',
        p1Line: '',
        p2Line: '',
        isSpecial: false
    };

    function resolveMatchupBanter(id1, id2) {
        if (!id1 || !id2) return null;
        if (id2 === 'smiledummy' || id1 === 'smiledummy') return null;

        // 1. 専用マッチアップ掛け合い
        for (let i = 0; i < SPECIAL_MATCHUP_BANTER.length; i++) {
            const m = SPECIAL_MATCHUP_BANTER[i];
            if (m.a === id1 && m.b === id2) {
                return { p1Line: m.lineA, p2Line: m.lineB, isSpecial: true };
            }
            if (m.a === id2 && m.b === id1) {
                return { p1Line: m.lineB, p2Line: m.lineA, isSpecial: true };
            }
        }

        // 2. 病院スタッフ同士の身内掛け合い
        if (id1 !== id2 && HOSPITAL_STAFF_IDS.has(id1) && HOSPITAL_STAFF_IDS.has(id2)) {
            const n1 = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[id1]) || id1;
            const n2 = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[id2]) || id2;
            return {
                p1Line: `${n2}さん、今は勤務中じゃ…いや、ここで決着をつけましょう！`,
                p2Line: `院内のルールは実力勝負よ、${n1}！申し送り前に片付けるわ！`,
                isSpecial: true
            };
        }

        // 3. 同キャラ対決
        if (id1 === id2) {
            return {
                p1Line: 'なんだと…俺の偽物か!? 本物の実力を見せてやる！',
                p2Line: 'フッ、偽物はお前の方だ。鏡合わせの決着といこうぜ！',
                isSpecial: true
            };
        }

        // 4. 汎用キャラ別イントロ掛け合い
        return {
            p1Line: CHAR_INTRO_LINES[id1] || 'さぁ、全力で来い！',
            p2Line: CHAR_INTRO_LINES[id2] || '容赦はしないぞ！',
            isSpecial: false
        };
    }

    function startPreMatchBanter(p1Id, p2Id) {
        const res = resolveMatchupBanter(p1Id, p2Id);
        if (!res) {
            clearPreMatchBanter();
            return;
        }
        banterState.active = true;
        banterState.maxTimer = res.isSpecial ? 132 : 108;
        banterState.timer = banterState.maxTimer;
        banterState.p1Id = p1Id;
        banterState.p2Id = p2Id;
        banterState.p1Name = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[p1Id]) || p1Id;
        banterState.p2Name = (typeof CHAR_DISPLAY_NAMES !== 'undefined' && CHAR_DISPLAY_NAMES[p2Id]) || p2Id;
        banterState.p1Line = res.p1Line;
        banterState.p2Line = res.p2Line;
        banterState.isSpecial = !!res.isSpecial;
    }

    function clearPreMatchBanter() {
        banterState.active = false;
        banterState.timer = 0;
    }

    function tickPreMatchBanter() {
        if (!banterState.active) return;
        banterState.timer--;
        if (banterState.timer <= 0) {
            banterState.active = false;
            banterState.timer = 0;
        }
    }

    function getVictoryQuote(winnerId, loserId) {
        if (!winnerId) return '';
        if (winnerId === 'kouramaru' && typeof player1 !== 'undefined' && player1 && player1.id === 'kouramaru' && player1.customState && player1.customState.shellBroken) {
            return '「か、勝ったけど…お願いだから早く甲羅を返してくれ〜!!（赤面）」';
        }
        if (winnerId === 'error98' && loserId === 'bitbraver') {
            return '「[!] 勇者データ.sav の破損を確認。ブルースクリーン完了。」';
        }
        if (winnerId === 'bitbraver' && loserId === 'error98') {
            return '「やった！ システムバグ『エラー98』を かんぜんに しゅうふくした！」';
        }
        if (winnerId === 'chronos' && loserId === 'cinemanoir') {
            return '「巻き戻しなど無駄だ。真の時の支配者は私だ。」';
        }
        if (winnerId === 'cinemanoir' && loserId === 'chronos') {
            return '「時を止めても、フィルムを焼き切れば物語は終わるのさ。THE END。」';
        }
        if (winnerId === 'mofumofu' && loserId === 'kouramaru') {
            return '「わぁ〜甲羅の中って人間だったんだね♪（※こっちの中身はヒミツだよ）」';
        }
        if (winnerId === 'kouramaru' && loserId === 'mofumofu') {
            return '「な、なんだあの背中のチャックは!? 俺のふんどしよりよっぽど危険だろ!!」';
        }
        return CHAR_VICTORY_LINES[winnerId] || '「勝負ありだ！またいつでも相手になってやるぜ！」';
    }

    // Canvasへ掛け合い吹き出しを描画（HUDの下・操作の邪魔にならない位置）
    function drawPreMatchBanter(ctx) {
        if (!banterState.active || banterState.timer <= 0) return;
        if (typeof gameState !== 'undefined' && gameState !== 'playing') return;
        const elapsed = banterState.maxTimer - banterState.timer;
        const fadeIn = Math.min(1, elapsed / 10);
        const fadeOut = banterState.timer < 16 ? (banterState.timer / 16) : 1;
        const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
        if (alpha <= 0.02) return;

        const vw = typeof V_WIDTH !== 'undefined' ? V_WIDTH : 900;
        ctx.save();
        ctx.globalAlpha = alpha;

        // 掛け合いカード描画ヘルパー
        const drawBubble = (x, y, w, h, speaker, line, borderCol, accentBg, isRight) => {
            ctx.save();
            ctx.fillStyle = 'rgba(9, 12, 22, 0.90)';
            ctx.strokeStyle = borderCol;
            ctx.lineWidth = banterState.isSpecial ? 2.4 : 1.8;
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, 10);
            ctx.fill();
            ctx.stroke();

            // 名前バッジ
            ctx.fillStyle = accentBg;
            const tagW = Math.min(w - 16, Math.max(82, speaker.length * 11 + 20));
            const tagX = isRight ? (x + w - tagW - 8) : (x + 8);
            ctx.beginPath();
            ctx.roundRect(tagX, y - 10, tagW, 18, 6);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.font = '900 10.5px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(speaker, tagX + tagW * 0.5, y - 1);

            // セリフ本文（長ければ自動2行折り返し）
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 12px "Noto Sans JP", sans-serif';
            ctx.textAlign = isRight ? 'right' : 'left';
            const textX = isRight ? (x + w - 12) : (x + 12);
            const maxChars = 25;
            if (line.length > maxChars) {
                const splitAt = Math.min(maxChars, Math.ceil(line.length * 0.54));
                const l1 = line.slice(0, splitAt);
                const l2 = line.slice(splitAt);
                ctx.fillText(l1, textX, y + 21, w - 24);
                ctx.fillText(l2, textX, y + 38, w - 24);
            } else {
                ctx.fillText(line, textX, y + 29, w - 24);
            }
            ctx.restore();
        };

        const boxW = 360;
        const boxH = 50;
        const topY = 98;
        const slideL = (1 - fadeIn) * -32;
        const slideR = (1 - fadeIn) * 32;

        // P1（左）は最初から表示、P2（右）は14フレーム遅れて返答する掛け合いテンポ！
        drawBubble(28 + slideL, topY, boxW, boxH, banterState.p1Name, banterState.p1Line, '#38bdf8', '#0284c7', false);

        if (elapsed >= 14) {
            const p2Fade = Math.min(1, (elapsed - 14) / 10);
            ctx.save();
            ctx.globalAlpha = alpha * p2Fade;
            drawBubble(vw - 28 - boxW + slideR * (1 - p2Fade), topY + 58, boxW, boxH, banterState.p2Name, banterState.p2Line, '#fb7185', '#be123c', true);
            ctx.restore();
        }

        if (banterState.isSpecial) {
            ctx.fillStyle = '#fde047';
            ctx.font = '900 10px "Black Ops One", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡ SPECIAL MATCHUP ⚡', vw * 0.5, topY - 4);
        }

        ctx.restore();
    }

    root.BABBanter = {
        startPreMatchBanter,
        clearPreMatchBanter,
        tickPreMatchBanter,
        drawPreMatchBanter,
        getVictoryQuote,
        resolveMatchupBanter
    };
    root.startPreMatchBanter = startPreMatchBanter;
    root.clearPreMatchBanter = clearPreMatchBanter;
    root.tickPreMatchBanter = tickPreMatchBanter;
    root.drawPreMatchBanter = drawPreMatchBanter;
    root.getVictoryQuote = getVictoryQuote;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
