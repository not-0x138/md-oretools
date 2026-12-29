import { Pencil, Settings2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DEFAULT_HISTORY_COLUMNS,
  type DuelRecord,
  HISTORY_COLUMN_LABELS,
  type HistoryColumnKey,
  MATCH_TYPE_LABELS,
} from "../domain/types";

const COLUMNS_STORAGE_KEY = "md-oretools:tracker:history-columns";
const DEFAULT_LIMIT = 20;

const COLUMN_ORDER: readonly HistoryColumnKey[] = [
  "result",
  "playerDeck",
  "opponentDeck",
  "opponentDeckSize",
  "turnOrder",
  "coinFlip",
  "matchType",
  "rankOrScore",
  "playedAt",
  "tags",
  "memo",
];

function loadSavedColumns(): Record<HistoryColumnKey, boolean> {
  try {
    const raw = window.localStorage.getItem(COLUMNS_STORAGE_KEY);
    if (!raw) return DEFAULT_HISTORY_COLUMNS;
    const parsed = JSON.parse(raw) as Partial<
      Record<HistoryColumnKey, boolean>
    >;
    return { ...DEFAULT_HISTORY_COLUMNS, ...parsed };
  } catch {
    return DEFAULT_HISTORY_COLUMNS;
  }
}

function formatPlayedAtShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${m}/${d} ${hh}:${mm}`;
}

function formatRankOrScore(record: DuelRecord): string {
  if (record.matchType === "ranked") return record.rank || "—";
  if (record.matchType === "rating") {
    return record.rating === null ? "—" : `${record.rating}`;
  }
  if (record.matchType === "dc") {
    return record.dp === null ? "—" : `${record.dp.toLocaleString()} DP`;
  }
  return "—";
}

interface DuelHistoryTableProps {
  id?: string;
  records: readonly DuelRecord[];
  deckNameMap: ReadonlyMap<string, string>;
  onEdit: (record: DuelRecord) => void;
  onDelete: (record: DuelRecord) => void;
  headerAction?: React.ReactNode;
}

export function DuelHistoryTable({
  id,
  records,
  deckNameMap,
  onEdit,
  onDelete,
  headerAction,
}: DuelHistoryTableProps) {
  const [columns, setColumns] = useState<Record<HistoryColumnKey, boolean>>(
    () => loadSavedColumns(),
  );
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showColumnMenu) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (menuRef.current && target && !menuRef.current.contains(target)) {
        setShowColumnMenu(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [showColumnMenu]);

  const toggleColumn = (key: HistoryColumnKey) => {
    setColumns((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // 保存不可環境ではメモリ上のみ反映
      }
      return next;
    });
  };

  const visibleRecords = showAll ? records : records.slice(0, DEFAULT_LIMIT);
  const hasMore = records.length > DEFAULT_LIMIT;

  return (
    <Card id={id}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 py-3.5">
        <div>
          <CardTitle className="text-base">
            対戦履歴（{records.length} 件）
          </CardTitle>
          <CardDescription className="text-xs">
            {hasMore && !showAll
              ? `最新 ${DEFAULT_LIMIT} 件を表示中`
              : "表示列は右上の「表示設定」から自由に切り替えできます。"}
          </CardDescription>
        </div>

        <div className="flex items-center gap-1.5">
          {headerAction}
          <div ref={menuRef} className="relative">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowColumnMenu((prev) => !prev)}
            >
              <Settings2 className="h-3.5 w-3.5" />
              表示設定
            </Button>

            {showColumnMenu && (
              <div className="absolute right-0 z-40 mt-1 w-52 rounded-md border border-border bg-popover p-2.5 text-xs text-popover-foreground shadow-xl">
                <p className="mb-2 font-semibold">表示する列</p>
                <div className="space-y-1.5">
                  {COLUMN_ORDER.map((key) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 hover:bg-accent"
                    >
                      <input
                        type="checkbox"
                        checked={columns[key]}
                        onChange={() => toggleColumn(key)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      <span>{HISTORY_COLUMN_LABELS[key]}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {records.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            対戦ログはまだありません。上のフォームから記録してください。
          </p>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-border bg-secondary/40 text-muted-foreground">
                  <tr>
                    {columns.result && <th className="px-2.5 py-2">勝敗</th>}
                    {columns.playerDeck && (
                      <th className="px-2.5 py-2">自分デッキ</th>
                    )}
                    {columns.opponentDeck && (
                      <th className="px-2.5 py-2">相手デッキ</th>
                    )}
                    {columns.opponentDeckSize && (
                      <th className="px-2.5 py-2">枚数</th>
                    )}
                    {columns.turnOrder && <th className="px-2.5 py-2">先後</th>}
                    {columns.coinFlip && (
                      <th className="px-2.5 py-2">コイン</th>
                    )}
                    {columns.matchType && <th className="px-2.5 py-2">種別</th>}
                    {columns.rankOrScore && (
                      <th className="px-2.5 py-2">ランク/数値</th>
                    )}
                    {columns.playedAt && <th className="px-2.5 py-2">日時</th>}
                    {columns.tags && <th className="px-2.5 py-2">タグ</th>}
                    {columns.memo && <th className="px-2.5 py-2">メモ</th>}
                    <th className="px-2.5 py-2 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {visibleRecords.map((record) => {
                    const displayDeckName =
                      deckNameMap.get(record.playerDeckId) ??
                      record.playerDeckName;
                    return (
                      <tr
                        key={record.id}
                        className="bg-background/30 transition-colors hover:bg-accent/30"
                      >
                        {columns.result && (
                          <td className="whitespace-nowrap px-2.5 py-2">
                            <Badge
                              variant={
                                record.result === "win"
                                  ? "default"
                                  : "destructive"
                              }
                              className={
                                record.result === "win"
                                  ? "bg-emerald-600 px-1.5 py-0 text-[10px] text-white hover:bg-emerald-600"
                                  : "px-1.5 py-0 text-[10px]"
                              }
                            >
                              {record.result === "win" ? "WIN" : "LOSE"}
                            </Badge>
                          </td>
                        )}
                        {columns.playerDeck && (
                          <td className="max-w-36 truncate px-2.5 py-2 font-medium">
                            {displayDeckName}
                          </td>
                        )}
                        {columns.opponentDeck && (
                          <td className="max-w-36 truncate px-2.5 py-2 font-medium">
                            {record.opponentDeck}
                          </td>
                        )}
                        {columns.opponentDeckSize && (
                          <td className="whitespace-nowrap px-2.5 py-2 tabular-nums text-muted-foreground">
                            {record.opponentDeckSize === null
                              ? "—"
                              : `${record.opponentDeckSize}枚`}
                          </td>
                        )}
                        {columns.turnOrder && (
                          <td className="whitespace-nowrap px-2.5 py-2">
                            <Badge
                              variant="outline"
                              className="px-1.5 py-0 text-[10px]"
                            >
                              {record.turnOrder === "first"
                                ? "先攻"
                                : record.turnOrder === "second"
                                  ? "後攻"
                                  : "不明"}
                            </Badge>
                          </td>
                        )}
                        {columns.coinFlip && (
                          <td className="whitespace-nowrap px-2.5 py-2 text-muted-foreground">
                            {record.coinFlip === "heads"
                              ? "表"
                              : record.coinFlip === "tails"
                                ? "裏"
                                : "不明"}
                          </td>
                        )}
                        {columns.matchType && (
                          <td className="whitespace-nowrap px-2.5 py-2 text-muted-foreground">
                            {MATCH_TYPE_LABELS[record.matchType]}
                          </td>
                        )}
                        {columns.rankOrScore && (
                          <td className="whitespace-nowrap px-2.5 py-2 tabular-nums text-muted-foreground">
                            {formatRankOrScore(record)}
                          </td>
                        )}
                        {columns.playedAt && (
                          <td className="whitespace-nowrap px-2.5 py-2 tabular-nums text-muted-foreground">
                            {formatPlayedAtShort(record.playedAt)}
                          </td>
                        )}
                        {columns.tags && (
                          <td className="max-w-44 px-2.5 py-2">
                            {record.tags.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {record.tags.map((tag) => (
                                  <Badge
                                    key={tag}
                                    variant="secondary"
                                    className="px-1.5 py-0 text-[10px]"
                                  >
                                    #{tag}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        )}
                        {columns.memo && (
                          <td
                            className="max-w-48 truncate px-2.5 py-2 text-muted-foreground"
                            title={record.memo || undefined}
                          >
                            {record.memo || "—"}
                          </td>
                        )}
                        <td className="whitespace-nowrap px-2 py-1.5 text-right">
                          <div className="inline-flex items-center gap-0.5">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              aria-label="対戦ログを編集"
                              onClick={() => onEdit(record)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              aria-label="対戦ログを削除"
                              onClick={() => onDelete(record)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {hasMore && (
              <div className="text-center">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAll((prev) => !prev)}
                >
                  {showAll
                    ? `最新 ${DEFAULT_LIMIT} 件のみ表示`
                    : `すべての履歴を表示（全 ${records.length} 件）`}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
