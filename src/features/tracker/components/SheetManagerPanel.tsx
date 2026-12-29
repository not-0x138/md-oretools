import {
  Archive,
  ArchiveRestore,
  BarChart3,
  Copy,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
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
import { normalizeDeckSearchText } from "../domain/deckSearch";
import type { DuelRecord, DuelSheet } from "../domain/types";

interface SheetManagerPanelProps {
  sheets: readonly DuelSheet[];
  activeSheetId: string;
  records: readonly DuelRecord[];
  onSelectActiveSheet: (id: string) => void;
  onAddSheet: (name: string) => Promise<DuelSheet | null>;
  onRenameSheet: (sheet: DuelSheet, name: string) => Promise<DuelSheet | null>;
  onDuplicateSheet: (sheet: DuelSheet) => Promise<DuelSheet | null>;
  onToggleArchiveSheet: (sheet: DuelSheet) => Promise<DuelSheet | null>;
  onDeleteSheet: (id: string) => Promise<boolean>;
  onOpenStatsForSheet: (sheetId: string) => void;
}

export function SheetManagerPanel({
  sheets,
  activeSheetId,
  records,
  onSelectActiveSheet,
  onAddSheet,
  onRenameSheet,
  onDuplicateSheet,
  onToggleArchiveSheet,
  onDeleteSheet,
  onOpenStatsForSheet,
}: SheetManagerPanelProps) {
  const [newName, setNewName] = useState("");
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const recordCountBySheet = useMemo(() => {
    const map = new Map<string, number>();
    for (const rec of records) {
      map.set(rec.sheetId, (map.get(rec.sheetId) ?? 0) + 1);
    }
    return map;
  }, [records]);

  const activeSheets = useMemo(
    () => sheets.filter((s) => !s.archived),
    [sheets],
  );
  const archivedSheets = useMemo(
    () => sheets.filter((s) => s.archived),
    [sheets],
  );

  const visibleSheets = useMemo(() => {
    const source = showArchived ? archivedSheets : activeSheets;
    const norm = normalizeDeckSearchText(query);
    if (!norm) return source;
    return source.filter((s) => normalizeDeckSearchText(s.name).includes(norm));
  }, [activeSheets, archivedSheets, query, showArchived]);

  const handleAdd = async () => {
    const nextName = newName.trim() || `シート${sheets.length + 1}`;
    const created = await onAddSheet(nextName);
    if (created) {
      setNewName("");
    }
  };

  const handleSaveRename = async (sheet: DuelSheet) => {
    const updated = await onRenameSheet(sheet, editName);
    if (updated) {
      setEditingId(null);
    }
  };

  const handleDelete = async (sheet: DuelSheet) => {
    const count = recordCountBySheet.get(sheet.id) ?? 0;
    if (
      !window.confirm(
        `シート「${sheet.name}」と、このシートに含まれる対戦ログ ${count} 件を削除しますか？`,
      )
    ) {
      return;
    }
    await onDeleteSheet(sheet.id);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">新しい記録シートを追加</CardTitle>
          <CardDescription>
            月ごとのランク戦・DC・デッキ検証など、用途ごとにシートを分けて戦績を管理できます（アーカイブ済みを含め重複名は不可）。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Input
              aria-label="新しいシート名"
              placeholder={`例: シート${sheets.length + 1}、2026年12月 ランク戦、DC 2nd`}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault();
                  void handleAdd();
                }
              }}
              className="max-w-md"
            />
            <Button type="button" onClick={() => void handleAdd()}>
              <Plus className="h-4 w-4" />
              シートを作成
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="text-base">記録シート一覧</CardTitle>
            <CardDescription>
              使用中 {activeSheets.length}件 / アーカイブ{" "}
              {archivedSheets.length}件
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                aria-label="シート名で検索"
                placeholder="シート名で検索..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 w-44 pl-8 text-xs"
              />
            </div>
            <div className="flex gap-1">
              <Button
                type="button"
                size="sm"
                variant={!showArchived ? "default" : "outline"}
                onClick={() => setShowArchived(false)}
              >
                使用中 ({activeSheets.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={showArchived ? "default" : "outline"}
                onClick={() => setShowArchived(true)}
              >
                アーカイブ ({archivedSheets.length})
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {visibleSheets.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              条件に一致するシートはありません。
            </p>
          ) : (
            <div className="space-y-2.5">
              {visibleSheets.map((sheet) => {
                const isCurrent = sheet.id === activeSheetId;
                const isEditing = editingId === sheet.id;
                const count = recordCountBySheet.get(sheet.id) ?? 0;
                const isLastActive =
                  !sheet.archived && activeSheets.length <= 1;

                return (
                  <div
                    key={sheet.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background/40 p-3"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <Input
                          aria-label="シート名を編集"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (
                              e.key === "Enter" &&
                              !e.nativeEvent.isComposing &&
                              e.keyCode !== 229
                            ) {
                              e.preventDefault();
                              void handleSaveRename(sheet);
                            }
                          }}
                          className="max-w-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleSaveRename(sheet)}
                          disabled={!editName.trim()}
                        >
                          保存
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                        >
                          キャンセル
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{sheet.name}</span>
                            {isCurrent && (
                              <Badge variant="default" className="text-[10px]">
                                現在の記録先
                              </Badge>
                            )}
                            {sheet.archived && (
                              <Badge variant="muted" className="text-[10px]">
                                アーカイブ
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {count} 件
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {!sheet.archived && !isCurrent && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => onSelectActiveSheet(sheet.id)}
                            >
                              記録先にする
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onOpenStatsForSheet(sheet.id)}
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            集計を見る
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(sheet.id);
                              setEditName(sheet.name);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            名前変更
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void onDuplicateSheet(sheet)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            複製
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isLastActive}
                            title={
                              isLastActive
                                ? "使用中のシートは最低1つ必要です"
                                : undefined
                            }
                            onClick={() => void onToggleArchiveSheet(sheet)}
                          >
                            {sheet.archived ? (
                              <>
                                <ArchiveRestore className="h-3.5 w-3.5" />
                                戻す
                              </>
                            ) : (
                              <>
                                <Archive className="h-3.5 w-3.5" />
                                アーカイブ
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={isLastActive}
                            aria-label={`${sheet.name}を削除`}
                            onClick={() => void handleDelete(sheet)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
