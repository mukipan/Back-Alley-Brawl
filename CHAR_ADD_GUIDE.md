# 新キャラ追加ガイド（1キャラ＝1ファイル アドオン基盤）

既存34キャラ・本体コードを改修せず、`js/chars/` に1ファイル追加＋`index.html` に1行追記するだけで全モードへ自動連携されます。

## 1. 追加手順とファイル配置
1. `js/chars/_template.js` を `js/chars/<キャラID>.js` にコピーして編集（`_template.js` 自体は読み込まない）。
2. `index.html` 末尾の `js/main.js` 直前に `<script src="js/chars/<キャラID>.js"></script>` を1行追加。
※ ローカル直開き（`file://`）でのCORSエラー防止のため **ES Modules（`import` / `export`）は使用禁止**。すべて `window.BABCharRegistry.register(def)` で登録します。

## 2. `BABCharRegistry.register(def)` プロパティ仕様
### 基本情報・ステータス
- `id` *(必須)*: 一意の英数字ID（例: `'blaze'`。既存34キャラIDと重複不可）
- `name` *(必須)*: 表示名 / `title`: 二つ名（例: `'🔥 炎拳'`） / `summary`: 技表用の特徴説明文
- `type`: `'striker'`(近接) | `'weapon'`(武器) | `'tricky'`(トリッキー) | `'boss'`(ボス) ※日本語名も可
- `unlockedByDefault`: `true`(初期解放・既定) | `false`(解放暗号等で解放。練習モードは常時使用可)
- `color` / `subColor`: メイン色・サブ色（HEX。盾色・カード色・未実装時の標準描画に自動反映）
- `stats`: `{ hp: 1050, atk: 1.05, speed: 6.4, mtr: 1.0, jumpVy: -17.2, hpStep: 70, atkStep: 7, mtrStep: 8, isGiant: false }`

### 技・コンボ定義（`moves`）— 技表・操作ボタン・練習チェックリスト（✓）へ自動反映
対象キー: `light`(弱), `heavy`(強), `special`(崩), `lowHeavy`(↓＋強), `fwdHeavy`(→＋強), `super`(超必殺)
※任意で派生キー `light2`, `light3`, `comboHeavy`, `lowLight`, `airLight`, `airHeavy`, `wakeupAtk` も上書き可。
各技オブジェクトの項目:
- `name`: 技名 / `cmd`: コマンド表記（省略時は標準表記）
- `attr`（または `hitLevel`）: `'high'`(上段) | `'mid'`(中段) | `'low'`(下段) | `'break'`(崩し) | `'super'`(超必殺)
- `damage`: 基礎威力 / `knockdown`: ダウン有無(`boolean`) / `suppressMeleeHit`: `true`で本体打撃判定を無効化（純飛び道具用）
- 当たり判定: `range`(横リーチpx), `hitY`(縦判定高さpx・省略時自動), `lungeSpeed`(踏み込み速度)
- フレーム情報: `startup`(発生F), `active`(持続F), `recovery`(硬直F), `hitstun`(ヒット硬直F), `pushback`(ノックバック)

### 2D描画フック（すべて任意・未指定時は安全なフォールバック描画）
- `drawBody(ctx, fighter, state)`: 衣装・体格・小物描画。`state.pose` で状態参照、`state.drawFace(ctx, { x, y, scale })` で顔接続。
- `drawFace(ctx, headInfo, faceState, fighter)`: 本体頭部・HP横ポートレート・タイトル・超必殺カットイン共通の**単一顔描画（二重描画禁止）**。
  `faceState` は `'normal' | 'attack' | 'special' | 'guard' | 'hit' | 'heavyHit' | 'down' | 'ko' | 'win'`。
- `drawEffect(ctx, effect, fighter)`: `spawnEffect` / `spawnProjectile` で生成した飛び道具・召喚・演出の描画。

### バトルロジックフック（すべて任意・状態保存はラウンド毎に自動初期化される `fighter.customState` を使用）
- `onAttack(fighter, opponent, moveKey, battleCtx)`: 技発火時（飛び道具・召喚・特殊演出など）
- `onHit(fighter, opponent, damage, battleCtx)`: 攻撃ヒット・ガードクラッシュ成功時
- `onDamaged(fighter, damage, battleCtx)`: 被ダメージ時（AIKIの目の腫れ等の被弾蓄積パッシブ用）
- `onUpdate(fighter, dt, battleCtx)`: 毎フレーム更新（`dt = 1/60`、固有ゲージや常時オーラ更新用）

## 3. 座標基準と左右反転・単一描画ルール
- **地面基準Y**: `drawBody` 内はファイター足元原点のローカル座標（**`y = 0` が地面接地**、頭方向はマイナスで身長目安 `-155〜-175`）。ワールド座標の地面は `GROUND_Y = 456`（ステージ横幅 `STAGE_LEFT = 65` 〜 `STAGE_RIGHT = 835`）。
- **左右反転ルール**: 本体・ポートレート・エフェクトとも呼び出し側で `ctx.scale(facing, 1)` 済みのため、**常に `+X`＝前向き（相手方向）、`-X`＝背中側**として描画してください（フック内での自前反転は不要）。
- **頭部座標（`headInfo`）**: `drawFace` は首付け根（顎下付近）を `(0, 0)` に `translate/scale` 済みで呼ばれます。
  - `headX` = `0`（顔中心X）, `headY` = `-26`（顔中心Y、頭頂目安 `-50`）
  - `headRx` = 横半径（標準 `19`）, `headRy` = 縦半径（標準 `23`）※定義直下の `headRx` / `headRy` で調整可。
- **顔パーツの二重描画禁止**: 目・鼻・口は必ず `drawFace` 内の1箇所のみで描き、`drawBody` 側で直接目口を重ね描きしないでください（`state.drawFace` も1フレーム1回ガード付き）。

## 4. 使える共通ヘルパー一覧
### 描画ヘルパー（`const H = window.BABCharRegistry.helpers;`）
- `H.cGrad(ctx, key, 'linear' | 'radial', coords, [[offset, color], ...])`: キャッシュ付き高速グラデーション生成
- `H.solveIK(x1, y1, x2, y2, len1, len2, bendDir, 'arm' | 'leg')`: 2関節IK計算（`{ jx, jy }` を返す）
- `H.drawRoundedLimb(ctx, x1, y1, x2, y2, r1, r2, fill, stroke)`: 丸みのある腕・脚セグメント描画
- `H.drawSweatDrop(ctx, x, y, scale)` / `H.hexToRgba(hex, alpha)`: 汗エフェクト描画 / HEX→RGBA変換

### バトルヘルパー（各フック引数の `battleCtx`）
- `battleCtx.spawnProjectile({ kind, delayFrames, x, y, speed, vy, gravity, radius, hitHeight, damage, hitLevel, isGuardBreak, causesKnockdown, onHit })`: 当たり判定付き飛び道具を生成
- `battleCtx.spawnEffect({ kind, x, y, vx, vy, life, facing, color, data, onUpdate })`: 召喚・視覚エフェクトを生成
- `battleCtx.restrainOpponent(target, frames, label)` / `battleCtx.heal(target, amount)`: 相手拘束（無敵・師長考慮） / HP回復
- `battleCtx.spawnCallout(text, x, y, color)` / `battleCtx.spawnHitSparks(x, y, color, count)` / `battleCtx.spawnImpactRing(...)`
- `battleCtx.pushParticle({ x, y, vx, vy, color, size, life })` / `battleCtx.shakeScreen(frames, mag)` / `battleCtx.flashScreen(color, frames)`
