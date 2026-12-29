import { Coins, Eye, EyeOff, Swords, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TrackerStatistics } from "../domain/types";
import { formatPercent, WinRateBar } from "./WinRateBar";

interface MiniStatsCardProps {
  sheetName: string;
  stats: TrackerStatistics;
  visible: boolean;
  onToggleVisible: () => void;
  headerAction?: React.ReactNode;
}

export function MiniStatsCard({
  sheetName,
  stats,
  visible,
  onToggleVisible,
  headerAction,
}: MiniStatsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 py-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm">戦績サマリー（{sheetName}）</CardTitle>
          <span className="text-xs text-muted-foreground tabular-nums">
            {stats.overall.total}戦 {stats.overall.wins}勝{" "}
            {stats.overall.losses}敗
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {headerAction}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onToggleVisible}
            className="h-7 px-2 text-xs"
          >
            {visible ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                隠す
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                表示
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      {visible && (
        <CardContent className="pt-0 pb-3.5">
          <div className="grid gap-3 md:grid-cols-3">
            {/* 全体戦績 */}
            <div className="rounded-md border border-border/70 bg-background/40 p-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>全体勝率</span>
                <span className="tabular-nums">
                  補正勝率{" "}
                  <strong className="text-foreground">
                    {stats.adjustedWinRate === null
                      ? "—"
                      : `${(stats.adjustedWinRate * 100).toFixed(1)}%`}
                  </strong>
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold tabular-nums">
                  {formatPercent(stats.overall.winRate, stats.overall.total)}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {stats.overall.wins}勝 {stats.overall.losses}敗
                </span>
              </div>
              <div className="mt-2">
                <WinRateBar
                  rate={stats.overall.winRate}
                  total={stats.overall.total}
                  tone="primary"
                />
              </div>
            </div>

            {/* 状況別勝率（先攻 / 後攻） */}
            <div className="space-y-2 rounded-md border border-border/70 bg-background/40 p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Swords className="h-3.5 w-3.5 text-sky-400" />
                <span>状況別勝率</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span>先攻</span>
                  <span>
                    <strong>
                      {formatPercent(stats.first.winRate, stats.first.total)}
                    </strong>{" "}
                    <span className="text-muted-foreground">
                      ({stats.first.wins}勝{stats.first.losses}敗)
                    </span>
                  </span>
                </div>
                <WinRateBar
                  rate={stats.first.winRate}
                  total={stats.first.total}
                  tone="sky"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span>後攻</span>
                  <span>
                    <strong>
                      {formatPercent(stats.second.winRate, stats.second.total)}
                    </strong>{" "}
                    <span className="text-muted-foreground">
                      ({stats.second.wins}勝{stats.second.losses}敗)
                    </span>
                  </span>
                </div>
                <WinRateBar
                  rate={stats.second.winRate}
                  total={stats.second.total}
                  tone="amber"
                />
              </div>
            </div>

            {/* 運・分布 */}
            <div className="space-y-2 rounded-md border border-border/70 bg-background/40 p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Coins className="h-3.5 w-3.5 text-emerald-400" />
                <span>運・分布</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span>コイン表率</span>
                  <span>
                    <strong>
                      {formatPercent(
                        stats.coin.headsRate,
                        stats.coin.knownTotal,
                      )}
                    </strong>{" "}
                    <span className="text-muted-foreground">
                      ({stats.coin.heads}表 / {stats.coin.tails}裏)
                    </span>
                  </span>
                </div>
                <WinRateBar
                  rate={stats.coin.headsRate}
                  total={stats.coin.knownTotal}
                  tone="emerald"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span>先攻率</span>
                  <span>
                    <strong>
                      {formatPercent(
                        stats.coin.firstRate,
                        stats.first.total + stats.second.total,
                      )}
                    </strong>{" "}
                    <span className="text-muted-foreground">
                      ({stats.first.total}先 / {stats.second.total}後)
                    </span>
                  </span>
                </div>
                <WinRateBar
                  rate={stats.coin.firstRate}
                  total={stats.first.total + stats.second.total}
                  tone="sky"
                />
              </div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
