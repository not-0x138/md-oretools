import {
  Coins,
  Filter,
  Plus,
  RotateCcw,
  Shield,
  Swords,
  Tag,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { countActiveFilters } from "../domain/stats";
import {
  DEFAULT_TRACKER_FILTER,
  type DuelSheet,
  type DuelTag,
  MATCH_TYPE_OPTIONS,
  type MatchType,
  type OpponentAliasRule,
  PERIOD_PRESET_OPTIONS,
  type PeriodPreset,
  type PlayerDeck,
  RECENT_COUNT_PRESETS,
  type TrackerFilter,
  type TrackerStatistics,
  type WinLossSummary,
} from "../domain/types";
import { formatPercent, WinRateBar, WinRateRing } from "./WinRateBar";

interface TrackerStatsPanelProps {
  sheets: readonly DuelSheet[];
  decks: readonly PlayerDeck[];
  tags: readonly DuelTag[];
  aliasRules: readonly OpponentAliasRule[];
  filter: TrackerFilter;
  onChangeFilter: (next: TrackerFilter) => void;
  minorDeckThreshold: number;
  onChangeMinorDeckThreshold: (value: number) => void;
  estimateUnknown: boolean;
  onChangeEstimateUnknown: (value: boolean) => void;
  onAddAliasRule: (
    from: string,
    to: string,
  ) => Promise<OpponentAliasRule | null>;
  onDeleteAliasRule: (id: string) => Promise<boolean>;
  onResetAliasRules: () => Promise<boolean>;
  stats: TrackerStatistics;
}

function formatRecordCount(summary: WinLossSummary): string {
  return `${summary.wins}勝 ${summary.losses}敗（${summary.total}戦）`;
}

export function TrackerStatsPanel({
  sheets,
  decks,
  tags,
  aliasRules,
  filter,
  onChangeFilter,
  minorDeckThreshold,
  onChangeMinorDeckThreshold,
  estimateUnknown,
  onChangeEstimateUnknown,
  onAddAliasRule,
  onDeleteAliasRule,
  onResetAliasRules,
  stats,
}: TrackerStatsPanelProps) {
  const [customRecentText, setCustomRecentText] = useState("");
  const [showCustomRecent, setShowCustomRecent] = useState(false);
  const [newRuleFrom, setNewRuleFrom] = useState("");
  const [newRuleTo, setNewRuleTo] = useState("");
  const [showRulesPanel, setShowRulesPanel] = useState(false);

  const activeFilterCount = countActiveFilters(filter);

  const toggleSheetSelection = (sheetId: string) => {
    const exists = filter.sheetIds.includes(sheetId);
    const nextIds = exists
      ? filter.sheetIds.filter((id) => id !== sheetId)
      : [...filter.sheetIds, sheetId];
    onChangeFilter({ ...filter, sheetIds: nextIds });
  };

  const toggleMatchType = (type: MatchType) => {
    const exists = filter.matchTypes.includes(type);
    const nextTypes = exists
      ? filter.matchTypes.filter((t) => t !== type)
      : [...filter.matchTypes, type];
    onChangeFilter({ ...filter, matchTypes: nextTypes });
  };

  const handleSelectPeriod = (preset: PeriodPreset) => {
    onChangeFilter({ ...filter, periodPreset: preset });
  };

  const handleResetFilters = () => {
    setShowCustomRecent(false);
    setCustomRecentText("");
    onChangeFilter({
      ...DEFAULT_TRACKER_FILTER,
      sheetIds: filter.sheetIds,
    });
  };

  const handleAddRule = async () => {
    const created = await onAddAliasRule(newRuleFrom, newRuleTo);
    if (created) {
      setNewRuleFrom("");
      setNewRuleTo("");
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. 集計対象シート選択（複数合算対応） */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 py-3">
          <div>
            <CardTitle className="text-sm">
              集計対象のシート（複数選択で合算）
            </CardTitle>
            <CardDescription className="text-xs">
              未選択の場合はすべてのシートを合算して集計します。
            </CardDescription>
          </div>
          <div className="flex gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() =>
                onChangeFilter({
                  ...filter,
                  sheetIds: sheets.map((s) => s.id),
                })
              }
            >
              全選択
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => onChangeFilter({ ...filter, sheetIds: [] })}
            >
              選択解除
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-1.5 pt-0 pb-3.5">
          {sheets.map((sheet) => {
            const selected = filter.sheetIds.includes(sheet.id);
            return (
              <Button
                key={sheet.id}
                type="button"
                size="sm"
                variant={selected ? "default" : "outline"}
                className="h-7 text-xs"
                onClick={() => toggleSheetSelection(sheet.id)}
              >
                {sheet.name}
                {sheet.archived ? "（アーカイブ）" : ""}
              </Button>
            );
          })}
        </CardContent>
      </Card>

      {/* 2. 絞り込み条件＋表示設定 */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm">絞り込み・集計設定</CardTitle>
            {activeFilterCount > 0 && (
              <Badge variant="default" className="text-[10px]">
                {activeFilterCount}件適用中
              </Badge>
            )}
          </div>
          {activeFilterCount > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-muted-foreground"
              onClick={handleResetFilters}
            >
              <X className="h-3.5 w-3.5" />
              絞り込みを解除
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3 pt-0 pb-4 text-xs">
          {/* 直近 N 戦 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 font-medium text-muted-foreground">
              直近
            </span>
            <Button
              type="button"
              size="sm"
              variant={
                filter.recentCount === null && !showCustomRecent
                  ? "default"
                  : "outline"
              }
              className="h-7 px-2.5 text-xs"
              onClick={() => {
                setShowCustomRecent(false);
                onChangeFilter({ ...filter, recentCount: null });
              }}
            >
              全件
            </Button>
            {RECENT_COUNT_PRESETS.map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={
                  !showCustomRecent && filter.recentCount === n
                    ? "default"
                    : "outline"
                }
                className="h-7 px-2.5 text-xs tabular-nums"
                onClick={() => {
                  setShowCustomRecent(false);
                  onChangeFilter({ ...filter, recentCount: n });
                }}
              >
                {n}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant={showCustomRecent ? "default" : "outline"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setShowCustomRecent(true)}
            >
              指定
            </Button>
            {showCustomRecent && (
              <Input
                aria-label="直近件数を指定"
                type="text"
                inputMode="numeric"
                placeholder="件数"
                value={customRecentText}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, "");
                  setCustomRecentText(digits);
                  const num = Number.parseInt(digits, 10);
                  onChangeFilter({
                    ...filter,
                    recentCount: Number.isInteger(num) && num > 0 ? num : null,
                  });
                }}
                className="h-7 w-20 text-xs"
              />
            )}
          </div>

          {/* 期間 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 font-medium text-muted-foreground">
              期間
            </span>
            {PERIOD_PRESET_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={
                  filter.periodPreset === opt.value ? "default" : "outline"
                }
                className="h-7 px-2 text-xs"
                onClick={() => handleSelectPeriod(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>

          {filter.periodPreset === "custom" && (
            <div className="flex flex-wrap items-center gap-2 pl-16">
              <Input
                aria-label="開始日時"
                type="datetime-local"
                value={filter.customStart}
                onChange={(e) =>
                  onChangeFilter({ ...filter, customStart: e.target.value })
                }
                className="h-8 w-48 text-xs"
              />
              <span className="text-muted-foreground">〜</span>
              <Input
                aria-label="終了日時"
                type="datetime-local"
                value={filter.customEnd}
                onChange={(e) =>
                  onChangeFilter({ ...filter, customEnd: e.target.value })
                }
                className="h-8 w-48 text-xs"
              />
            </div>
          )}

          {/* 種別 & 先後 */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 shrink-0 font-medium text-muted-foreground">
                対戦種別
              </span>
              {MATCH_TYPE_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={
                    filter.matchTypes.includes(opt.value)
                      ? "default"
                      : "outline"
                  }
                  className="h-7 px-2.5 text-xs"
                  onClick={() => toggleMatchType(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-muted-foreground">先後</span>
              {(
                [
                  { value: "all", label: "全て" },
                  { value: "first", label: "先攻" },
                  { value: "second", label: "後攻" },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={
                    filter.turnOrder === opt.value ? "default" : "outline"
                  }
                  className="h-7 px-2.5 text-xs"
                  onClick={() =>
                    onChangeFilter({ ...filter, turnOrder: opt.value })
                  }
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          {/* デッキ・タグ・少数集約・分類ルール */}
          <div className="grid gap-2.5 pt-1 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label
                htmlFor="stats-filter-deck"
                className="text-[11px] font-medium text-muted-foreground"
              >
                自分のデッキ
              </label>
              <Select
                id="stats-filter-deck"
                value={filter.playerDeckId}
                onChange={(e) =>
                  onChangeFilter({ ...filter, playerDeckId: e.target.value })
                }
                className="h-8 text-xs"
              >
                <option value="all">すべてのデッキ</option>
                {decks.map((deck) => (
                  <option key={deck.id} value={deck.id}>
                    {deck.archived ? `${deck.name}（アーカイブ）` : deck.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="stats-filter-tag"
                className="text-[11px] font-medium text-muted-foreground"
              >
                タグ
              </label>
              <Select
                id="stats-filter-tag"
                value={filter.tag}
                onChange={(e) =>
                  onChangeFilter({ ...filter, tag: e.target.value })
                }
                className="h-8 text-xs"
              >
                <option value="all">すべてのタグ</option>
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.name}>
                    #{tag.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="stats-minor-threshold"
                className="text-[11px] font-medium text-muted-foreground"
              >
                少数デッキの集約
              </label>
              <Select
                id="stats-minor-threshold"
                value={String(minorDeckThreshold)}
                onChange={(e) =>
                  onChangeMinorDeckThreshold(Number(e.target.value))
                }
                className="h-8 text-xs"
              >
                <option value="0">集約しない</option>
                <option value="1">1戦以下を「その他」にまとめる</option>
                <option value="2">2戦以下を「その他」にまとめる</option>
                <option value="3">3戦以下を「その他」にまとめる</option>
                <option value="5">5戦以下を「その他」にまとめる</option>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 w-full text-xs"
                onClick={() => setShowRulesPanel((prev) => !prev)}
              >
                対面分類ルール ({aliasRules.length})
              </Button>
            </div>
          </div>

          {showRulesPanel && (
            <div className="space-y-2.5 rounded-md border border-border bg-background/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium">
                  対面分類ルール（表記揺れや派生型をまとめて集計）
                </p>
                {aliasRules.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() => {
                      if (
                        window.confirm(
                          "対面分類ルールをすべてリセットしますか？",
                        )
                      ) {
                        void onResetAliasRules();
                      }
                    }}
                  >
                    <RotateCcw className="h-3 w-3" />
                    既定に戻す
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="分類元のデッキ名"
                  placeholder="分類元（例: デモンスミススネークアイ）"
                  value={newRuleFrom}
                  onChange={(e) => setNewRuleFrom(e.target.value)}
                  className="h-8 max-w-xs text-xs"
                />
                <span className="text-muted-foreground">→</span>
                <Input
                  aria-label="分類先のデッキ名"
                  placeholder="分類先（例: スネークアイ）"
                  value={newRuleTo}
                  onChange={(e) => setNewRuleTo(e.target.value)}
                  className="h-8 max-w-xs text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  className="h-8"
                  disabled={!newRuleFrom.trim() || !newRuleTo.trim()}
                  onClick={() => void handleAddRule()}
                >
                  <Plus className="h-3.5 w-3.5" />
                  ルール追加
                </Button>
              </div>

              {aliasRules.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {aliasRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs"
                    >
                      <span>{rule.from}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-medium">{rule.to}</span>
                      <button
                        type="button"
                        aria-label="ルールを削除"
                        onClick={() => void onDeleteAliasRule(rule.id)}
                        className="ml-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. 集計結果 */}
      {stats.overall.total === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            表示条件に一致する対戦ログがありません。条件を緩めるか対戦を記録してください。
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                  <Trophy className="h-4 w-4 text-primary" />
                  全体勝率 / 補正勝率
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-4">
                <WinRateRing
                  rate={stats.overall.winRate}
                  total={stats.overall.total}
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-lg font-bold tabular-nums">
                    {stats.overall.wins}勝 {stats.overall.losses}敗
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    補正勝率（先後50:50）：
                    <strong className="text-foreground">
                      {stats.adjustedWinRate === null
                        ? "—"
                        : `${(stats.adjustedWinRate * 100).toFixed(1)}%`}
                    </strong>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                  <Swords className="h-4 w-4 text-sky-400" />
                  先攻勝率
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <p className="text-2xl font-bold tabular-nums">
                  {formatPercent(stats.first.winRate, stats.first.total)}
                </p>
                <WinRateBar
                  rate={stats.first.winRate}
                  total={stats.first.total}
                  tone="sky"
                />
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatRecordCount(stats.first)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                  <Shield className="h-4 w-4 text-amber-400" />
                  後攻勝率
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <p className="text-2xl font-bold tabular-nums">
                  {formatPercent(stats.second.winRate, stats.second.total)}
                </p>
                <WinRateBar
                  rate={stats.second.winRate}
                  total={stats.second.total}
                  tone="amber"
                />
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatRecordCount(stats.second)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                  <Coins className="h-4 w-4 text-emerald-400" />
                  コイントス・先攻率
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground">
                    表の確率
                  </span>
                  <span className="text-xl font-bold tabular-nums">
                    {formatPercent(stats.coin.headsRate, stats.coin.knownTotal)}
                  </span>
                </div>
                <WinRateBar
                  rate={stats.coin.headsRate}
                  total={stats.coin.knownTotal}
                  tone="emerald"
                />
                <div className="space-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                  <p>
                    表 {stats.coin.heads}回（勝率{" "}
                    {formatPercent(
                      stats.coin.headsWinLoss.winRate,
                      stats.coin.headsWinLoss.total,
                    )}
                    ） / 裏 {stats.coin.tails}回（勝率{" "}
                    {formatPercent(
                      stats.coin.tailsWinLoss.winRate,
                      stats.coin.tailsWinLoss.total,
                    )}
                    ）
                  </p>
                  <p>
                    先攻率：
                    {formatPercent(
                      stats.coin.firstRate,
                      stats.first.total + stats.second.total,
                    )}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* 使用デッキ別 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">使用デッキ別の勝率</CardTitle>
                <CardDescription>
                  試合数の多い順に表示しています（補正勝率＝先後50:50換算）。
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats.byPlayerDeck.map((row) => (
                  <div
                    key={row.id}
                    className="space-y-1.5 rounded-md border border-border/70 bg-background/40 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{row.name}</span>
                        {row.archived && (
                          <Badge variant="muted" className="text-[10px]">
                            アーカイブ
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs tabular-nums">
                        {row.adjustedWinRate !== null && (
                          <span className="text-muted-foreground">
                            補正 {(row.adjustedWinRate * 100).toFixed(1)}%
                          </span>
                        )}
                        <span className="text-sm font-bold">
                          {formatPercent(
                            row.overall.winRate,
                            row.overall.total,
                          )}
                        </span>
                      </div>
                    </div>
                    <WinRateBar
                      rate={row.overall.winRate}
                      total={row.overall.total}
                      tone="primary"
                    />
                    <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                      <span>{formatRecordCount(row.overall)}</span>
                      <span>
                        先攻 {formatPercent(row.first.winRate, row.first.total)}{" "}
                        / 後攻{" "}
                        {formatPercent(row.second.winRate, row.second.total)}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* 対面テーマ別 + 推定補正 */}
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
                <div>
                  <CardTitle className="text-base">
                    対面テーマ別の相性・遭遇率
                  </CardTitle>
                  <CardDescription>
                    遭遇数順。推定補正を ON
                    にすると「不明」分を後攻時の分布で按分します。
                  </CardDescription>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={estimateUnknown}
                    onChange={(e) => onChangeEstimateUnknown(e.target.checked)}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  推定補正
                </label>
              </CardHeader>
              <CardContent className="space-y-3">
                {estimateUnknown &&
                  stats.unknownOpponentCount > 0 &&
                  stats.estimatedApplied && (
                    <p className="rounded bg-primary/10 px-2.5 py-1.5 text-[11px] text-foreground">
                      「不明」の {stats.unknownOpponentCount}{" "}
                      戦を、後攻で判明した対面分布をもとに各テーマへ按分表示しています。
                    </p>
                  )}
                {stats.byOpponent.map((row) => (
                  <div
                    key={row.opponentDeck}
                    className="space-y-1.5 rounded-md border border-border/70 bg-background/40 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">
                          {row.opponentDeck}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] tabular-nums"
                        >
                          遭遇{" "}
                          {(
                            (row.estimatedEncounterRate ?? row.encounterRate) *
                            100
                          ).toFixed(1)}
                          %
                          {row.estimatedTotal !== undefined
                            ? `（推定 ${row.estimatedTotal.toFixed(1)}戦）`
                            : ""}
                        </Badge>
                      </div>
                      <span className="text-sm font-bold tabular-nums">
                        {formatPercent(row.overall.winRate, row.overall.total)}
                      </span>
                    </div>
                    <WinRateBar
                      rate={row.overall.winRate}
                      total={row.overall.total}
                      tone={row.overall.winRate >= 0.5 ? "emerald" : "amber"}
                    />
                    <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                      <span>{formatRecordCount(row.overall)}</span>
                      <span>
                        先攻 {formatPercent(row.first.winRate, row.first.total)}{" "}
                        / 後攻{" "}
                        {formatPercent(row.second.winRate, row.second.total)}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* タグ別の勝率・出現率 */}
          {stats.byTag.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-1.5 text-base">
                  <Tag className="h-4 w-4 text-primary" />
                  タグ別の勝率・発生率
                </CardTitle>
                <CardDescription>
                  試合に付与したタグごとの勝率と、全試合に対する発生率です。
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stats.byTag.map((row) => (
                  <div
                    key={row.tag}
                    className="space-y-1.5 rounded-md border border-border/70 bg-background/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary" className="text-xs">
                        #{row.tag}
                      </Badge>
                      <span className="text-sm font-bold tabular-nums">
                        {formatPercent(row.overall.winRate, row.overall.total)}
                      </span>
                    </div>
                    <WinRateBar
                      rate={row.overall.winRate}
                      total={row.overall.total}
                      tone={row.overall.winRate >= 0.5 ? "emerald" : "amber"}
                    />
                    <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>{formatRecordCount(row.overall)}</span>
                      <span>
                        発生率 {(row.occurrenceRate * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
