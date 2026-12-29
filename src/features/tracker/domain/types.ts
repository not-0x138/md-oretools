import { z } from "zod";

export const matchTypeSchema = z.enum([
  "ranked",
  "rating",
  "dc",
  "room",
  "other",
]);
export type MatchType = z.infer<typeof matchTypeSchema>;

export const coinFlipSchema = z.enum(["unknown", "heads", "tails"]);
export type CoinFlip = z.infer<typeof coinFlipSchema>;

export const turnOrderSchema = z.enum(["unknown", "first", "second"]);
export type TurnOrder = z.infer<typeof turnOrderSchema>;

export const duelResultSchema = z.enum(["win", "lose"]);
export type DuelResult = z.infer<typeof duelResultSchema>;

export const duelSheetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  archived: z.boolean().default(false),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type DuelSheet = z.infer<typeof duelSheetSchema>;

export const playerDeckSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  memo: z.string().default(""),
  aliases: z.array(z.string().trim().min(1)).default([]),
  pinned: z.boolean().default(false),
  preferSecond: z.boolean().default(false),
  archived: z.boolean().default(false),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type PlayerDeck = z.infer<typeof playerDeckSchema>;

export const opponentDeckMasterSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  aliases: z.array(z.string().trim().min(1)).default([]),
  pinned: z.boolean().default(false),
  hidden: z.boolean().default(false),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type OpponentDeckMaster = z.infer<typeof opponentDeckMasterSchema>;

export const duelTagNameSchema = z
  .string()
  .trim()
  .min(1, "タグ名を入力してください")
  .max(40, "タグ名は40文字以内で入力してください")
  .refine((value) => !value.startsWith("#"), {
    message: "先頭に # を付けずに入力してください",
  });

export const duelTagSchema = z.object({
  id: z.string().min(1),
  name: duelTagNameSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type DuelTag = z.infer<typeof duelTagSchema>;

export const opponentAliasRuleSchema = z.object({
  id: z.string().min(1),
  from: z.string().trim().min(1),
  to: z.string().trim().min(1),
  updatedAt: z.iso.datetime(),
});
export type OpponentAliasRule = z.infer<typeof opponentAliasRuleSchema>;

export const duelRecordSchema = z.object({
  id: z.string().min(1),
  sheetId: z.string().min(1),
  playedAt: z.iso.datetime(),
  matchType: matchTypeSchema,
  rank: z.string().trim().default(""),
  rating: z.number().finite().nullable().default(null),
  dp: z.number().finite().nullable().default(null),
  playerDeckId: z.string().min(1),
  playerDeckName: z.string().trim().min(1),
  opponentDeck: z.string().trim().min(1),
  opponentDeckSize: z.number().int().min(40).max(60).nullable().default(null),
  coinFlip: coinFlipSchema,
  turnOrder: turnOrderSchema,
  result: duelResultSchema,
  tags: z.array(z.string().trim().min(1)).default([]),
  memo: z.string().max(500).default(""),
  updatedAt: z.iso.datetime(),
});
export type DuelRecord = z.infer<typeof duelRecordSchema>;

export type PeriodPreset =
  | "all"
  | "1h"
  | "2h"
  | "3h"
  | "6h"
  | "12h"
  | "1d"
  | "2d"
  | "3d"
  | "7d"
  | "14d"
  | "30d"
  | "this_month"
  | "custom";

export interface TrackerFilter {
  sheetIds: string[];
  matchTypes: MatchType[];
  turnOrder: "all" | "first" | "second";
  playerDeckId: string;
  opponentQuery: string;
  tag: string;
  periodPreset: PeriodPreset;
  customStart: string;
  customEnd: string;
  recentCount: number | null;
}

export const DEFAULT_TRACKER_FILTER: TrackerFilter = {
  sheetIds: [],
  matchTypes: [],
  turnOrder: "all",
  playerDeckId: "all",
  opponentQuery: "",
  tag: "all",
  periodPreset: "all",
  customStart: "",
  customEnd: "",
  recentCount: null,
};

export interface WinLossSummary {
  total: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface CoinSummary {
  total: number;
  knownTotal: number;
  heads: number;
  tails: number;
  unknown: number;
  headsRate: number;
  firstRate: number;
  headsWinLoss: WinLossSummary;
  tailsWinLoss: WinLossSummary;
  firstWhenHeadsCount: number;
  firstWhenHeadsRate: number;
}

export interface DeckStatRow {
  id: string;
  name: string;
  archived: boolean;
  overall: WinLossSummary;
  adjustedWinRate: number | null;
  first: WinLossSummary;
  second: WinLossSummary;
}

export interface MatchupStatRow {
  opponentDeck: string;
  overall: WinLossSummary;
  adjustedWinRate: number | null;
  first: WinLossSummary;
  second: WinLossSummary;
  encounterRate: number;
  estimatedTotal?: number;
  estimatedEncounterRate?: number;
  isMinorGroup?: boolean;
}

export interface TagStatRow {
  tag: string;
  overall: WinLossSummary;
  occurrenceRate: number;
}

export interface StatsCalculationOptions {
  aliasRules?: readonly OpponentAliasRule[];
  minorDeckThreshold?: number;
  estimateUnknown?: boolean;
}

export interface TrackerStatistics {
  overall: WinLossSummary;
  adjustedWinRate: number | null;
  first: WinLossSummary;
  second: WinLossSummary;
  coin: CoinSummary;
  byPlayerDeck: DeckStatRow[];
  byOpponent: MatchupStatRow[];
  byTag: TagStatRow[];
  unknownOpponentCount: number;
  estimatedApplied: boolean;
}

export type HistoryColumnKey =
  | "result"
  | "playerDeck"
  | "opponentDeck"
  | "opponentDeckSize"
  | "turnOrder"
  | "coinFlip"
  | "matchType"
  | "rankOrScore"
  | "playedAt"
  | "tags"
  | "memo";

export const DEFAULT_HISTORY_COLUMNS: Record<HistoryColumnKey, boolean> = {
  result: true,
  playerDeck: true,
  opponentDeck: true,
  opponentDeckSize: false,
  turnOrder: true,
  coinFlip: true,
  matchType: true,
  rankOrScore: true,
  playedAt: true,
  tags: true,
  memo: true,
};

export const HISTORY_COLUMN_LABELS: Record<HistoryColumnKey, string> = {
  result: "勝敗",
  playerDeck: "自分デッキ",
  opponentDeck: "相手デッキ",
  opponentDeckSize: "相手枚数",
  turnOrder: "先後",
  coinFlip: "コイン",
  matchType: "種別",
  rankOrScore: "ランク/レート/DP",
  playedAt: "日時",
  tags: "タグ",
  memo: "メモ",
};

export const DEFAULT_SHEET_NAME = "シート1";
export const UNKNOWN_OPPONENT_LABEL = "不明";
export const MINOR_GROUP_LABEL = "その他";

export const MATCH_TYPE_OPTIONS: readonly {
  value: MatchType;
  label: string;
}[] = [
  { value: "ranked", label: "ランクマッチ" },
  { value: "rating", label: "レート戦" },
  { value: "dc", label: "DC" },
  { value: "room", label: "ルームマッチ" },
  { value: "other", label: "その他" },
];

export const MATCH_TYPE_LABELS: Record<MatchType, string> = {
  ranked: "ランクマッチ",
  rating: "レート戦",
  dc: "DC",
  room: "ルームマッチ",
  other: "その他",
};

export const PERIOD_PRESET_OPTIONS: readonly {
  value: PeriodPreset;
  label: string;
}[] = [
  { value: "all", label: "全期間" },
  { value: "1h", label: "1h" },
  { value: "2h", label: "2h" },
  { value: "3h", label: "3h" },
  { value: "6h", label: "6h" },
  { value: "12h", label: "12h" },
  { value: "1d", label: "1d" },
  { value: "2d", label: "2d" },
  { value: "3d", label: "3d" },
  { value: "7d", label: "7d" },
  { value: "14d", label: "14d" },
  { value: "30d", label: "30d" },
  { value: "this_month", label: "今月" },
  { value: "custom", label: "指定" },
];

export const RECENT_COUNT_PRESETS: readonly number[] = [10, 20, 30, 50, 100];

export const RANK_PRESETS: readonly string[] = [
  "マスター1",
  "マスター2",
  "マスター3",
  "マスター4",
  "マスター5",
  "ダイヤモンド1",
  "ダイヤモンド2",
  "ダイヤモンド3",
  "ダイヤモンド4",
  "ダイヤモンド5",
  "プラチナ1",
  "プラチナ2",
  "プラチナ3",
  "プラチナ4",
  "プラチナ5",
  "ゴールド1",
  "ゴールド2",
  "ゴールド3",
  "ゴールド4",
  "ゴールド5",
  "シルバー1",
  "シルバー2",
  "シルバー3",
  "シルバー4",
  "シルバー5",
  "ブロンズ1",
  "ブロンズ2",
  "ブロンズ3",
  "ブロンズ4",
  "ブロンズ5",
  "ルーキー1",
  "ルーキー2",
];
