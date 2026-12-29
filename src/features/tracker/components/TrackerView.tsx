import {
  ArrowDown,
  BarChart3,
  ClipboardList,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Layers,
  Plus,
  Tag,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useTransientMessage } from "@/shared/lib/useTransientMessage";
import {
  normalizeDeckSearchText,
  type SearchableDeckOption,
} from "../domain/deckSearch";
import {
  calculateTrackerStatistics,
  filterDuelRecords,
  sortDuelRecordsByPlayedAtDesc,
} from "../domain/stats";
import {
  DEFAULT_SHEET_NAME,
  DEFAULT_TRACKER_FILTER,
  type DuelRecord,
  type TrackerFilter,
  UNKNOWN_OPPONENT_LABEL,
} from "../domain/types";
import { useTrackerStore } from "../hooks/useTrackerStore";
import { CsvSyncPanel } from "./CsvSyncPanel";
import { DeckManagerPanel } from "./DeckManagerPanel";
import { DuelHistoryTable } from "./DuelHistoryTable";
import { DuelRecordForm } from "./DuelRecordForm";
import { MiniStatsCard } from "./MiniStatsCard";
import { PopoutPortal, usePopoutWindow } from "./PopoutWindow";
import { SheetManagerPanel } from "./SheetManagerPanel";
import { TagManagerPanel } from "./TagManagerPanel";
import { TrackerStatsPanel } from "./TrackerStatsPanel";

type TrackerTab = "log" | "stats" | "sheets" | "decks" | "tags" | "csv";

interface TrackerViewProps {
  opponentThemeSuggestions: readonly string[];
}

export function TrackerView({ opponentThemeSuggestions }: TrackerViewProps) {
  const {
    sheets,
    activeSheetId,
    setActiveSheetId,
    decks,
    opponentDecks,
    tags,
    aliasRules,
    records,
    isLoading,
    corruptedCount,
    error,
    addSheet,
    renameSheet,
    duplicateSheet,
    toggleArchiveSheet,
    deleteSheet,
    addDeck,
    updateDeck,
    toggleArchiveDeck,
    togglePinDeck,
    deleteDeck,
    upsertOpponentDeck,
    updateOpponentDeck,
    deleteOpponentDeck,
    addTag,
    deleteTag,
    addAliasRule,
    deleteAliasRule,
    resetAliasRules,
    saveRecord,
    deleteRecord,
    importCsvRows,
  } = useTrackerStore();

  const [activeTab, setActiveTab] = useState<TrackerTab>("log");
  const [editingRecord, setEditingRecord] = useState<DuelRecord | null>(null);
  const [showMiniStats, setShowMiniStats] = useState(true);
  const [isAddingSheetInline, setIsAddingSheetInline] = useState(false);
  const [inlineSheetName, setInlineSheetName] = useState("");
  const [statsFilter, setStatsFilter] = useState<TrackerFilter>(
    DEFAULT_TRACKER_FILTER,
  );
  const [minorDeckThreshold, setMinorDeckThreshold] = useState(0);
  const [estimateUnknown, setEstimateUnknown] = useState(false);

  const { message: statusMessage, show: showStatusMessage } =
    useTransientMessage();

  const miniStatsPopout = usePopoutWindow({
    title: "戦績サマリー - md-oretools",
    width: 640,
    height: 280,
  });
  const formPopout = usePopoutWindow({
    title: "対戦結果を記録 - md-oretools",
    width: 620,
    height: 540,
  });
  const historyPopout = usePopoutWindow({
    title: "対戦履歴 - md-oretools",
    width: 780,
    height: 520,
  });

  const activeSheets = useMemo(
    () => sheets.filter((s) => !s.archived),
    [sheets],
  );
  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) ?? activeSheets[0] ?? null,
    [activeSheetId, activeSheets, sheets],
  );

  const sortedRecords = useMemo(
    () => sortDuelRecordsByPlayedAtDesc(records),
    [records],
  );

  const activeSheetRecords = useMemo(
    () =>
      activeSheet
        ? sortedRecords.filter((r) => r.sheetId === activeSheet.id)
        : sortedRecords,
    [activeSheet, sortedRecords],
  );

  const activeSheetStats = useMemo(
    () => calculateTrackerStatistics(activeSheetRecords, decks, { aliasRules }),
    [activeSheetRecords, aliasRules, decks],
  );

  const statsFilteredRecords = useMemo(
    () => filterDuelRecords(sortedRecords, statsFilter),
    [sortedRecords, statsFilter],
  );

  const statsViewData = useMemo(
    () =>
      calculateTrackerStatistics(statsFilteredRecords, decks, {
        aliasRules,
        minorDeckThreshold,
        estimateUnknown,
      }),
    [
      aliasRules,
      decks,
      estimateUnknown,
      minorDeckThreshold,
      statsFilteredRecords,
    ],
  );

  const deckNameMap = useMemo(
    () => new Map(decks.map((deck) => [deck.id, deck.name])),
    [decks],
  );

  const opponentOptions = useMemo<SearchableDeckOption[]>(() => {
    const byNorm = new Map<string, SearchableDeckOption>();
    const hiddenSet = new Set<string>();

    const unknownCustom = opponentDecks.find(
      (d) =>
        normalizeDeckSearchText(d.name) ===
        normalizeDeckSearchText(UNKNOWN_OPPONENT_LABEL),
    );
    byNorm.set(normalizeDeckSearchText(UNKNOWN_OPPONENT_LABEL), {
      id: "fixed-unknown",
      name: UNKNOWN_OPPONENT_LABEL,
      aliases: unknownCustom?.aliases ?? ["ふめい", "?"],
      pinned: false,
      fixed: true,
    });

    for (const master of opponentDecks) {
      const key = normalizeDeckSearchText(master.name);
      if (key === normalizeDeckSearchText(UNKNOWN_OPPONENT_LABEL)) continue;
      if (master.hidden) {
        hiddenSet.add(key);
        continue;
      }
      byNorm.set(key, {
        id: master.id,
        name: master.name,
        aliases: master.aliases,
        pinned: master.pinned,
      });
    }

    for (const name of [
      ...opponentThemeSuggestions,
      ...sortedRecords.map((r) => r.opponentDeck),
    ]) {
      const trimmed = name.trim();
      if (!trimmed) continue;
      const key = normalizeDeckSearchText(trimmed);
      if (byNorm.has(key) || hiddenSet.has(key)) continue;
      byNorm.set(key, {
        id: `suggest-${key}`,
        name: trimmed,
        aliases: [],
        pinned: false,
      });
    }

    return Array.from(byNorm.values());
  }, [opponentDecks, opponentThemeSuggestions, sortedRecords]);

  const handleDeleteRecord = async (record: DuelRecord) => {
    if (
      !window.confirm(`対戦ログ（vs ${record.opponentDeck}）を削除しますか？`)
    ) {
      return;
    }
    const ok = await deleteRecord(record.id);
    if (ok) {
      if (editingRecord?.id === record.id) {
        setEditingRecord(null);
      }
      showStatusMessage("対戦ログを削除しました。");
    }
  };

  const handleInlineAddSheet = async () => {
    const nextName = inlineSheetName.trim() || `シート${sheets.length + 1}`;
    const created = await addSheet(nextName);
    if (created) {
      setInlineSheetName("");
      setIsAddingSheetInline(false);
      showStatusMessage(
        `シート「${created.name}」を作成し、記録先に設定しました。`,
      );
    }
  };

  const handleOpenPopout = async (
    popout: ReturnType<typeof usePopoutWindow>,
  ) => {
    const ok = await popout.open();
    if (!ok) {
      showStatusMessage(
        "別ウィンドウを開けませんでした。ブラウザのポップアップ許可設定を確認してください。",
      );
    }
  };

  const miniStatsElement = (
    <MiniStatsCard
      sheetName={activeSheet?.name ?? DEFAULT_SHEET_NAME}
      stats={activeSheetStats}
      visible={miniStatsPopout.isOpen ? true : showMiniStats}
      onToggleVisible={() => setShowMiniStats((prev) => !prev)}
      headerAction={
        miniStatsPopout.isOpen ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={miniStatsPopout.close}
          >
            元の画面に戻す
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={() => void handleOpenPopout(miniStatsPopout)}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            別ウィンドウ
          </Button>
        )
      }
    />
  );

  const formElement = (
    <DuelRecordForm
      sheetId={activeSheet?.id ?? ""}
      decks={decks}
      opponentOptions={opponentOptions}
      tags={tags}
      editingRecord={editingRecord}
      onSave={async (input, existingId) => {
        const saved = await saveRecord(input, existingId);
        if (saved) {
          showStatusMessage(
            existingId
              ? "対戦ログを更新しました。"
              : "対戦ログを記録しました。",
          );
        }
        return saved;
      }}
      onCancelEdit={() => setEditingRecord(null)}
      onQuickAddPlayerDeck={async (name) => {
        const created = await addDeck({ name });
        if (created) {
          showStatusMessage(`デッキ「${created.name}」を登録しました。`);
        }
        return created;
      }}
      onQuickAddOpponentDeck={async (name) => {
        await upsertOpponentDeck({ name });
      }}
      headerAction={
        formPopout.isOpen ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={formPopout.close}
          >
            元の画面に戻す
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleOpenPopout(formPopout)}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            別ウィンドウ
          </Button>
        )
      }
    />
  );

  const historyElement = (
    <DuelHistoryTable
      id="tracker-history-table"
      records={activeSheetRecords}
      deckNameMap={deckNameMap}
      onEdit={(record) => {
        setEditingRecord(record);
        if (!formPopout.isOpen) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }}
      onDelete={(record) => void handleDeleteRecord(record)}
      headerAction={
        historyPopout.isOpen ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={historyPopout.close}
          >
            元の画面に戻す
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleOpenPopout(historyPopout)}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            別ウィンドウ
          </Button>
        )
      }
    />
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">戦績記録</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            シートごとにランク戦や DC
            の戦績を記録し、補正勝率・対面相性・タグ別傾向を分析します。
          </p>
        </div>

        <div
          role="tablist"
          aria-label="戦績記録の表示切り替え"
          className="inline-flex flex-wrap rounded-lg border border-border bg-card p-1"
        >
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "log"}
            size="sm"
            variant={activeTab === "log" ? "default" : "ghost"}
            onClick={() => setActiveTab("log")}
          >
            <ClipboardList className="h-4 w-4" />
            記録
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "stats"}
            size="sm"
            variant={activeTab === "stats" ? "default" : "ghost"}
            onClick={() => setActiveTab("stats")}
          >
            <BarChart3 className="h-4 w-4" />
            集計
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "sheets"}
            size="sm"
            variant={activeTab === "sheets" ? "default" : "ghost"}
            onClick={() => setActiveTab("sheets")}
          >
            <FileSpreadsheet className="h-4 w-4" />
            シート ({activeSheets.length})
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "decks"}
            size="sm"
            variant={activeTab === "decks" ? "default" : "ghost"}
            onClick={() => setActiveTab("decks")}
          >
            <Layers className="h-4 w-4" />
            デッキ ({decks.filter((d) => !d.archived).length})
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "tags"}
            size="sm"
            variant={activeTab === "tags" ? "default" : "ghost"}
            onClick={() => setActiveTab("tags")}
          >
            <Tag className="h-4 w-4" />
            タグ ({tags.length})
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "csv"}
            size="sm"
            variant={activeTab === "csv" ? "default" : "ghost"}
            onClick={() => setActiveTab("csv")}
          >
            <Download className="h-4 w-4" />
            CSV入出力
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive-foreground"
        >
          {error}
        </div>
      )}

      {corruptedCount > 0 && (
        <div
          role="status"
          className="rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-foreground"
        >
          読み込めない形式の古いデータが {corruptedCount}{" "}
          件見つかったため、新しい形式のデータのみ表示しています。
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-md border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs text-foreground"
        >
          {statusMessage}
        </div>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            戦績データを読み込んでいます...
          </CardContent>
        </Card>
      ) : activeTab === "csv" ? (
        <CsvSyncPanel
          sheets={sheets}
          records={sortedRecords}
          onImportRows={importCsvRows}
        />
      ) : activeTab === "sheets" ? (
        <SheetManagerPanel
          sheets={sheets}
          activeSheetId={activeSheetId}
          records={sortedRecords}
          onSelectActiveSheet={(id) => {
            setActiveSheetId(id);
            showStatusMessage("記録先のシートを切り替えました。");
          }}
          onAddSheet={async (name) => {
            const created = await addSheet(name);
            if (created) {
              showStatusMessage(`シート「${created.name}」を作成しました。`);
            }
            return created;
          }}
          onRenameSheet={async (sheet, name) => {
            const updated = await renameSheet(sheet, name);
            if (updated) {
              showStatusMessage(
                `シート名を「${updated.name}」に変更しました。`,
              );
            }
            return updated;
          }}
          onDuplicateSheet={async (sheet) => {
            const created = await duplicateSheet(sheet);
            if (created) {
              showStatusMessage(`シート「${created.name}」を複製しました。`);
            }
            return created;
          }}
          onToggleArchiveSheet={async (sheet) => {
            const updated = await toggleArchiveSheet(sheet);
            if (updated) {
              showStatusMessage(
                updated.archived
                  ? `シート「${updated.name}」をアーカイブしました。`
                  : `シート「${updated.name}」を使用中に戻しました。`,
              );
            }
            return updated;
          }}
          onDeleteSheet={async (id) => {
            const ok = await deleteSheet(id);
            if (ok) {
              showStatusMessage("シートを削除しました。");
            }
            return ok;
          }}
          onOpenStatsForSheet={(sheetId) => {
            setStatsFilter((prev) => ({ ...prev, sheetIds: [sheetId] }));
            setActiveTab("stats");
          }}
        />
      ) : activeTab === "decks" ? (
        <DeckManagerPanel
          decks={decks}
          opponentDecks={opponentDecks}
          onAddDeck={async (input) => {
            const created = await addDeck(input);
            if (created) {
              showStatusMessage(`デッキ「${created.name}」を登録しました。`);
            }
            return created;
          }}
          onUpdateDeck={async (deck) => {
            const updated = await updateDeck(deck);
            if (updated) {
              showStatusMessage(`デッキ「${updated.name}」を更新しました。`);
            }
            return updated;
          }}
          onToggleArchive={async (deck) => {
            const updated = await toggleArchiveDeck(deck);
            if (updated) {
              showStatusMessage(
                updated.archived
                  ? `デッキ「${updated.name}」をアーカイブしました。`
                  : `デッキ「${updated.name}」を使用中に戻しました。`,
              );
            }
            return updated;
          }}
          onTogglePinDeck={async (deck) => {
            const updated = await togglePinDeck(deck);
            if (updated) {
              showStatusMessage(
                updated.pinned
                  ? `「${updated.name}」を優先表示にしました。`
                  : `「${updated.name}」の優先表示を解除しました。`,
              );
            }
            return updated;
          }}
          onDeleteDeck={async (id) => {
            const ok = await deleteDeck(id);
            if (ok) {
              showStatusMessage("デッキを削除しました。");
            }
            return ok;
          }}
          onUpsertOpponentDeck={async (input) => {
            const saved = await upsertOpponentDeck(input);
            if (saved) {
              showStatusMessage(`相手候補「${saved.name}」を保存しました。`);
            }
            return saved;
          }}
          onUpdateOpponentDeck={async (deck) => {
            const updated = await updateOpponentDeck(deck);
            if (updated) {
              showStatusMessage(`相手候補「${updated.name}」を更新しました。`);
            }
            return updated;
          }}
          onDeleteOpponentDeck={async (id) => {
            const ok = await deleteOpponentDeck(id);
            if (ok) {
              showStatusMessage("相手候補を削除しました。");
            }
            return ok;
          }}
        />
      ) : activeTab === "tags" ? (
        <TagManagerPanel
          tags={tags}
          onAddTag={async (name) => {
            const created = await addTag(name);
            if (created) {
              showStatusMessage(`タグ「#${created.name}」を追加しました。`);
            }
            return created;
          }}
          onDeleteTag={async (id) => {
            const ok = await deleteTag(id);
            if (ok) {
              showStatusMessage("タグを削除しました。");
            }
            return ok;
          }}
        />
      ) : activeTab === "stats" ? (
        <TrackerStatsPanel
          sheets={sheets}
          decks={decks}
          tags={tags}
          aliasRules={aliasRules}
          filter={statsFilter}
          onChangeFilter={setStatsFilter}
          minorDeckThreshold={minorDeckThreshold}
          onChangeMinorDeckThreshold={setMinorDeckThreshold}
          estimateUnknown={estimateUnknown}
          onChangeEstimateUnknown={setEstimateUnknown}
          onAddAliasRule={async (from, to) => {
            const created = await addAliasRule(from, to);
            if (created) {
              showStatusMessage(
                `対面分類ルール（${created.from} → ${created.to}）を追加しました。`,
              );
            }
            return created;
          }}
          onDeleteAliasRule={async (id) => {
            const ok = await deleteAliasRule(id);
            if (ok) {
              showStatusMessage("対面分類ルールを削除しました。");
            }
            return ok;
          }}
          onResetAliasRules={async () => {
            const ok = await resetAliasRules();
            if (ok) {
              showStatusMessage("対面分類ルールをリセットしました。");
            }
            return ok;
          }}
          stats={statsViewData}
        />
      ) : (
        <div className="space-y-4">
          {/* 記録先シート切替バー */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-2.5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="active-sheet-select"
                  className="text-xs font-medium text-muted-foreground"
                >
                  記録先シート
                </label>
                <Select
                  id="active-sheet-select"
                  value={activeSheet?.id ?? ""}
                  onChange={(e) => setActiveSheetId(e.target.value)}
                  className="h-8 w-52 text-xs"
                >
                  {activeSheets.map((sheet) => (
                    <option key={sheet.id} value={sheet.id}>
                      {sheet.name}
                    </option>
                  ))}
                </Select>

                {isAddingSheetInline ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      aria-label="新しいシート名"
                      placeholder={`シート${sheets.length + 1}`}
                      value={inlineSheetName}
                      onChange={(e) => setInlineSheetName(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.nativeEvent.isComposing &&
                          e.keyCode !== 229
                        ) {
                          e.preventDefault();
                          void handleInlineAddSheet();
                        } else if (e.key === "Escape") {
                          setIsAddingSheetInline(false);
                        }
                      }}
                      className="h-8 w-40 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="h-8"
                      onClick={() => void handleInlineAddSheet()}
                    >
                      作成
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8"
                      onClick={() => setIsAddingSheetInline(false)}
                    >
                      中止
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => setIsAddingSheetInline(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    シートを追加
                  </Button>
                )}
              </div>

              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 text-xs text-muted-foreground"
                onClick={() => {
                  document
                    .getElementById("tracker-history-table")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <ArrowDown className="h-3.5 w-3.5" />
                記録一覧へ
              </Button>
            </CardContent>
          </Card>

          {miniStatsPopout.isOpen ? (
            <Card>
              <CardContent className="flex items-center justify-between py-3 text-xs text-muted-foreground">
                <span>
                  戦績サマリーを別ウィンドウで表示中
                  {miniStatsPopout.isAlwaysOnTop ? "（最前面固定）" : ""}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={miniStatsPopout.close}
                >
                  元の画面に戻す
                </Button>
              </CardContent>
            </Card>
          ) : (
            miniStatsElement
          )}

          {formPopout.isOpen ? (
            <Card>
              <CardContent className="flex items-center justify-between py-3 text-xs text-muted-foreground">
                <span>
                  対戦結果の記録フォームを別ウィンドウで表示中
                  {formPopout.isAlwaysOnTop ? "（最前面固定）" : ""}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={formPopout.close}
                >
                  元の画面に戻す
                </Button>
              </CardContent>
            </Card>
          ) : (
            formElement
          )}

          {historyPopout.isOpen ? (
            <Card>
              <CardContent className="flex items-center justify-between py-3 text-xs text-muted-foreground">
                <span>
                  対戦履歴を別ウィンドウで表示中
                  {historyPopout.isAlwaysOnTop ? "（最前面固定）" : ""}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={historyPopout.close}
                >
                  元の画面に戻す
                </Button>
              </CardContent>
            </Card>
          ) : (
            historyElement
          )}
        </div>
      )}

      {/* 別ウィンドウ用ポータル（タブを切り替えても開いている小窓を維持） */}
      <PopoutPortal controller={miniStatsPopout}>
        {miniStatsElement}
      </PopoutPortal>
      <PopoutPortal controller={formPopout}>{formElement}</PopoutPortal>
      <PopoutPortal controller={historyPopout}>{historyElement}</PopoutPortal>
    </div>
  );
}
