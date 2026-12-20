import { createStandardHandTrapMemos } from "../domain/search";
import type { CheatSheetEntry } from "../domain/types";

const TEMPLATE_TIMESTAMP = "2026-12-20T00:00:00.000Z";

/**
 * Tier 4 全5テーマ ＋ Tier 5 前半の環境人気テーマ（計17テーマ）
 */
export const MID_TIER_TEMPLATES: readonly CheatSheetEntry[] = [
  // --- Tier 4 ---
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
    tier: "tier4",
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
    tier: "tier4",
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
    id: "tpl-fairy-tail",
    themeName: "妖精伝姫",
    aliases: ["フェアリーテイル", "シラユキ", "カグヤ", "マチリル"],
    signatureCards: [
      "妖精伝姫－シラユキ",
      "妖精伝姫－カグヤ",
      "妖精伝姫－マチリル",
      "指環の精霊ジーニャ",
      "妖精伝姫－ターリア",
      "妖精伝姫－シンデレラ",
    ],
    tier: "tier4",
    deckType: "ミッド型",
    summonMethods: ["融合", "エクシーズ"],
    summary:
      "攻撃力1850の魔法使い族を軸に、相手モンスターを巻き込む融合やシラユキの妨害で戦うテーマ。召喚時サーチへの無効妨害と、墓地シラユキへの対処が重要。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "妖精伝姫－カグヤ / マチリルのサーチ・展開効果",
        priority: "high",
      },
      "maxx-c": {
        target: "展開効果チェーン / マギストス等の混合ギミック展開時",
        priority: "medium",
      },
      fuwalos: {
        target: "EXからの融合・エクシーズ展開に入るタイミング",
        priority: "medium",
      },
      "imperm-veiler": {
        target: "妖精伝姫－カグヤ / マチリル / ゾロア等の展開起点",
        priority: "high",
      },
      impulse: {
        target: "妖精伝姫－シラユキの蘇生 / 融合・特殊召喚効果",
        priority: "high",
      },
      ogre: {
        target: "装備・永続系サポート / 場で発動したカグヤ",
        priority: "medium",
      },
      belle: {
        target: "妖精伝姫－シラユキの墓地蘇生効果",
        priority: "high",
      },
      nibiru: {
        target: "展開が伸びる混合型の場合のみ5体目で発動",
        priority: "low",
      },
      droll: {
        target: "カグヤやマチリルの最初のサーチ後",
        priority: "medium",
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
    tier: "tier4",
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
  {
    id: "tpl-train",
    themeName: "列車",
    aliases: [
      "れっしゃ",
      "ランク10",
      "グスタフマックス",
      "緊急ダイヤ",
      "特別ダイヤ",
      "ブルートラベラー",
    ],
    signatureCards: [
      "夜光列車ブルートラベラー",
      "爆走軌道フライング・ペガサス",
      "重機貨列車デリックレーン",
      "弾丸特急バレット・ライナー",
      "特別ダイヤ",
      "緊急ダイヤ",
      "転回操車",
      "超弩級砲塔列車グスタフ・マックス",
      "No.81 超弩級砲塔列車スペリオル・ドーラ",
    ],
    tier: "tier4",
    deckType: "ミッド型",
    summonMethods: ["エクシーズ", "リンク"],
    summary:
      "地属性・機械族のレベル10展開からランク10エクシーズの制圧や高火力ワンキルを狙うテーマ。先攻でも緊急ダイヤへ繋げる特別ダイヤや転回操車を止めることが最優先で、ドロールや墓地メタも有効。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target: "緊急ダイヤ（最優先） / 特別ダイヤ / 転回操車のサーチ効果",
          priority: "high",
        },
        "maxx-c": {
          target:
            "緊急ダイヤ・夜光列車ブルートラベラー発動時（特殊召喚回数が多い展開型に直撃）",
          priority: "high",
        },
        fuwalos: {
          target: "緊急ダイヤやランク10エクシーズ・リンク展開に入るタイミング",
          priority: "high",
        },
        "imperm-veiler": {
          target:
            "爆走軌道フライング・ペガサス / 展開中継リンク / スペリオル・ドーラ（耐性付与前）",
          priority: "high",
        },
        impulse: {
          target:
            "緊急ダイヤ（リクルートを直接無効） / ブルートラベラーの蘇生効果",
          priority: "high",
        },
        ogre: {
          target: "転回操車（発動時に破壊してサーチ・展開を不発にする）",
          priority: "high",
        },
        belle: {
          target:
            "爆走軌道フライング・ペガサスの蘇生 / ブルートラベラーの墓地蘇生 / バレット・ライナーの回収",
          priority: "medium",
        },
        nibiru: {
          target: "妨害持ちや完全耐性ドーラ成立前の5体目（展開型に有効）",
          priority: "high",
        },
        droll: {
          target:
            "特別ダイヤや転回操車の最初のサーチ後（後続の機械族サーチ連鎖を封鎖）",
          priority: "high",
        },
      },
      [
        {
          id: "dd-crow",
          label: "D.D.クロウ",
          target:
            "墓地のブルートラベラーやペガサスの蘇生対象を除外してランク10展開を止める",
          priority: "medium",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },

  // --- Tier 5（前半） ---
  {
    id: "tpl-invoked",
    themeName: "召喚獣",
    aliases: ["アレイスター", "召喚魔術", "メルカバー"],
    signatureCards: [
      "召喚師アレイスター",
      "召喚魔術",
      "暴走魔法陣",
      "召喚獣メルカバー",
      "召喚獣アウゴエイデス",
      "追憶のアレイスター",
      "法の神霊アイワス",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["融合"],
    summary:
      "アレイスター1枚から召喚魔術へ繋ぎメルカバー等の融合体で制圧する安定型テーマ。アレイスターのサーチ阻止か、召喚魔術の墓地融合対象を除外すると動きが止まる。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "召喚師アレイスター（サーチ効果） / 暴走魔法陣",
        priority: "high",
      },
      "maxx-c": {
        target: "召喚魔術発動時（1〜2ドローで止まりやすいため優先度低め）",
        priority: "low",
      },
      fuwalos: {
        target: "融合召喚・リンク召喚連打時（ドロー数は控えめ）",
        priority: "low",
      },
      "imperm-veiler": {
        target: "召喚師アレイスター（召喚時効果） / 召喚獣メルカバー",
        priority: "high",
      },
      impulse: {
        target: "召喚魔術（融合召喚を直接無効化）",
        priority: "high",
      },
      ogre: {
        target: "暴走魔法陣（発動時のサーチを破壊で不発にする）",
        priority: "high",
      },
      belle: {
        target: "召喚魔術（墓地除外を含む融合） / 墓地の召喚魔術の回収効果",
        priority: "high",
      },
      nibiru: {
        target: "召喚回数が少なく発動機会はほぼない",
        priority: "low",
      },
      droll: {
        target: "暴走魔法陣のサーチ後（続くアレイスターのサーチを封鎖）",
        priority: "high",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-phantom-knights",
    themeName: "幻影騎士団",
    aliases: ["ファントムナイツ", "ティアースケイル", "バルディッシュ"],
    signatureCards: [
      "幻影騎士団ティアースケイル",
      "幻影騎士団サイレントブーツ",
      "幻影騎士団ダスティローブ",
      "幻影騎士団ラギッドグローブ",
      "幻影騎士団ラスティ・バルディッシュ",
      "幻影霧剣",
      "RUM－ファントム・フォース",
    ],
    tier: "tier5",
    deckType: "展開型",
    summonMethods: ["エクシーズ", "リンク"],
    summary:
      "レベル3闇属性と墓地除外効果を駆使してバルディッシュから制圧盤面を作る展開テーマ。バルディッシュへの無効妨害や、墓地除外を封じるロンギヌス・ビーステッドが刺さる。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "幻影騎士団ティアースケイル / ラスティ・バルディッシュ / サイレントブーツ",
          priority: "high",
        },
        "maxx-c": {
          target: "レベル3展開・ケルビーニやブレイクソード召喚前",
          priority: "high",
        },
        fuwalos: {
          target: "EXからのリンク・エクシーズ展開開始前",
          priority: "high",
        },
        "imperm-veiler": {
          target:
            "幻影騎士団ラスティ・バルディッシュ（最優先） / ティアースケイル",
          priority: "high",
        },
        impulse: {
          target: "ブレイクソードの蘇生効果 / RUMによるランクアップ",
          priority: "high",
        },
        ogre: {
          target: "ラスティ・バルディッシュ / ケルビーニの起動効果",
          priority: "medium",
        },
        belle: {
          target: "幻影霧剣の墓地蘇生 / ティアースケイルの自己蘇生",
          priority: "medium",
        },
        nibiru: {
          target: "アポロウーサや無効妨害成立前の5体目",
          priority: "high",
        },
        droll: {
          target: "ダスティローブやブーツのサーチ後",
          priority: "medium",
        },
      },
      [
        {
          id: "lancea",
          label: "アーティファクト－ロンギヌス",
          target: "墓地からの幻影騎士団・幻影罠の除外効果をまとめて封鎖",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-mitsurugi",
    themeName: "巳剣",
    aliases: ["みつるぎ", "アメノムラクモ", "巳剣降臨"],
    signatureCards: [
      "天叢雲之巳剣",
      "布都御魂之巳剣",
      "天羽々斬之巳剣",
      "巳剣之尊 麁正",
      "巳剣之尊 佐士",
      "巳剣之尊 草那藝",
      "巳剣降臨",
      "巳剣之神鏡",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["儀式", "エクシーズ"],
    summary:
      "リリース時効果と専用儀式魔法「巳剣降臨」で展開する爬虫類族・儀式テーマ。サーチ回数が非常に多いためドロールが天敵。墓地の儀式体の自己蘇生を除外する動きも致命傷。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target: "巳剣降臨（デッキ儀式） / 天羽々斬之巳剣 / 儀式の下準備",
          priority: "high",
        },
        "maxx-c": {
          target: "儀式召喚・自己蘇生チェーン",
          priority: "high",
        },
        fuwalos: {
          target: "デッキ儀式やランク4・8展開に入るタイミング",
          priority: "medium",
        },
        "imperm-veiler": {
          target: "巳剣之尊 麁正 / 佐士 / 場の儀式モンスター",
          priority: "high",
        },
        impulse: {
          target: "巳剣降臨 / 儀式モンスターの墓地自己蘇生",
          priority: "high",
        },
        ogre: {
          target: "永続サポート / エクシーズの起動効果",
          priority: "low",
        },
        belle: {
          target: "儀式モンスターの自己蘇生効果 / 墓地回収効果",
          priority: "high",
        },
        nibiru: {
          target: "エクシーズ展開まで伸ばした5体目",
          priority: "medium",
        },
        droll: {
          target: "最初のサーチ後（連鎖サーチを全て止める最大の天敵）",
          priority: "high",
        },
      },
      [
        {
          id: "bystial",
          label: "深淵の獣（ビーステッド）",
          target: "墓地の巳剣儀式モンスター（闇属性）を自己蘇生に合わせて除外",
          priority: "high",
        },
        {
          id: "dd-crow",
          label: "D.D.クロウ",
          target: "墓地の儀式モンスターの自己蘇生を除外で潰す",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-vsk9",
    themeName: "VSK9",
    aliases: [
      "ヴァンキッシュソウル",
      "K9",
      "VS",
      "イヅナ",
      "ホーリースー",
      "ラゼン",
    ],
    signatureCards: [
      "ＶＳ ラゼン",
      "ＶＳ Ｄｒ.マッドラヴ",
      "ＶＳ ヘヴィ・ボーガー",
      "ＶＳ 蛟龍",
      "VS ホーリー・スー",
      "K９－１７号 イヅナ",
      "K９－ØØ号 ルプス",
      "K９－０４号 咒",
      "K９－６６a号 ヨクル",
      "Ｓｔａｋｅ Ｙｏｕｒ Ｓｏｕｌ！",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["エクシーズ", "リンク"],
    summary:
      "VSの属性公開ギミックとK9の相手ターン展開を組み合わせた中速テーマ。モンスター誘発にはイヅナ・ルプスが反応するため、無限泡影やドミナス系など罠誘発が特に有効。ドロールも直撃。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "Ｓｔａｋｅ Ｙｏｕｒ Ｓｏｕｌ！ / ＶＳ ラゼン（イヅナ反応に注意）",
          priority: "high",
        },
        "maxx-c": {
          target:
            "特殊召喚効果チェーン（ただしイヅナ誘発のトリガーになり得る点に注意）",
          priority: "medium",
        },
        fuwalos: {
          target: "EXからのK9エクシーズ・闘神の虚像展開前",
          priority: "medium",
        },
        "imperm-veiler": {
          target:
            "無限泡影はイヅナを踏まずにラゼン・マッドラヴ・ヨクルを止められて優秀",
          priority: "high",
        },
        impulse: {
          target:
            "罠誘発のためイヅナを踏まずにホーリー・スーや特殊召喚効果を無効化できる",
          priority: "high",
        },
        ogre: {
          target: "闘神の虚像 / 場のVSモンスター起動効果",
          priority: "medium",
        },
        belle: {
          target: "闘神の虚像の回収・蘇生効果",
          priority: "medium",
        },
        nibiru: {
          target:
            "5回未満で止まりやすく、K9展開でもケアされやすいため優先度低め",
          priority: "low",
        },
        droll: {
          target:
            "ラゼンやマッドラヴの最初のサーチ後（属性確保を崩せるため直撃）",
          priority: "high",
        },
      },
      [
        {
          id: "purge",
          label: "聖王の粉砕",
          target:
            "罠誘発のためイヅナを踏まずにラゼン・マッドラヴ・Stake Your Soulを無効",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-killer-tune",
    themeName: "キラーチューン",
    aliases: ["キラチュ", "トラックメイカー", "ジュークジョイント"],
    signatureCards: [
      "キラーチューン・ミクス",
      "キラーチューン・レコ",
      "キラーチューン・キュー",
      "キラーチューン・クリップ",
      "キラーチューン・ロタリー",
      "キラーチューン・シンクロ",
      "ジュークジョイント“Killer Tune”",
    ],
    tier: "tier5",
    deckType: "展開型",
    summonMethods: ["シンクロ"],
    summary:
      "チューナー同士で手札シンクロ・相手ターンシンクロを行うテーマ。初動下級（ミクス・レコ・キュー）のサーチやトラックメイカーへの着地妨害で展開を寸断したい。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target:
          "キラーチューン・ミクス / レコ / キュー / キラーチューン・シンクロ",
        priority: "high",
      },
      "maxx-c": {
        target: "初動展開・手札シンクロ開始時（相手ターンSでもドロー可能）",
        priority: "high",
      },
      fuwalos: {
        target: "EXからの連続シンクロ展開前（非常に有効）",
        priority: "high",
      },
      "imperm-veiler": {
        target: "キラーチューン・ミクス / レコ / トラックメイカー",
        priority: "high",
      },
      impulse: {
        target: "キューのリクルート / 相手ターンシンクロ効果",
        priority: "high",
      },
      ogre: {
        target: "ジュークジョイント / 場で起動するシンクロモンスター",
        priority: "medium",
      },
      belle: {
        target: "墓地からの回収・蘇生効果",
        priority: "medium",
      },
      nibiru: {
        target: "シンクロ連打の5体目（相手ターンS妨害が整う前に流す）",
        priority: "high",
      },
      droll: {
        target: "ミクスやレコの最初のサーチ後（手札シンクロ素材確保を阻害）",
        priority: "high",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-ryzeal",
    themeName: "ライゼオル",
    aliases: ["デッドネーダー", "デュオドライブ", "エクス", "アイス"],
    signatureCards: [
      "エクス・ライゼオル",
      "アイス・ライゼオル",
      "ソード・ライゼオル",
      "ノード・ライゼオル",
      "スター・ライゼオル",
      "ライゼオル・デッドネーダー",
      "ライゼオル・デュオドライブ",
      "ライゼオル・クロス",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["エクシーズ"],
    summary:
      "ランク4を高速展開してデッドネーダー＋クロスで制圧するエクシーズテーマ。2枚サーチの要であるデュオドライブをうらら・泡影・うさぎで止めるのが最重要。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target:
          "ライゼオル・デュオドライブ（2枚サーチ・最優先） / アイス・ライゼオル",
        priority: "high",
      },
      "maxx-c": {
        target: "手札からのSS効果チェーン / エクシーズ展開開始時",
        priority: "high",
      },
      fuwalos: {
        target:
          "ランク4エクシーズ連打前（デュオドライブ＋デッドネーダーで2ドロー以上）",
        priority: "high",
      },
      "imperm-veiler": {
        target:
          "ライゼオル・デュオドライブ（最優先） / デッドネーダー（捲り時）",
        priority: "high",
      },
      impulse: {
        target: "アイス・ライゼオルのリクルート / プラグインによる蘇生",
        priority: "high",
      },
      ogre: {
        target:
          "ライゼオル・デュオドライブ（処理時に素材を取り除けず不発にできる・超有効） / クロス",
        priority: "high",
      },
      belle: {
        target: "ライゼオル・プラグイン / ノード・ライゼオルの蘇生効果",
        priority: "medium",
      },
      nibiru: {
        target: "クロス（モンスター効果無効）成立前の5体目",
        priority: "medium",
      },
      droll: {
        target: "エクスやソードのサーチ後（デュオドライブの2枚サーチを封鎖）",
        priority: "high",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-white-forest-azamina",
    themeName: "白き森アザミナ",
    aliases: ["白き森", "アザミナ", "リゼット", "シルヴィ", "ディアベルスター"],
    signatureCards: [
      "白き森の聖徒リゼット",
      "白き森のリゼット",
      "白き森のシルヴィ",
      "白き森の魔女",
      "白き森の罪宝",
      "罪宝の欺き",
      "アザミナ・オフェイレーテス",
      "白魔女ディアベルゼ",
    ],
    tier: "tier5",
    deckType: "展開型",
    summonMethods: ["シンクロ", "融合"],
    summary:
      "魔法・罠コストで展開する白き森と、万能無効シルヴィアを立てるアザミナギミックの複合テーマ。万能無効が立つ前の初動サーチ（欺き・リゼット・シルヴィ）やドロールが有効。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "罪宝の欺き / 白き森の聖徒リゼット / 白き森のシルヴィ",
        priority: "high",
      },
      "maxx-c": {
        target: "リゼット手札効果チェーン / シンクロ・融合展開開始時",
        priority: "high",
      },
      fuwalos: {
        target: "EXからの融合・シンクロ連打前",
        priority: "high",
      },
      "imperm-veiler": {
        target: "白き森のシルヴィ / 白き森の魔性ルシエラ / 魔狼シルウィア",
        priority: "high",
      },
      impulse: {
        target: "白き森の聖徒リゼット / 聖なる薊花の融合召喚",
        priority: "high",
      },
      ogre: {
        target: "罪宝の欺き（永続魔法のため破壊で効果不発） / 白き森の魔女",
        priority: "high",
      },
      belle: {
        target: "白き森モンスターの墓地蘇生効果 / アザミナ罠の墓地効果",
        priority: "medium",
      },
      nibiru: {
        target: "背信聖徒シルヴィア（万能無効）成立前の5体目",
        priority: "high",
      },
      droll: {
        target: "最初のサーチ後（白き森・罪宝双方の連続サーチを広く停止）",
        priority: "high",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-primite-blue-eyes",
    themeName: "原石青眼",
    aliases: ["ブルーアイズ", "青眼", "原石", "アナザーベリル", "真の光"],
    signatureCards: [
      "青眼の白龍",
      "原石竜アナザー・ベリル",
      "原石の皇脈",
      "原石の穿光",
      "青き眼の賢士",
      "白き乙女",
      "青き眼の祈り",
      "真の光",
      "青眼の精霊龍",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["シンクロ", "リンク"],
    summary:
      "原石の継戦力と青眼のシンクロ制圧を合わせた安定テーマ。毎ターンアドを稼ぐ「真の光」の除去（破壊時は相手モンスターも全壊）と、祈り・皇脈・ベリルへの妨害が鍵。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "青き眼の祈り（最優先） / 原石の皇脈 / 青き眼の賢士",
        priority: "high",
      },
      "maxx-c": {
        target: "精霊龍・リンク展開開始時（ただし1〜2ドローで止まりやすい）",
        priority: "medium",
      },
      fuwalos: {
        target: "青眼龍轟臨やシンクロ展開に入るタイミング",
        priority: "medium",
      },
      "imperm-veiler": {
        target: "青き眼の賢士 / 青き眼の精霊 / 原石竜アナザー・ベリル",
        priority: "high",
      },
      impulse: {
        target: "青眼龍轟臨 / 真の光の蘇生 / 精霊龍の変身効果",
        priority: "high",
      },
      ogre: {
        target:
          "真の光（破壊すると相手モンスター全破壊のデメリットが発動・最強） / 原石の皇脈",
        priority: "high",
      },
      belle: {
        target: "真の光の墓地蘇生 / 白き乙女の蘇生効果 / 原石の穿光回収",
        priority: "high",
      },
      nibiru: {
        target: "青眼の精霊龍（墓地・SS妨害）成立前の5体目",
        priority: "medium",
      },
      droll: {
        target: "賢士や皇脈のサーチ後（青き眼の祈り等の連鎖サーチを止める）",
        priority: "medium",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-tearlaments",
    themeName: "ティアラメンツ",
    aliases: ["ティアラ", "シェイレーン", "キトカロス", "ルルカロス"],
    signatureCards: [
      "ティアラメンツ・シェイレーン",
      "ティアラメンツ・レイノハート",
      "ティアラメンツ・ハゥフニス",
      "ティアラメンツ・メイルゥ",
      "ティアラメンツ・クシャトリラ",
      "ティアラメンツ・キトカロス",
      "ティアラメンツ・ルルカロス",
      "壱世壊＝ペルレイノ",
    ],
    tier: "tier5",
    deckType: "展開型",
    summonMethods: ["融合"],
    summary:
      "墓地肥やしからの墓地融合で爆発的に展開する融合テーマ。キトカロスへの無効妨害や、墓地融合効果にチェーンして墓地モンスターを除外する動き（ビーステッド・D.D.クロウ・わらし）が直撃する。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "ティアラメンツ・キトカロス（墓地送り・サーチ） / シェイレーン",
          priority: "high",
        },
        "maxx-c": {
          target: "シェイレーンや墓地融合効果チェーン",
          priority: "high",
        },
        fuwalos: {
          target: "EXからの融合連打前",
          priority: "high",
        },
        "imperm-veiler": {
          target: "ティアラメンツ・キトカロス（最優先） / レイノハート",
          priority: "high",
        },
        impulse: {
          target: "ティアラメンツ下級の墓地融合効果 / シェイレーンの特殊召喚",
          priority: "high",
        },
        ogre: {
          target: "壱世壊＝ペルレイノ / 壱世壊を劈く弦声",
          priority: "medium",
        },
        belle: {
          target:
            "ティアラメンツ下級の墓地融合効果（デッキ戻しを含むため直撃）",
          priority: "high",
        },
        nibiru: {
          target: "ルルカロス（SS無効）成立前の5体目",
          priority: "medium",
        },
        droll: {
          target: "サーチより墓地肥やしが主体のため刺さりにくい",
          priority: "low",
        },
      },
      [
        {
          id: "bystial",
          label: "深淵の獣（ビーステッド）",
          target:
            "墓地融合を発動したティアラメンツ（闇属性）をチェーン除外して融合不発",
          priority: "high",
        },
        {
          id: "dd-crow",
          label: "D.D.クロウ",
          target:
            "墓地融合を発動したティアラメンツをチェーン除外して融合不発にする",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-kashtira",
    themeName: "クシャトリラ",
    aliases: ["クシャ", "フェンリル", "ユニコーン", "アライズハート"],
    signatureCards: [
      "クシャトリラ・ユニコーン",
      "クシャトリラ・フェンリル",
      "クシャトリラ・ライズハート",
      "クシャトリラ・オーガ",
      "六世壊＝パライゾス",
      "六世壊他化自在天",
      "クシャトリラ・バース",
      "クシャトリラ・アライズハート",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["エクシーズ"],
    summary:
      "裏側除外とアライズハートの全体除外で制圧するレベル7エクシーズテーマ。効果無効妨害を持たないため泡影や捲り札が通りやすく、パーピヤス（他化自在天）を止めるのが急所。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target: "六世壊他化自在天（パーピヤス・最優先） / 六世壊＝パライゾス",
        priority: "high",
      },
      "maxx-c": {
        target:
          "パーピヤス発動時（ユニコーン等はチェーンを組まないためドローフェイズ撃ちも検討）",
        priority: "medium",
      },
      fuwalos: {
        target: "パーピヤス発動時（デッキSS＋ランク7展開でドロー）",
        priority: "medium",
      },
      "imperm-veiler": {
        target:
          "クシャトリラ・ユニコーン / ライズハート / 捲り時のアライズハート",
        priority: "high",
      },
      impulse: {
        target: "六世壊他化自在天（パーピヤス） / クシャトリラ・バースの蘇生",
        priority: "high",
      },
      ogre: {
        target: "クシャトリラ・バース / 場で起動したユニコーン・フェンリル",
        priority: "high",
      },
      belle: {
        target: "クシャトリラ・バースの蘇生・帰還効果",
        priority: "medium",
      },
      nibiru: {
        target:
          "シャングリラ＋アライズハート成立後の5体目（5回未満で止まる場合もあり）",
        priority: "medium",
      },
      droll: {
        target: "パライゾスやユニコーンの最初のサーチ後",
        priority: "medium",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-orcust",
    themeName: "オルフェゴール",
    aliases: ["オルフェ", "ギルス", "ガラテア", "ディンギルス"],
    signatureCards: [
      "宵星の騎士ギルス",
      "オルフェゴール・ディヴェル",
      "オルフェゴール・スケルツォン",
      "オルフェゴール・トロイメア",
      "オルフェゴール・バベル",
      "オルフェゴール・ガラテア",
      "宵星の機神ディンギルス",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["リンク", "エクシーズ"],
    summary:
      "墓地のオルフェゴールを除外してリンク・エクシーズ展開する闇属性機械族テーマ。分岐が少ないため初動のディヴェル・ガラテア止めや、墓地・除外メタ（ロンギヌス・ビーステッド）が致命傷。",
    handTraps: createStandardHandTrapMemos(
      {
        urara: {
          target:
            "オルフェゴール・ディヴェル（最優先） / 宵星の騎士ギルス / ガラテア",
          priority: "high",
        },
        "maxx-c": {
          target: "ディヴェル・スケルツォン等の墓地除外展開チェーン",
          priority: "high",
        },
        fuwalos: {
          target: "デッキリクルート＋EXリンク展開に入るタイミング",
          priority: "high",
        },
        "imperm-veiler": {
          target: "宵星の騎士ギルス / オルフェゴール・ガラテア / ディンギルス",
          priority: "high",
        },
        impulse: {
          target: "オルフェゴール・ディヴェル / スケルツォン",
          priority: "high",
        },
        ogre: {
          target: "オルフェゴール・バベル / ガラテア",
          priority: "medium",
        },
        belle: {
          target: "オルフェゴール・スケルツォン / ガラテアのデッキ戻し効果",
          priority: "high",
        },
        nibiru: {
          target: "クリマクス（カウンター罠）セット前の5体目",
          priority: "medium",
        },
        droll: {
          target: "デッキから直接セット・墓地送りが多いため刺さりにくい",
          priority: "low",
        },
      },
      [
        {
          id: "lancea",
          label: "アーティファクト－ロンギヌス",
          target: "墓地除外コストを封じ、オルフェゴール共通展開を丸ごと停止",
          priority: "high",
        },
        {
          id: "bystial",
          label: "深淵の獣（ビーステッド）",
          target:
            "墓地のディヴェル・スケルツォン（闇属性）を除外して展開を寸断",
          priority: "high",
        },
      ],
    ),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
  {
    id: "tpl-millennium-exodia",
    themeName: "千年エクゾディア",
    aliases: ["千年", "エクゾディア", "千年の十字", "幻の召喚神"],
    signatureCards: [
      "千年の眠りから覚めし原人",
      "千年の宝を守りしゴーレム",
      "千年王朝の盾",
      "石版の神殿",
      "千年の十字",
      "幻の召喚神エクゾディア",
      "怒りの業火 エクゾード・フレイム",
    ],
    tier: "tier5",
    deckType: "ミッド型",
    summonMethods: ["融合"],
    summary:
      "千年モンスターから「千年の十字」をサーチし、幻の召喚神エクゾディア＋全体破壊罠で戦うテーマ。原人・ゴーレムのサーチを止めて十字へのアクセスを断つのが最優先。",
    handTraps: createStandardHandTrapMemos({
      urara: {
        target:
          "千年の宝を守りしゴーレム（石版の神殿サーチ） / 原人 / 千年の十字",
        priority: "high",
      },
      "maxx-c": {
        target:
          "千年モンスターの魔法罠ゾーンからのSS時（1〜2ドロー止まりが多い）",
        priority: "low",
      },
      fuwalos: {
        target: "千年の十字発動時（1ドローになりやすいため優先度低め）",
        priority: "low",
      },
      "imperm-veiler": {
        target:
          "幻の召喚神エクゾディア（魔法罠無効とセット効果を消す） / ゴーレム",
        priority: "high",
      },
      impulse: {
        target: "千年の十字（幻の召喚神エクゾディアの特殊召喚を直接無効）",
        priority: "high",
      },
      ogre: {
        target:
          "石版の神殿 / 魔法罠ゾーンから起動する原人・ゴーレム（破壊でSS不発）",
        priority: "high",
      },
      belle: {
        target: "エクゾード・フレイムの墓地効果",
        priority: "low",
      },
      nibiru: {
        target: "召喚回数が少なく発動機会がほとんどない",
        priority: "low",
      },
      droll: {
        target:
          "原人・ゴーレムの最初のサーチ後（千年の十字への連鎖サーチを停止）",
        priority: "high",
      },
    }),
    updatedAt: TEMPLATE_TIMESTAMP,
  },
];
