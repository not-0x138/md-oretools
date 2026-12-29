import { createStandardHandTrapMemos } from "../domain/search";
import type { CheatSheetEntry } from "../domain/types";

const TEMPLATE_TIMESTAMP = "2026-12-29T00:00:00.000Z";

/**
 * Tier 1〜Tier 3 の環境上位テーマ（14テーマ）
 */
export const TOP_TIER_TEMPLATES: readonly CheatSheetEntry[] = [
  // --- Tier 1 ---
  {
    id: "tpl-sacred-beasts",
    themeName: "三幻魔",
    aliases: [
      "さんげんま",
      "ウリア",
      "ハモン",
      "ラビエル",
      "三幻魔の失楽園",
      "三幻魔解放",
    ],
    signatureCards: [
      "劫火の三幻魔－神炎皇ウリア",
      "罪禍の三幻魔－降雷皇ハモン",
      "無窮の三幻魔－幻魔皇ラビエル",
      "三幻魔の操世者",
      "三幻魔の殉教者",
      "三幻魔の失楽園",
      "三幻魔解放",
      "三幻魔合殺",
      "三幻魔の霹靂",
    ],
    tier: "tier1",
    deckType: "ミッド型",
    summonMethods: ["融合", "効果モンスター"],
    summary:
      "豊富なサーチから同名カード3枚と「三幻魔の失楽園」を揃え、ドローと混沌の三幻魔融合へ繋ぐテーマ。初動の「三幻魔解放」へのうららやドロールでのサーチ封鎖、失楽園への幽鬼うさぎが直撃する。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "三幻魔解放（最優先） / レベル10三幻魔のサーチ効果 / 三幻魔の失楽園のドロー",
          priority: "high",
        },
        "maxx-c": {
          target: "三幻魔の失楽園の特殊召喚効果・三幻魔合殺の融合発動時",
          priority: "medium",
        },
        fuwalos: {
          target:
            "デッキからの展開・EXからの融合連打時（ドロー数はやや控えめ）",
          priority: "low",
        },
        "imperm-veiler": {
          target: "三幻魔の操世者 / 場に着地した展開要員・制圧モンスター",
          priority: "high",
        },
        impulse: {
          target: "三幻魔の失楽園の特殊召喚 / 三幻魔合殺の融合召喚",
          priority: "high",
        },
        ogre: {
          target: "三幻魔の失楽園（最優先で破壊） / 条件達成用の場のカード",
          priority: "high",
        },
        belle: {
          target: "墓地からの蘇生・回収効果",
          priority: "medium",
        },
        nibiru: {
          target: "5回召喚到達しにくいため優先度低め",
          priority: "low",
        },
        droll: {
          target:
            "三幻魔解放や手札三幻魔の最初のサーチ後（連続サーチと失楽園ドローをまとめて封鎖）",
          priority: "high",
        },
      },
      [
        {
          id: "purge",
          label: "聖王の粉砕",
          target: "三幻魔解放や三幻魔のサーチ・失楽園のドロー効果を無効",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-ritual-of-light-and-darkness",
    themeName: "光と闇の儀式",
    aliases: [
      "ひかりとやみのぎしき",
      "カオスソルジャー",
      "ブラックカオス",
      "二つの心",
      "グリフォー",
    ],
    signatureCards: [
      "グリフォー",
      "超魔剣士ブラック・カオス",
      "混沌の魔王－スカル・デーモン",
      "黒き混沌の魔術師ブラック・カオス",
      "光と闇の戦士カオス・ソルジャー",
      "二つの心",
      "光と闇の儀式",
      "朽ちた祭儀要録",
    ],
    tier: "tier1",
    deckType: "ミッド型",
    summonMethods: ["儀式", "融合"],
    summary:
      "永続罠「二つの心」を軸にブラック・カオスや相手ターン着地のカオス・ソルジャーで戦う儀式テーマ。ブラック・カオスで耐性が付く前に幽鬼うさぎ等で「二つの心」を破壊するか、グリフォー・超魔剣士のアクセスを止める。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target:
          "グリフォー / 超魔剣士ブラック・カオス / 朽ちた祭儀要録（二つの心アクセス阻止）",
        priority: "high",
      },
      "maxx-c": {
        target: "儀式召喚・融合展開・相手ターンのカオス・ソルジャー特殊召喚時",
        priority: "medium",
      },
      fuwalos: {
        target:
          "デッキ・EXからの展開開始時（ドラグーン等の融合を絡める構築に有効）",
        priority: "medium",
      },
      "imperm-veiler": {
        target:
          "グリフォー / 混沌の魔王－スカル・デーモン / 黒き混沌の魔術師ブラック・カオス",
        priority: "high",
      },
      impulse: {
        target: "光と闇の儀式 / 二つの心からのカオス・ソルジャー特殊召喚効果",
        priority: "high",
      },
      ogre: {
        target:
          "二つの心（ブラック・カオス着地前に破壊するのが最優先・着地後は破壊耐性に注意）",
        priority: "high",
      },
      belle: {
        target:
          "混沌の魔王－スカル・デーモンの墓地回収 / 墓地からの蘇生・回収効果",
        priority: "medium",
      },
      nibiru: {
        target: "召喚回数が5回未満で止まりやすいため優先度低め",
        priority: "low",
      },
      droll: {
        target: "グリフォーや祭儀要録の最初のサーチ後（儀式パーツ確保を阻害）",
        priority: "medium",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },

  // --- Tier 2 ---
  {
    id: "tpl-dragon-tail",
    themeName: "ドラゴンテイル",
    aliases: ["星辰", "ファイメナ", "ドラテ"],
    signatureCards: [
      "星辰砲手ファイメナ",
      "星辰槍手ルキアス",
      "星辰竜ムルル",
      "星辰竜ウルグラ",
      "星辰竜パーン",
      "羅睺星辰",
      "星辰爪竜アルザリオン",
      "計都星辰",
    ],
    tier: "tier2",
    deckType: "ミッド型",
    summonMethods: ["融合"],
    summary:
      "融合素材が墓地へ送られると魔法・罠をセットして継戦する融合テーマ。ファイメナやラーフへ繋ぐルキアス・ケートゥを止めて融合自体をさせないのが基本。墓地除外も強く刺さる。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "羅睺星辰（ラーフ） / 星辰槍手ルキアス / 計都星辰（ケートゥ）",
          priority: "high",
        },
        "maxx-c": {
          target: "融合効果チェーン / ファイメナの相手ターン融合発動時",
          priority: "high",
        },
        fuwalos: {
          target: "融合召喚の連続展開前（EXからの特殊召喚でドローを狙う）",
          priority: "medium",
        },
        "imperm-veiler": {
          target: "星辰槍手ルキアス / 星辰竜ムルル / 星辰爪竜アルザリオン",
          priority: "high",
        },
        impulse: {
          target: "羅睺星辰 / ファイメナの融合効果（特殊召喚を直接無効）",
          priority: "high",
        },
        ogre: {
          target: "場の融合モンスター起動効果 / 永続系サポート",
          priority: "low",
        },
        belle: {
          target: "墓地からの回収効果（アルザリオン等）",
          priority: "medium",
        },
        nibiru: {
          target: "召喚回数が5回未満で止まりやすいため優先度低め",
          priority: "low",
        },
        droll: {
          target: "ルキアスやケートゥの最初のサーチ後（追加サーチを抑制）",
          priority: "medium",
        },
      },
      [
        {
          id: "dd-crow",
          label: "D.D.クロウ",
          target:
            "融合素材として墓地へ送られた星辰モンスターや回収対象を除外して継戦を断つ",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-elfen-notes",
    themeName: "エルフェンノーツ",
    aliases: ["耀聖", "獄神精", "メディウス"],
    signatureCards: [
      "耀聖の風詩レギナ",
      "耀聖の花詩ルキナ",
      "耀聖の波詩ディーナ",
      "耀聖の月詩フォルトナ",
      "燿ける聖詩の獄神精",
      "無垢なる者 メディウス",
      "混絶獄神ヴィードリウム",
      "絶解なる獄神門－テルミナス",
    ],
    tier: "tier2",
    deckType: "展開型",
    summonMethods: ["シンクロ", "リンク"],
    summary:
      "中央のメインモンスターゾーンが空いている条件で手札展開するシンクロテーマ。獄神精への妨害や、ニビル等で中央ゾーンを埋める動きが強烈に刺さる。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target:
          "燿ける聖詩の獄神精 / 耀聖の花詩ルキナ / 絶解なる獄神門－テルミナス",
        priority: "high",
      },
      "maxx-c": {
        target: "手札からの特殊召喚チェーン / シンクロ展開の起点",
        priority: "high",
      },
      fuwalos: {
        target: "EXデッキからのシンクロ・リンク展開開始前",
        priority: "high",
      },
      "imperm-veiler": {
        target: "燿ける聖詩の獄神精（最優先） / 無垢なる者 メディウス / レギナ",
        priority: "high",
      },
      impulse: {
        target: "手札・デッキからの特殊召喚効果 / 獄神精の展開効果",
        priority: "high",
      },
      ogre: {
        target: "主力の永続魔法・罠 / 場の中央ゾーンで発動した効果",
        priority: "high",
      },
      belle: {
        target: "墓地からの蘇生・回収効果",
        priority: "medium",
      },
      nibiru: {
        target:
          "5体展開後（トークンで中央ゾーンを埋められると後続も停止しやすい）",
        priority: "high",
      },
      droll: {
        target: "ルキナやテルミナスの最初のサーチ後",
        priority: "medium",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-yummy",
    themeName: "ヤミー",
    aliases: ["カプシー", "クッキィ", "ロリポー", "スナッチー"],
    signatureCards: [
      "カプシー☆ヤミー",
      "クッキィ☆ヤミー",
      "ロリポー☆ヤミー",
      "マシュマオ☆ヤミー",
      "ヤミー★スナッチー",
      "ヤミー☆サプライズ",
      "カプシー★ヤミーウェイ",
    ],
    tier: "tier2",
    deckType: "ミッド型",
    summonMethods: ["シンクロ", "リンク"],
    summary:
      "リンク1とレベル2シンクロの分離・再シンクロを繰り返す展開テーマ。スナッチー成立前の初動下級への着地狩りや、盤面ごと流す全体除去が有効。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "カプシー☆ヤミーのサーチ / ヤミーウェイのサーチ効果",
        priority: "high",
      },
      "maxx-c": {
        target: "下級ヤミーの手札特殊召喚・リンク展開開始時",
        priority: "high",
      },
      fuwalos: {
        target: "EXデッキからのリンク・シンクロ連打前（非常に刺さりやすい）",
        priority: "high",
      },
      "imperm-veiler": {
        target: "ヤミー★スナッチー / カプシー★ヤミーウェイ",
        priority: "high",
      },
      impulse: {
        target: "シンクロ体の分離蘇生効果 / ヤミー☆サプライズ",
        priority: "high",
      },
      ogre: {
        target:
          "初動の下級ヤミーやスナッチー（場の種を消して手札SS条件を崩す）",
        priority: "high",
      },
      belle: {
        target: "シンクロ体の墓地蘇生分離効果 / ヤミー☆サプライズ",
        priority: "high",
      },
      nibiru: {
        target: "妨害が揃う前の5体展開タイミング",
        priority: "medium",
      },
      droll: {
        target: "最初のサーチ後（後続ヤミー確保を阻害）",
        priority: "medium",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-maliss",
    themeName: "M∀LICE",
    aliases: ["マリス", "ホワイトラビット", "ドーマウス", "マーチヘア"],
    signatureCards: [
      "M∀LICE＜P＞White Rabbit",
      "M∀LICE＜P＞Dormouse",
      "M∀LICE＜P＞Cheshire Cat",
      "M∀LICE＜P＞March Hare",
      "M∀LICE IN UNDERGROUND",
      "M∀LICE＜C＞MTP－０７",
      "M∀LICE＜Q＞HEARTS OF CRYPTER",
    ],
    tier: "tier2",
    deckType: "展開型",
    summonMethods: ["リンク"],
    summary:
      "自身の除外と帰還を繰り返して大量リンク展開するサイバーステーマ。除外を封じるロンギヌスが最大の天敵で、増殖するG・フワロス・ニビルなどの展開メタも強く刺さる。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "M∀LICE IN UNDERGROUND / サイバネット・マイニング / ドロー効果",
          priority: "high",
        },
        "maxx-c": {
          target:
            "除外からの帰還効果チェーン（展開回数が非常に多く致命傷になる）",
          priority: "high",
        },
        fuwalos: {
          target: "リンク展開開始前（EXからの連打で大量ドローが狙える）",
          priority: "high",
        },
        "imperm-veiler": {
          target: "M∀LICE＜P＞Dormouse / White Rabbit / リンク3マリス",
          priority: "high",
        },
        impulse: {
          target: "除外からの帰還効果 / 展開系リンクの蘇生効果",
          priority: "high",
        },
        ogre: {
          target: "M∀LICE IN UNDERGROUND / 展開途中のリンクモンスター",
          priority: "medium",
        },
        belle: {
          target: "墓地除外を伴うマリス罠・マーチヘアの起動効果",
          priority: "medium",
        },
        nibiru: {
          target: "リンク値が伸びたタイミング（無効妨害成立前に一掃）",
          priority: "high",
        },
        droll: {
          target:
            "マイニングやチェシャキャット後の追加サーチ抑制（ただし除外展開自体は止まりにくい）",
          priority: "low",
        },
      },
      [
        {
          id: "lancea",
          label: "アーティファクト－ロンギヌス",
          target:
            "スタンバイ〜初動で発動し、除外ギミック全体を1ターン完全停止（最優先メタ）",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-artmegia",
    themeName: "アルトメギア",
    aliases: ["神芸学徒", "神芸学都", "メディウス"],
    signatureCards: [
      "神芸学都アルトメギア",
      "神芸学徒 ファインメルト",
      "神芸学徒 グラフレア",
      "神芸学徒 リテラ",
      "アルトメギアの獄神獣",
      "アルトメギア・バーニッシュ－改変－",
      "無垢なる者 メディウス",
    ],
    tier: "tier2",
    deckType: "ミッド型",
    summonMethods: ["融合", "リンク"],
    summary:
      "フィールド魔法「神芸学都アルトメギア」による連続サーチで複数種族を揃えて制圧する融合テーマ。学都への妨害とドロールによるサーチ封鎖が最優先。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "神芸学都アルトメギアのサーチ / バーニッシュ－改変－ / 獄神獣",
        priority: "high",
      },
      "maxx-c": {
        target: "特殊召喚効果チェーン（複数展開するため通りやすい）",
        priority: "high",
      },
      fuwalos: {
        target: "融合・リンク展開に入るタイミング",
        priority: "high",
      },
      "imperm-veiler": {
        target: "無垢なる者 メディウス / ファインメルト / リテラ",
        priority: "high",
      },
      impulse: {
        target: "融合召喚・リクルートを含む展開効果",
        priority: "high",
      },
      ogre: {
        target: "神芸学都アルトメギア（サーチ効果発動時に破壊が直撃）",
        priority: "high",
      },
      belle: {
        target: "墓地からの蘇生・融合素材回収効果",
        priority: "medium",
      },
      nibiru: {
        target: "制圧融合モンスターの無効効果が並ぶ前に5体目で発動",
        priority: "high",
      },
      droll: {
        target: "学都などの最初のサーチ後（連続サーチを丸ごと封鎖できる）",
        priority: "high",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-sky-striker",
    themeName: "閃刀姫",
    aliases: ["せんとうき", "レイ", "エンゲージ", "カガリ"],
    signatureCards: [
      "閃刀姫－レイ",
      "閃刀姫－ロゼ",
      "閃刀起動－エンゲージ",
      "閃刀起動－リンケージ",
      "閃刀機－ウィドウアンカー",
      "閃刀機－ホーネットビット",
      "閃刀亜式－レムニスゲート",
      "閃刀姫－カガリ",
      "閃刀姫－シズク",
    ],
    tier: "tier2",
    deckType: "ミッド型",
    summonMethods: ["リンク"],
    summary:
      "エンゲージのサーチと墓地レイの自己蘇生で戦う魔法軸リンクテーマ。エンゲージを止めることと、墓地のレイを除外して後続を断つことが攻略の鍵。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target: "閃刀起動－エンゲージ（最優先） / 閃刀姫－シズク",
          priority: "high",
        },
        "maxx-c": {
          target:
            "リンケージやホーネットビット発動時（ドロー枚数は伸びにくい）",
          priority: "low",
        },
        fuwalos: {
          target: "リンク召喚連打時（ただし1〜2ドローで止まりやすい）",
          priority: "low",
        },
        "imperm-veiler": {
          target: "閃刀姫－カガリ（エンゲージ回収阻止） / 閃刀姫－シズク",
          priority: "high",
        },
        impulse: {
          target: "閃刀起動－リンケージ / レイの墓地蘇生効果",
          priority: "medium",
        },
        ogre: {
          target: "マルチロール / エリアゼロの起動効果",
          priority: "medium",
        },
        belle: {
          target: "閃刀姫－カガリの墓地回収 / レイの墓地蘇生 / レムニスゲート",
          priority: "high",
        },
        nibiru: {
          target: "召喚回数が少なく発動機会はほぼない",
          priority: "low",
        },
        droll: {
          target:
            "エンゲージや増援の最初のサーチ後（連打・ドローを完全に封鎖）",
          priority: "high",
        },
      },
      [
        {
          id: "bystial",
          label: "深淵の獣（ビーステッド）",
          target:
            "墓地の閃刀姫－レイ（闇属性）をフリーチェーン除外して継戦を断つ",
          priority: "high",
        },
        {
          id: "dd-crow",
          label: "D.D.クロウ",
          target: "墓地の閃刀姫－レイ / カガリ対象のエンゲージを除外",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },

  // --- Tier 3 ---
  {
    id: "tpl-witchcrafter",
    themeName: "ウィッチクラフト",
    aliases: ["ウィッチ", "魔女の聖夜行", "バイスマスター"],
    signatureCards: [
      "魔女の聖夜行",
      "ウィッチクラフト・シュミッタ",
      "ウィッチクラフト・ピットレ",
      "ウィッチクラフト・ジェニー",
      "ウィッチクラフト・ハイネ",
      "ウィッチクラフトマスター・ヴェール",
      "ウィッチクラフト・バイスマスター",
      "ウィッチクラフト・バイストリート",
      "ウィッチクラフト・マルカ",
    ],
    tier: "tier3",
    deckType: "ミッド型",
    summonMethods: ["融合"],
    summary:
      "下級のコスト付きリクルート効果と「魔女の聖夜行」を軸に魔法を循環させるテーマ。初動の下級共通効果を止めると手札消費が大きく、聖夜行へのうさぎも直撃する。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target:
          "下級ウィッチクラフトのリクルート共通効果（コストが重く大打撃）",
        priority: "high",
      },
      "maxx-c": {
        target: "下級リクルート効果チェーン / 融合召喚時",
        priority: "medium",
      },
      fuwalos: {
        target: "デッキからのリクルート・EXからのバイスマスター展開時",
        priority: "medium",
      },
      "imperm-veiler": {
        target: "下級ウィッチクラフトの共通効果 / バイスマスター / ヴェール",
        priority: "high",
      },
      impulse: {
        target: "下級リクルート効果 / コンフュージョン等の融合効果",
        priority: "high",
      },
      ogre: {
        target: "魔女の聖夜行（最優先で破壊） / バイスマスター",
        priority: "high",
      },
      belle: {
        target: "ウィッチクラフト・ジェニーの墓地効果 / 墓地蘇生・回収魔法",
        priority: "medium",
      },
      nibiru: {
        target: "召喚回数が5回に達しにくいため優先度低め",
        priority: "low",
      },
      droll: {
        target:
          "クリエイション等のサーチ後（ただしエンド回収は止まらない点に注意）",
        priority: "low",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-clown-troupe",
    themeName: "道化の一座",
    aliases: ["ホワイトフェイス", "下稽古", "開演", "どうけのいちざ"],
    signatureCards: [
      "道化の一座 ホワイトフェイス",
      "道化の一座 フレア",
      "道化の一座 ハット",
      "道化の一座『下稽古』",
      "道化の一座『開演』",
      "道化の一座『極芸』",
      "道化の一座『怪演』",
      "道化の一座『新加入』",
    ],
    tier: "tier3",
    deckType: "ミッド型",
    summonMethods: ["アドバンス"],
    summary:
      "特殊召喚とアドバンス召喚を絡め、大量ドローとリリース時デッキバウンスで戦うテーマ。サーチ・ドローを全て封じるドロールが天敵で、初動の『下稽古』止めも最優先。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target: "道化の一座『下稽古』（最優先） / 『開演』のドロー効果",
          priority: "high",
        },
        "maxx-c": {
          target:
            "特殊召喚効果チェーン（ただしアドバンス召喚自体はドロー対象外）",
          priority: "medium",
        },
        fuwalos: {
          target: "デッキ・EXからの展開時（アドバンス中心の場面は控えめ）",
          priority: "low",
        },
        "imperm-veiler": {
          target: "道化の一座 ホワイトフェイス / フレア",
          priority: "high",
        },
        impulse: {
          target: "特殊召喚を伴う『怪演』『新加入』などの展開札",
          priority: "medium",
        },
        ogre: {
          target: "道化の一座『開演』 / 永続サポート札の起動効果",
          priority: "high",
        },
        belle: {
          target: "墓地からの回収・蘇生効果",
          priority: "low",
        },
        nibiru: {
          target: "アドバンス召喚も召喚回数に含まれるため展開が伸びたら有効",
          priority: "medium",
        },
        droll: {
          target:
            "『下稽古』などのサーチ後（大量ドロー軸を完全に封鎖できる天敵）",
          priority: "high",
        },
      },
      [
        {
          id: "purge",
          label: "聖王の粉砕",
          target: "道化の一座『下稽古』 / 『開演』のサーチ・ドローを無効",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-synchron",
    themeName: "シンクロン",
    aliases: [
      "しんくろん",
      "ジャンクスピーダー",
      "ジャンド",
      "スターダスト",
      "シンクロフェローズ",
    ],
    signatureCards: [
      "ジャンク・スピーダー",
      "スタージャンク・シンクロン",
      "スターダスト・シンクロン",
      "ジャンク・シンクロン",
      "ジェット・シンクロン",
      "アサルト・シンクロン",
      "フルスピード・ウォリアー",
      "シンクロ・フェローズ",
      "ジャンク・シグナル",
    ],
    tier: "tier3",
    deckType: "展開型",
    summonMethods: ["シンクロ"],
    summary:
      "「ジャンク・スピーダー」の大量リクルートから連続シンクロで制圧盤面を作る展開テーマ。スピーダーへの泡影・うらら・霊王の波動が最大の急所（虹光の宣告者やチェーン隠しでのケアには注意）。増殖するG・フワロスも致命傷。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "ジャンク・スピーダー（最優先・チェーン隠し時はシンクロ・フェローズやジャンク・マイスター）",
          priority: "high",
        },
        "maxx-c": {
          target:
            "チューナー展開・ジャンク・スピーダーS召喚前（展開回数が非常に多く致命傷）",
          priority: "high",
        },
        fuwalos: {
          target:
            "ジャンク・スピーダー着地前（デッキ・EX双方から大量ドローが狙える）",
          priority: "high",
        },
        "imperm-veiler": {
          target:
            "ジャンク・スピーダー（最優先・虹光の宣告者が立つ前に撃つ） / ジャンク・コンバーター",
          priority: "high",
        },
        impulse: {
          target: "ジャンク・スピーダーのリクルート効果（最優先）",
          priority: "high",
        },
        ogre: {
          target: "場に残る展開サポート・起動効果持ちシンクロ体",
          priority: "low",
        },
        belle: {
          target:
            "ジャンク・シンクロン / ジェット・シンクロン / スターダスト・シンクロンの蘇生",
          priority: "medium",
        },
        nibiru: {
          target:
            "ジャンク・スピーダー解決直後（バロネスやクリスタルウィング等の万能無効成立前に一掃）",
          priority: "high",
        },
        droll: {
          target:
            "シンクロ・フェローズや増援・調律のサーチ後（初動パーツ集めを阻害）",
          priority: "medium",
        },
      },
      [
        {
          id: "purulia",
          label: "マルチャミー・プルリア",
          target: "手札からの特殊召喚を多用する展開ルートでドローを狙える",
          priority: "medium",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-blitzkrieg",
    themeName: "ブリッツクリーク",
    aliases: ["雷族", "クーロン", "ブリッツ"],
    signatureCards: [
      "エミ・ブリッツクリーク",
      "グレイン・ブリッツクリーク",
      "クラック・ブリッツクリーク",
      "サージ・ブリッツクリーク",
      "ウィスカ・ブリッツクリーク",
      "天空城塞クーロン",
      "神鳴り",
    ],
    tier: "tier3",
    deckType: "ミッド型",
    summonMethods: ["効果モンスター"],
    summary:
      "場のカードを対象破壊しながら手札から雷族を連続展開するテーマ。手札からの特殊召喚が主軸のため増殖するGとプルリアが直撃する一方、フワロスは刺さりにくい点に注意。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target: "サーチ効果持ちのブリッツクリーク / 天空城塞クーロン",
          priority: "high",
        },
        "maxx-c": {
          target: "手札公開からの共通展開効果チェーン（手札SSが多く高効率）",
          priority: "high",
        },
        fuwalos: {
          target:
            "手札からの特殊召喚中心のためドロー対象外になりやすい（注意）",
          priority: "low",
        },
        "imperm-veiler": {
          target: "場に着地した展開・サーチ要員のブリッツクリーク",
          priority: "medium",
        },
        impulse: {
          target: "手札からの共通特殊召喚効果（展開と破壊を同時にストップ）",
          priority: "high",
        },
        ogre: {
          target: "天空城塞クーロン / 場で起動する効果",
          priority: "medium",
        },
        belle: {
          target: "墓地回収・蘇生効果",
          priority: "low",
        },
        nibiru: {
          target: "手札展開で5体並んだタイミング",
          priority: "medium",
        },
        droll: {
          target: "最初のサーチ後（手札リソース補充を止めて息切れさせる）",
          priority: "high",
        },
      },
      [
        {
          id: "purulia",
          label: "マルチャミー・プルリア",
          target: "手札からの特殊召喚連打に大量ドローが狙える特効カード",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-unchained",
    themeName: "破械",
    aliases: [
      "はかい",
      "ヤマ",
      "シャバラ",
      "アルハ",
      "ラギア",
      "デモンスミス破械",
    ],
    signatureCards: [
      "破械童子アルハ",
      "破械童子サラマ",
      "破械神シャバラ",
      "破械神シュヤーマ",
      "破械神王ヤマ",
      "破械神ラギア",
      "雙王の械",
      "破械唱導",
      "破械雙極",
    ],
    tier: "tier3",
    deckType: "ミッド型",
    summonMethods: ["リンク", "エクシーズ"],
    summary:
      "自壊をトリガーにリクルートと相手ターンリンクを連鎖させる悪魔族テーマ。展開の要である破械神王ヤマへの妨害が最優先で、破壊時効果や蘇生をまとめて封じる墓地メタも直撃する。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "破械神王ヤマ（最優先） / 雙王の械 / 破壊された下級破械のリクルート効果",
          priority: "high",
        },
        "maxx-c": {
          target: "破械神シャバラ・アルハの手札効果チェーン / リンク展開開始時",
          priority: "high",
        },
        fuwalos: {
          target: "デッキからのリクルートやリンク展開に入るタイミング",
          priority: "high",
        },
        "imperm-veiler": {
          target:
            "破械神王ヤマ（最優先） / 破械神ラギア（相手ターンリンク阻止）",
          priority: "high",
        },
        impulse: {
          target: "破壊時リクルート効果 / 破械神王ヤマの墓地蘇生 / 破械雙極",
          priority: "high",
        },
        ogre: {
          target:
            "破壊で後続が湧くため破械カード自体には逆効果になりやすい（非破械の起点に温存）",
          priority: "low",
        },
        belle: {
          target:
            "破械神王ヤマの墓地蘇生効果 / 破械童子サラマの墓地セット / シュヤーマの自己蘇生",
          priority: "high",
        },
        nibiru: {
          target:
            "DDD怒涛大王エグゼクティブ・シーザー成立前の5体目（リリースのため破壊時効果が発動しない）",
          priority: "high",
        },
        droll: {
          target:
            "雙王の械やヤマのサーチ後（直接リクルート・セットが多く完全停止はしにくい）",
          priority: "low",
        },
      },
      [
        {
          id: "bystial",
          label: "深淵の獣（ビーステッド）",
          target:
            "墓地の破械神王ヤマ・シャバラ・シュヤーマ（闇属性）を除外して蘇生ループを断つ",
          priority: "high",
        },
        {
          id: "dd-crow",
          label: "D.D.クロウ",
          target:
            "墓地の破械神王ヤマやシュヤーマの蘇生対象を除外して展開・継戦を止める",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-branded",
    themeName: "烙印",
    aliases: ["デスピア", "アルバス", "烙印ビーステッド"],
    signatureCards: [
      "烙印融合",
      "烙印の気炎",
      "デスピアの導化アルベル",
      "アルバスの落胤",
      "白き竜の落胤",
      "氷剣竜ミラジェイド",
      "赫の聖女カルテシア",
      "導きの聖女クエム",
    ],
    tier: "tier3",
    deckType: "ミッド型",
    summonMethods: ["融合"],
    summary:
      "「烙印融合」まで灰流うららや霊王の波動を温存するのが最優先。気炎スタートの場合は気炎を止める選択肢もある。墓地融合・蘇生へのわらしやビーステッドも強力。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "烙印融合（最優先・基本温存） / 烙印の気炎",
        priority: "high",
      },
      "maxx-c": {
        target: "烙印融合チェーン / 赫の聖女カルテシア特殊召喚時",
        priority: "medium",
      },
      fuwalos: {
        target: "EXからの融合連打前（特に展開が伸びる手札に対して有効）",
        priority: "medium",
      },
      "imperm-veiler": {
        target: "デスピアの導化アルベル / 神炎竜ルベリオン / 導きの聖女クエム",
        priority: "high",
      },
      impulse: {
        target: "烙印融合（最優先） / 赫の烙印 / 導きの聖女クエムの蘇生",
        priority: "high",
      },
      ogre: {
        target: "失烙印 / 赫の聖女カルテシアの起動効果",
        priority: "low",
      },
      belle: {
        target: "赫の烙印 / 烙印追放 / 導きの聖女クエムの蘇生効果",
        priority: "high",
      },
      nibiru: {
        target: "5回召喚到達しづらいため優先度低め（展開が伸びた時のみ）",
        priority: "low",
      },
      droll: {
        target:
          "烙印開幕やアルベルサーチ後（ただし烙印融合は止まらない点に注意）",
        priority: "low",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
];
