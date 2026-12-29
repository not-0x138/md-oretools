import { describe, expect, it } from "vitest";
import {
  applyOpponentAliasRules,
  calculateAdjustedWinRate,
  calculateTrackerStatistics,
  countActiveFilters,
  filterDuelRecords,
  resolveAutoTurnOrder,
  sortDuelRecordsByPlayedAtDesc,
  summarizeWinLoss,
} from "./stats";
import {
  DEFAULT_TRACKER_FILTER,
  type DuelRecord,
  duelRecordSchema,
  duelTagNameSchema,
  type OpponentAliasRule,
  type PlayerDeck,
  playerDeckSchema,
} from "./types";

const sampleDecks: PlayerDeck[] = [
  {
    id: "deck-se",
    name: "スネークアイ",
    memo: "誘発15枚型",
    aliases: ["スネ"],
    pinned: true,
    preferSecond: false,
    archived: false,
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "deck-tp",
    name: "天盃龍",
    memo: "後攻捲り特化",
    aliases: ["てんぱい"],
    pinned: false,
    preferSecond: true,
    archived: true,
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-20T00:00:00.000Z",
  },
];

function createRecord(overrides: Partial<DuelRecord> = {}): DuelRecord {
  return {
    id: "rec-1",
    sheetId: "sheet-1",
    playedAt: "2026-11-25T10:00:00.000Z",
    matchType: "ranked",
    rank: "マスター3",
    rating: null,
    dp: null,
    playerDeckId: "deck-se",
    playerDeckName: "スネークアイ",
    opponentDeck: "天盃龍",
    opponentDeckSize: null,
    coinFlip: "heads",
    turnOrder: "first",
    result: "win",
    tags: [],
    memo: "",
    updatedAt: "2026-11-25T10:00:00.000Z",
    ...overrides,
  };
}

describe("tracker domain schemas", () => {
  it("有効な自分のデッキと対戦ログを検証できる", () => {
    expect(playerDeckSchema.safeParse(sampleDecks[0]).success).toBe(true);
    expect(duelRecordSchema.safeParse(createRecord()).success).toBe(true);
  });

  it("タグ名の先頭 # や空文字・40文字超を拒否する", () => {
    expect(duelTagNameSchema.safeParse("増G通った").success).toBe(true);
    expect(duelTagNameSchema.safeParse("#増G通った").success).toBe(false);
    expect(duelTagNameSchema.safeParse("   ").success).toBe(false);
    expect(duelTagNameSchema.safeParse("a".repeat(41)).success).toBe(false);
  });

  it("相手デッキ枚数が 40〜60 の範囲外なら拒否する", () => {
    expect(
      duelRecordSchema.safeParse(createRecord({ opponentDeckSize: 40 }))
        .success,
    ).toBe(true);
    expect(
      duelRecordSchema.safeParse(createRecord({ opponentDeckSize: 39 }))
        .success,
    ).toBe(false);
    expect(
      duelRecordSchema.safeParse(createRecord({ opponentDeckSize: 61 }))
        .success,
    ).toBe(false);
  });
});

describe("resolveAutoTurnOrder", () => {
  it("通常デッキはコイン表で先攻、コイン裏で後攻へ自動設定する", () => {
    expect(resolveAutoTurnOrder("heads", "unknown", false, false)).toBe(
      "first",
    );
    expect(resolveAutoTurnOrder("tails", "unknown", false, false)).toBe(
      "second",
    );
  });

  it("後手デッキ指定時はコイン表でも自動で後攻にする", () => {
    expect(resolveAutoTurnOrder("heads", "unknown", true, false)).toBe(
      "second",
    );
  });

  it("ユーザーが既に先後を手動選択済みの場合はコイントス変更で上書きしない", () => {
    expect(resolveAutoTurnOrder("heads", "second", false, true)).toBe("second");
    expect(resolveAutoTurnOrder("tails", "first", false, true)).toBe("first");
  });
});

describe("filterDuelRecords & countActiveFilters", () => {
  const now = new Date("2026-11-25T12:00:00.000Z");

  const records: DuelRecord[] = [
    createRecord({
      id: "r1",
      sheetId: "sheet-1",
      playedAt: "2026-11-25T11:30:00.000Z", // 30分前
      matchType: "ranked",
      turnOrder: "first",
      opponentDeck: "スネークアイ",
      tags: ["誘発貫通"],
    }),
    createRecord({
      id: "r2",
      sheetId: "sheet-1",
      playedAt: "2026-11-25T09:00:00.000Z", // 3時間前
      matchType: "dc",
      turnOrder: "second",
      opponentDeck: "天盃龍",
      tags: ["事故"],
    }),
    createRecord({
      id: "r3",
      sheetId: "sheet-2",
      playedAt: "2026-11-20T10:00:00.000Z", // 5日前
      matchType: "rating",
      turnOrder: "first",
      opponentDeck: "Ｒ－ＡＣＥ",
      tags: ["誘発貫通"],
    }),
  ];

  it("複数シート・複数種別・期間プリセット・タグ・直近N戦で正確に絞り込める", () => {
    expect(
      filterDuelRecords(
        records,
        {
          ...DEFAULT_TRACKER_FILTER,
          sheetIds: ["sheet-1"],
          periodPreset: "1h",
        },
        now,
      ).map((r) => r.id),
    ).toEqual(["r1"]);

    expect(
      filterDuelRecords(
        records,
        {
          ...DEFAULT_TRACKER_FILTER,
          sheetIds: ["sheet-1", "sheet-2"],
          matchTypes: ["ranked", "rating"],
          tag: "誘発貫通",
        },
        now,
      ).map((r) => r.id),
    ).toEqual(["r1", "r3"]);

    expect(
      filterDuelRecords(
        records,
        {
          ...DEFAULT_TRACKER_FILTER,
          recentCount: 2,
        },
        now,
      ).map((r) => r.id),
    ).toEqual(["r1", "r2"]);

    // this_month / custom / turnOrder / playerDeckId / opponentQuery フィルタ
    expect(
      filterDuelRecords(
        records,
        {
          ...DEFAULT_TRACKER_FILTER,
          periodPreset: "this_month",
          turnOrder: "first",
          opponentQuery: "r-ace",
        },
        now,
      ).map((r) => r.id),
    ).toEqual(["r3"]);

    expect(
      filterDuelRecords(
        records,
        {
          ...DEFAULT_TRACKER_FILTER,
          periodPreset: "custom",
          customStart: "2026-11-25T00:00:00.000Z",
          customEnd: "2026-11-25T10:00:00.000Z",
        },
        now,
      ).map((r) => r.id),
    ).toEqual(["r2"]);
  });

  it("適用中のフィルタ数を正確にカウントする", () => {
    expect(countActiveFilters(DEFAULT_TRACKER_FILTER)).toBe(0);
    expect(
      countActiveFilters({
        ...DEFAULT_TRACKER_FILTER,
        matchTypes: ["ranked"],
        turnOrder: "first",
        periodPreset: "2h",
        recentCount: 20,
      }),
    ).toBe(4);
  });

  it("sortDuelRecordsByPlayedAtDesc は新しい順で並べる", () => {
    const sorted = sortDuelRecordsByPlayedAtDesc([
      records[2] as DuelRecord,
      records[0] as DuelRecord,
      records[1] as DuelRecord,
    ]);
    expect(sorted.map((r) => r.id)).toEqual(["r1", "r2", "r3"]);
  });
});

describe("calculateAdjustedWinRate & applyOpponentAliasRules", () => {
  it("先攻・後攻の両方に試合がある場合は平均を補正勝率として返す", () => {
    const first = summarizeWinLoss([
      createRecord({ id: "1", result: "win" }),
      createRecord({ id: "2", result: "win" }),
      createRecord({ id: "3", result: "win" }),
      createRecord({ id: "4", result: "lose" }),
    ]); // 75%
    const second = summarizeWinLoss([
      createRecord({ id: "5", result: "win" }),
      createRecord({ id: "6", result: "lose" }),
    ]); // 50%

    expect(calculateAdjustedWinRate(first, second)).toBeCloseTo(0.625, 5);
    expect(calculateAdjustedWinRate(first, summarizeWinLoss([]))).toBeNull();
  });

  it("分類ルールに一致する対面テーマ名を指定の分類先へ統合する", () => {
    const rules: OpponentAliasRule[] = [
      {
        id: "rule-1",
        from: "デモンスミススネークアイ",
        to: "スネークアイ",
        updatedAt: "2026-11-25T00:00:00.000Z",
      },
    ];
    expect(applyOpponentAliasRules("デモンスミススネークアイ", rules)).toBe(
      "スネークアイ",
    );
    expect(applyOpponentAliasRules("天盃龍", rules)).toBe("天盃龍");
  });
});

describe("calculateTrackerStatistics", () => {
  it("補正勝率・不明対面の推定補正・少数デッキ集約・タグ別勝率を集計できる", () => {
    const records: DuelRecord[] = [
      // 先攻・勝ち vs 不明（2戦）
      createRecord({
        id: "r1",
        opponentDeck: "不明",
        coinFlip: "heads",
        turnOrder: "first",
        result: "win",
        tags: ["展開成功"],
      }),
      createRecord({
        id: "r2",
        opponentDeck: "不明",
        coinFlip: "heads",
        turnOrder: "first",
        result: "win",
        tags: ["展開成功"],
      }),
      // 後攻 vs 天盃龍（2戦：後攻判明分の 2/3）
      createRecord({
        id: "r3",
        opponentDeck: "天盃龍",
        coinFlip: "tails",
        turnOrder: "second",
        result: "lose",
        tags: ["事故"],
      }),
      createRecord({
        id: "r4",
        opponentDeck: "天盃龍",
        coinFlip: "tails",
        turnOrder: "second",
        result: "win",
      }),
      // 後攻 vs ユベル（1戦：後攻判明分の 1/3）
      createRecord({
        id: "r5",
        opponentDeck: "ユベル",
        coinFlip: "tails",
        turnOrder: "second",
        result: "lose",
        tags: ["事故"],
      }),
    ];

    const stats = calculateTrackerStatistics(records, sampleDecks, {
      estimateUnknown: true,
      minorDeckThreshold: 1,
    });

    // 全体: 3勝2敗 (60%)、先攻 2/2 (100%)、後攻 1/3 (33.3%) → 補正勝率 = (1 + 1/3)/2 = 2/3
    expect(stats.overall.winRate).toBeCloseTo(0.6, 5);
    expect(stats.adjustedWinRate).toBeCloseTo(2 / 3, 5);

    // 推定補正が適用され、「不明」2戦が後攻分布（天盃龍 2/3, ユベル 1/3）で按分される
    expect(stats.estimatedApplied).toBe(true);
    expect(stats.unknownOpponentCount).toBe(2);
    expect(stats.byOpponent.some((m) => m.opponentDeck === "不明")).toBe(false);

    const tenpai = stats.byOpponent.find((m) => m.opponentDeck === "天盃龍");
    expect(tenpai?.overall.total).toBe(2);
    expect(tenpai?.estimatedTotal).toBeCloseTo(2 + 2 * (2 / 3), 5);

    // 1戦以下のユベルは「その他（1戦以下）」に集約される
    const minor = stats.byOpponent.find((m) => m.isMinorGroup);
    expect(minor?.opponentDeck).toBe("その他（1戦以下）");
    expect(minor?.overall.total).toBe(1);
    expect(minor?.estimatedTotal).toBeCloseTo(1 + 2 * (1 / 3), 5);

    // タグ別統計
    expect(stats.byTag).toHaveLength(2);
    const accident = stats.byTag.find((t) => t.tag === "事故");
    expect(accident?.overall.total).toBe(2);
    expect(accident?.overall.winRate).toBe(0);
    expect(accident?.occurrenceRate).toBeCloseTo(0.4, 5);
  });

  it("コイン不明・未登録デッキ・分類ルール統合を含む場合も安全に集計する", () => {
    expect(resolveAutoTurnOrder("unknown", "unknown", false, false)).toBe(
      "unknown",
    );
    const records: DuelRecord[] = [
      createRecord({
        id: "u1",
        playerDeckId: "deleted-deck",
        playerDeckName: "旧デッキ",
        opponentDeck: "デモンスミススネークアイ",
        coinFlip: "unknown",
        turnOrder: "unknown",
        result: "win",
      }),
      createRecord({
        id: "u2",
        playerDeckId: "deck-se",
        playerDeckName: "スネークアイ",
        opponentDeck: "スネークアイ",
        coinFlip: "heads",
        turnOrder: "first",
        result: "lose",
      }),
    ];
    const stats = calculateTrackerStatistics(records, sampleDecks, {
      aliasRules: [
        {
          id: "rule-1",
          from: "デモンスミススネークアイ",
          to: "スネークアイ",
          updatedAt: "2026-11-25T00:00:00.000Z",
        },
      ],
    });
    expect(stats.coin.unknown).toBe(1);
    expect(stats.byOpponent).toHaveLength(1);
    expect(stats.byOpponent[0]?.overall.total).toBe(2);
    expect(
      stats.byPlayerDeck.find((d) => d.id === "deleted-deck")?.archived,
    ).toBe(true);
  });
});
