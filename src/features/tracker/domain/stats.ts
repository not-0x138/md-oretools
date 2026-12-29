import { normalizeDeckSearchText } from "./deckSearch";
import {
  type CoinFlip,
  type CoinSummary,
  type DeckStatRow,
  type DuelRecord,
  type MatchupStatRow,
  MINOR_GROUP_LABEL,
  type OpponentAliasRule,
  type PeriodPreset,
  type PlayerDeck,
  type StatsCalculationOptions,
  type TagStatRow,
  type TrackerFilter,
  type TrackerStatistics,
  type TurnOrder,
  UNKNOWN_OPPONENT_LABEL,
  type WinLossSummary,
} from "./types";

const PERIOD_MS_MAP: Partial<Record<PeriodPreset, number>> = {
  "1h": 1 * 60 * 60 * 1000,
  "2h": 2 * 60 * 60 * 1000,
  "3h": 3 * 60 * 60 * 1000,
  "6h": 6 * 60 * 60 * 1000,
  "12h": 12 * 60 * 60 * 1000,
  "1d": 24 * 60 * 60 * 1000,
  "2d": 2 * 24 * 60 * 60 * 1000,
  "3d": 3 * 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "14d": 14 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

/**
 * コイントス選択時の先攻・後攻自動連動ロジック。
 * ユーザーがすでに先攻/後攻を手動選択済みの場合は上書きせず尊重する。
 */
export function resolveAutoTurnOrder(
  coinFlip: CoinFlip,
  currentTurnOrder: TurnOrder,
  preferSecond: boolean,
  isTurnOrderManuallySet: boolean,
): TurnOrder {
  if (isTurnOrderManuallySet && currentTurnOrder !== "unknown") {
    return currentTurnOrder;
  }
  if (coinFlip === "heads") {
    return preferSecond ? "second" : "first";
  }
  if (coinFlip === "tails") {
    return "second";
  }
  return currentTurnOrder;
}

export function sortDuelRecordsByPlayedAtDesc(
  records: readonly DuelRecord[],
): DuelRecord[] {
  return [...records].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
}

export function countActiveFilters(filter: TrackerFilter): number {
  let count = 0;
  if (filter.matchTypes.length > 0) count += 1;
  if (filter.turnOrder !== "all") count += 1;
  if (filter.playerDeckId !== "all") count += 1;
  if (filter.opponentQuery.trim().length > 0) count += 1;
  if (filter.tag !== "all") count += 1;
  if (filter.periodPreset !== "all") count += 1;
  if (filter.recentCount !== null && filter.recentCount > 0) count += 1;
  return count;
}

function matchesPeriod(
  playedAtIso: string,
  filter: TrackerFilter,
  now: Date,
): boolean {
  if (filter.periodPreset === "all") {
    return true;
  }
  const playedAtMs = Date.parse(playedAtIso);
  if (Number.isNaN(playedAtMs)) {
    return false;
  }

  if (filter.periodPreset === "this_month") {
    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
      0,
      0,
      0,
      0,
    ).getTime();
    return playedAtMs >= startOfMonth && playedAtMs <= now.getTime();
  }

  if (filter.periodPreset === "custom") {
    if (filter.customStart) {
      const startMs = Date.parse(filter.customStart);
      if (!Number.isNaN(startMs) && playedAtMs < startMs) {
        return false;
      }
    }
    if (filter.customEnd) {
      const endMs = Date.parse(filter.customEnd);
      if (!Number.isNaN(endMs) && playedAtMs > endMs) {
        return false;
      }
    }
    return true;
  }

  const windowMs = PERIOD_MS_MAP[filter.periodPreset];
  if (windowMs === undefined) {
    return true;
  }
  return playedAtMs >= now.getTime() - windowMs;
}

export function filterDuelRecords(
  records: readonly DuelRecord[],
  filter: TrackerFilter,
  now: Date = new Date(),
): DuelRecord[] {
  const normalizedQuery = normalizeDeckSearchText(filter.opponentQuery);
  const sheetIdSet =
    filter.sheetIds.length > 0 ? new Set(filter.sheetIds) : null;
  const matchTypeSet =
    filter.matchTypes.length > 0 ? new Set(filter.matchTypes) : null;

  const sorted = sortDuelRecordsByPlayedAtDesc(records);

  const filtered = sorted.filter((record) => {
    if (sheetIdSet && !sheetIdSet.has(record.sheetId)) {
      return false;
    }
    if (matchTypeSet && !matchTypeSet.has(record.matchType)) {
      return false;
    }
    if (filter.turnOrder !== "all" && record.turnOrder !== filter.turnOrder) {
      return false;
    }
    if (
      filter.playerDeckId !== "all" &&
      record.playerDeckId !== filter.playerDeckId
    ) {
      return false;
    }
    if (
      normalizedQuery.length > 0 &&
      !normalizeDeckSearchText(record.opponentDeck).includes(normalizedQuery)
    ) {
      return false;
    }
    if (filter.tag !== "all" && !record.tags.includes(filter.tag)) {
      return false;
    }
    if (!matchesPeriod(record.playedAt, filter, now)) {
      return false;
    }
    return true;
  });

  if (filter.recentCount !== null && filter.recentCount > 0) {
    return filtered.slice(0, filter.recentCount);
  }
  return filtered;
}

export function summarizeWinLoss(
  records: readonly DuelRecord[],
): WinLossSummary {
  const total = records.length;
  if (total === 0) {
    return { total: 0, wins: 0, losses: 0, winRate: 0 };
  }

  let wins = 0;
  for (const record of records) {
    if (record.result === "win") {
      wins += 1;
    }
  }

  return {
    total,
    wins,
    losses: total - wins,
    winRate: wins / total,
  };
}

/**
 * 先攻・後攻が 50:50 だった場合の期待勝率（補正勝率）。
 * 先攻・後攻いずれかの試合数が 0 の場合は算出不可として null を返す。
 */
export function calculateAdjustedWinRate(
  first: WinLossSummary,
  second: WinLossSummary,
): number | null {
  if (first.total === 0 || second.total === 0) {
    return null;
  }
  return (first.winRate + second.winRate) / 2;
}

export function applyOpponentAliasRules(
  opponentDeck: string,
  rules: readonly OpponentAliasRule[],
): string {
  const normalizedTarget = normalizeDeckSearchText(opponentDeck);
  for (const rule of rules) {
    if (normalizeDeckSearchText(rule.from) === normalizedTarget) {
      return rule.to;
    }
  }
  return opponentDeck;
}

function summarizeCoin(records: readonly DuelRecord[]): CoinSummary {
  const headsRecords: DuelRecord[] = [];
  const tailsRecords: DuelRecord[] = [];
  let unknown = 0;
  let firstWhenHeadsCount = 0;
  let firstCount = 0;
  let knownTurnCount = 0;

  for (const record of records) {
    if (record.turnOrder === "first") {
      firstCount += 1;
      knownTurnCount += 1;
    } else if (record.turnOrder === "second") {
      knownTurnCount += 1;
    }

    if (record.coinFlip === "heads") {
      headsRecords.push(record);
      if (record.turnOrder === "first") {
        firstWhenHeadsCount += 1;
      }
    } else if (record.coinFlip === "tails") {
      tailsRecords.push(record);
    } else {
      unknown += 1;
    }
  }

  const total = records.length;
  const heads = headsRecords.length;
  const tails = tailsRecords.length;
  const knownTotal = heads + tails;

  return {
    total,
    knownTotal,
    heads,
    tails,
    unknown,
    headsRate: knownTotal === 0 ? 0 : heads / knownTotal,
    firstRate: knownTurnCount === 0 ? 0 : firstCount / knownTurnCount,
    headsWinLoss: summarizeWinLoss(headsRecords),
    tailsWinLoss: summarizeWinLoss(tailsRecords),
    firstWhenHeadsCount,
    firstWhenHeadsRate: heads === 0 ? 0 : firstWhenHeadsCount / heads,
  };
}

function splitTurnOrder(records: readonly DuelRecord[]): {
  first: WinLossSummary;
  second: WinLossSummary;
} {
  const firstRecords: DuelRecord[] = [];
  const secondRecords: DuelRecord[] = [];

  for (const record of records) {
    if (record.turnOrder === "first") {
      firstRecords.push(record);
    } else if (record.turnOrder === "second") {
      secondRecords.push(record);
    }
  }

  return {
    first: summarizeWinLoss(firstRecords),
    second: summarizeWinLoss(secondRecords),
  };
}

function compareStatRows(
  a: { overall: WinLossSummary; label: string; isMinorGroup?: boolean },
  b: { overall: WinLossSummary; label: string; isMinorGroup?: boolean },
): number {
  if (Boolean(a.isMinorGroup) !== Boolean(b.isMinorGroup)) {
    return a.isMinorGroup ? 1 : -1;
  }
  if (b.overall.total !== a.overall.total) {
    return b.overall.total - a.overall.total;
  }
  if (b.overall.winRate !== a.overall.winRate) {
    return b.overall.winRate - a.overall.winRate;
  }
  return a.label.localeCompare(b.label, "ja");
}

export function calculateTrackerStatistics(
  records: readonly DuelRecord[],
  decks: readonly PlayerDeck[],
  options: StatsCalculationOptions = {},
): TrackerStatistics {
  const aliasRules = options.aliasRules ?? [];
  const minorDeckThreshold = options.minorDeckThreshold ?? 0;
  const estimateUnknown = options.estimateUnknown ?? false;

  const deckMap = new Map<string, PlayerDeck>(
    decks.map((deck) => [deck.id, deck]),
  );

  const byDeckRecords = new Map<string, DuelRecord[]>();
  const byOpponentRecords = new Map<string, DuelRecord[]>();
  const byTagRecords = new Map<string, DuelRecord[]>();

  let unknownOpponentCount = 0;

  for (const record of records) {
    const deckGroup = byDeckRecords.get(record.playerDeckId);
    if (deckGroup) {
      deckGroup.push(record);
    } else {
      byDeckRecords.set(record.playerDeckId, [record]);
    }

    const mappedOpponent = applyOpponentAliasRules(
      record.opponentDeck,
      aliasRules,
    );
    if (mappedOpponent === UNKNOWN_OPPONENT_LABEL) {
      unknownOpponentCount += 1;
    }
    const oppGroup = byOpponentRecords.get(mappedOpponent);
    if (oppGroup) {
      oppGroup.push(record);
    } else {
      byOpponentRecords.set(mappedOpponent, [record]);
    }

    const uniqueTags = new Set(record.tags);
    for (const tag of uniqueTags) {
      const tagGroup = byTagRecords.get(tag);
      if (tagGroup) {
        tagGroup.push(record);
      } else {
        byTagRecords.set(tag, [record]);
      }
    }
  }

  const byPlayerDeck: DeckStatRow[] = [];
  for (const [deckId, groupRecords] of byDeckRecords) {
    const registered = deckMap.get(deckId);
    const fallbackName = groupRecords[0]?.playerDeckName ?? "不明なデッキ";
    const { first, second } = splitTurnOrder(groupRecords);
    byPlayerDeck.push({
      id: deckId,
      name: registered ? registered.name : fallbackName,
      archived: registered ? registered.archived : true,
      overall: summarizeWinLoss(groupRecords),
      adjustedWinRate: calculateAdjustedWinRate(first, second),
      first,
      second,
    });
  }
  byPlayerDeck.sort((a, b) =>
    compareStatRows(
      { overall: a.overall, label: a.name },
      { overall: b.overall, label: b.name },
    ),
  );

  // 推定補正用: 後攻で判明した相手デッキの分布（後攻で不明以外の試合数）を集計する
  const secondKnownCounts = new Map<string, number>();
  let totalSecondKnown = 0;
  if (estimateUnknown && unknownOpponentCount > 0) {
    for (const [oppName, groupRecords] of byOpponentRecords) {
      if (oppName === UNKNOWN_OPPONENT_LABEL) {
        continue;
      }
      const secondCount = groupRecords.filter(
        (r) => r.turnOrder === "second",
      ).length;
      if (secondCount > 0) {
        secondKnownCounts.set(oppName, secondCount);
        totalSecondKnown += secondCount;
      }
    }
  }
  const canApplyEstimate =
    estimateUnknown && unknownOpponentCount > 0 && totalSecondKnown > 0;

  const totalMatches = records.length;
  const rawOpponentRows: MatchupStatRow[] = [];
  const minorRecords: DuelRecord[] = [];
  let minorEstimatedTotal = 0;

  for (const [opponentDeck, groupRecords] of byOpponentRecords) {
    if (canApplyEstimate && opponentDeck === UNKNOWN_OPPONENT_LABEL) {
      continue;
    }

    const secondShare =
      canApplyEstimate && totalSecondKnown > 0
        ? (secondKnownCounts.get(opponentDeck) ?? 0) / totalSecondKnown
        : 0;
    const estimatedTotal = canApplyEstimate
      ? groupRecords.length + unknownOpponentCount * secondShare
      : undefined;

    if (
      minorDeckThreshold > 0 &&
      opponentDeck !== UNKNOWN_OPPONENT_LABEL &&
      groupRecords.length <= minorDeckThreshold
    ) {
      minorRecords.push(...groupRecords);
      if (estimatedTotal !== undefined) {
        minorEstimatedTotal += estimatedTotal;
      }
      continue;
    }

    const { first, second } = splitTurnOrder(groupRecords);
    rawOpponentRows.push({
      opponentDeck,
      overall: summarizeWinLoss(groupRecords),
      adjustedWinRate: calculateAdjustedWinRate(first, second),
      first,
      second,
      encounterRate:
        totalMatches === 0 ? 0 : groupRecords.length / totalMatches,
      estimatedTotal,
      estimatedEncounterRate:
        estimatedTotal !== undefined && totalMatches > 0
          ? estimatedTotal / totalMatches
          : undefined,
    });
  }

  if (minorRecords.length > 0) {
    const { first, second } = splitTurnOrder(minorRecords);
    rawOpponentRows.push({
      opponentDeck: `${MINOR_GROUP_LABEL}（${minorDeckThreshold}戦以下）`,
      overall: summarizeWinLoss(minorRecords),
      adjustedWinRate: calculateAdjustedWinRate(first, second),
      first,
      second,
      encounterRate:
        totalMatches === 0 ? 0 : minorRecords.length / totalMatches,
      estimatedTotal: canApplyEstimate ? minorEstimatedTotal : undefined,
      estimatedEncounterRate:
        canApplyEstimate && totalMatches > 0
          ? minorEstimatedTotal / totalMatches
          : undefined,
      isMinorGroup: true,
    });
  }

  rawOpponentRows.sort((a, b) =>
    compareStatRows(
      {
        overall: a.overall,
        label: a.opponentDeck,
        isMinorGroup: a.isMinorGroup,
      },
      {
        overall: b.overall,
        label: b.opponentDeck,
        isMinorGroup: b.isMinorGroup,
      },
    ),
  );

  const byTag: TagStatRow[] = [];
  for (const [tag, groupRecords] of byTagRecords) {
    byTag.push({
      tag,
      overall: summarizeWinLoss(groupRecords),
      occurrenceRate:
        totalMatches === 0 ? 0 : groupRecords.length / totalMatches,
    });
  }
  byTag.sort((a, b) =>
    compareStatRows(
      { overall: a.overall, label: a.tag },
      { overall: b.overall, label: b.tag },
    ),
  );

  const { first, second } = splitTurnOrder(records);

  return {
    overall: summarizeWinLoss(records),
    adjustedWinRate: calculateAdjustedWinRate(first, second),
    first,
    second,
    coin: summarizeCoin(records),
    byPlayerDeck,
    byOpponent: rawOpponentRows,
    byTag,
    unknownOpponentCount,
    estimatedApplied: canApplyEstimate,
  };
}
