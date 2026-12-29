import { useCallback, useEffect, useState } from "react";
import { db } from "@/shared/db/database";
import { createValidatedRepository } from "@/shared/db/repository";
import type { ParsedCsvDuelRow } from "../domain/csv";
import { normalizeDeckSearchText } from "../domain/deckSearch";
import {
  type CoinFlip,
  DEFAULT_SHEET_NAME,
  type DuelRecord,
  type DuelResult,
  type DuelSheet,
  type DuelTag,
  duelRecordSchema,
  duelSheetSchema,
  duelTagNameSchema,
  duelTagSchema,
  type MatchType,
  type OpponentAliasRule,
  type OpponentDeckMaster,
  opponentAliasRuleSchema,
  opponentDeckMasterSchema,
  type PlayerDeck,
  playerDeckSchema,
  type TurnOrder,
} from "../domain/types";

const ACTIVE_SHEET_STORAGE_KEY = "md-oretools:tracker:active-sheet-id";

const duelSheetRepository = createValidatedRepository(
  db.duelSheets,
  duelSheetSchema,
);
const playerDeckRepository = createValidatedRepository(
  db.playerDecks,
  playerDeckSchema,
);
const opponentDeckRepository = createValidatedRepository(
  db.opponentDecks,
  opponentDeckMasterSchema,
);
const duelTagRepository = createValidatedRepository(db.duelTags, duelTagSchema);
const aliasRuleRepository = createValidatedRepository(
  db.opponentAliasRules,
  opponentAliasRuleSchema,
);
const duelRecordRepository = createValidatedRepository(
  db.duelRecords,
  duelRecordSchema,
);

export interface AddPlayerDeckInput {
  name: string;
  memo?: string;
  aliases?: string[];
  pinned?: boolean;
  preferSecond?: boolean;
}

export interface UpsertOpponentDeckInput {
  name: string;
  aliases?: string[];
  pinned?: boolean;
  hidden?: boolean;
}

export interface SaveDuelRecordInput {
  sheetId: string;
  playedAt: string;
  matchType: MatchType;
  rank: string;
  rating: number | null;
  dp: number | null;
  playerDeckId: string;
  playerDeckName: string;
  opponentDeck: string;
  opponentDeckSize: number | null;
  coinFlip: CoinFlip;
  turnOrder: TurnOrder;
  result: DuelResult;
  tags: string[];
  memo: string;
}

function readStoredActiveSheetId(): string {
  try {
    return window.localStorage.getItem(ACTIVE_SHEET_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeStoredActiveSheetId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_SHEET_STORAGE_KEY, id);
  } catch {
    // プライベートモード等で保存できなくても動作継続する
  }
}

export function useTrackerStore() {
  const [sheets, setSheets] = useState<DuelSheet[]>([]);
  const [activeSheetId, setActiveSheetIdState] = useState<string>(() =>
    readStoredActiveSheetId(),
  );
  const [decks, setDecks] = useState<PlayerDeck[]>([]);
  const [opponentDecks, setOpponentDecks] = useState<OpponentDeckMaster[]>([]);
  const [tags, setTags] = useState<DuelTag[]>([]);
  const [aliasRules, setAliasRules] = useState<OpponentAliasRule[]>([]);
  const [records, setRecords] = useState<DuelRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [corruptedCount, setCorruptedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const setActiveSheetId = useCallback((id: string) => {
    setActiveSheetIdState(id);
    writeStoredActiveSheetId(id);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [sheetRes, deckRes, oppRes, tagRes, ruleRes, recordRes] =
        await Promise.all([
          duelSheetRepository.list(),
          playerDeckRepository.list(),
          opponentDeckRepository.list(),
          duelTagRepository.list(),
          aliasRuleRepository.list(),
          duelRecordRepository.list(),
        ]);

      let loadedSheets = sheetRes.items;
      if (loadedSheets.length === 0) {
        const now = new Date().toISOString();
        const defaultSheet: DuelSheet = {
          id: `sheet-${crypto.randomUUID().slice(0, 8)}`,
          name: DEFAULT_SHEET_NAME,
          archived: false,
          createdAt: now,
          updatedAt: now,
        };
        await duelSheetRepository.save(defaultSheet);
        loadedSheets = [defaultSheet];
      }

      setSheets(loadedSheets);
      setDecks(deckRes.items);
      setOpponentDecks(oppRes.items);
      setTags(tagRes.items);
      setAliasRules(ruleRes.items);
      setRecords(recordRes.items);
      setCorruptedCount(
        sheetRes.corruptedCount +
          deckRes.corruptedCount +
          oppRes.corruptedCount +
          tagRes.corruptedCount +
          ruleRes.corruptedCount +
          recordRes.corruptedCount,
      );

      setActiveSheetIdState((prev) => {
        const activeSheets = loadedSheets.filter((s) => !s.archived);
        if (prev && activeSheets.some((s) => s.id === prev)) {
          return prev;
        }
        const fallback = activeSheets[0]?.id ?? loadedSheets[0]?.id ?? "";
        if (fallback) {
          writeStoredActiveSheetId(fallback);
        }
        return fallback;
      });
      setError(null);
    } catch {
      setError(
        "保存した戦績データを読み込めませんでした。ブラウザの容量制限やプライベートモードを確認してください。",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addSheet = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) {
        setError("シート名を入力してください。");
        return null;
      }
      const normalized = normalizeDeckSearchText(trimmed);
      if (sheets.some((s) => normalizeDeckSearchText(s.name) === normalized)) {
        setError(
          "同じ名前のシートがすでに存在します（アーカイブ済みを含みます）。別の名前を入力してください。",
        );
        return null;
      }
      try {
        const now = new Date().toISOString();
        const saved = await duelSheetRepository.save({
          id: `sheet-${crypto.randomUUID().slice(0, 8)}`,
          name: trimmed,
          archived: false,
          createdAt: now,
          updatedAt: now,
        });
        setError(null);
        setActiveSheetId(saved.id);
        await refresh();
        return saved;
      } catch {
        setError("シートを作成できませんでした。");
        return null;
      }
    },
    [refresh, setActiveSheetId, sheets],
  );

  const renameSheet = useCallback(
    async (sheet: DuelSheet, nextName: string) => {
      const trimmed = nextName.trim();
      if (!trimmed) {
        setError("シート名を入力してください。");
        return null;
      }
      const normalized = normalizeDeckSearchText(trimmed);
      if (
        sheets.some(
          (s) =>
            s.id !== sheet.id && normalizeDeckSearchText(s.name) === normalized,
        )
      ) {
        setError("同じ名前のシートがすでに存在します。");
        return null;
      }
      try {
        const saved = await duelSheetRepository.save({
          ...sheet,
          name: trimmed,
          updatedAt: new Date().toISOString(),
        });
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("シート名を変更できませんでした。");
        return null;
      }
    },
    [refresh, sheets],
  );

  const duplicateSheet = useCallback(
    async (sheet: DuelSheet) => {
      let suffix = 2;
      let candidateName = `${sheet.name} (${suffix})`;
      while (
        sheets.some(
          (s) =>
            normalizeDeckSearchText(s.name) ===
            normalizeDeckSearchText(candidateName),
        )
      ) {
        suffix += 1;
        candidateName = `${sheet.name} (${suffix})`;
      }
      try {
        const now = new Date().toISOString();
        const created = await duelSheetRepository.save({
          id: `sheet-${crypto.randomUUID().slice(0, 8)}`,
          name: candidateName,
          archived: false,
          createdAt: now,
          updatedAt: now,
        });
        const sourceRecords = records.filter((r) => r.sheetId === sheet.id);
        for (const rec of sourceRecords) {
          await duelRecordRepository.save({
            ...rec,
            id: `duel-${crypto.randomUUID().slice(0, 8)}`,
            sheetId: created.id,
            updatedAt: now,
          });
        }
        setError(null);
        await refresh();
        return created;
      } catch {
        setError("シートを複製できませんでした。");
        return null;
      }
    },
    [records, refresh, sheets],
  );

  const toggleArchiveSheet = useCallback(
    async (sheet: DuelSheet) => {
      const activeCount = sheets.filter((s) => !s.archived).length;
      if (!sheet.archived && activeCount <= 1) {
        setError("使用中のシートは最低1つ必要です。");
        return null;
      }
      try {
        const saved = await duelSheetRepository.save({
          ...sheet,
          archived: !sheet.archived,
          updatedAt: new Date().toISOString(),
        });
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("シートの状態を変更できませんでした。");
        return null;
      }
    },
    [refresh, sheets],
  );

  const deleteSheet = useCallback(
    async (id: string) => {
      const target = sheets.find((s) => s.id === id);
      const activeCount = sheets.filter((s) => !s.archived).length;
      if (target && !target.archived && activeCount <= 1) {
        setError("最後の使用中シートは削除できません。");
        return false;
      }
      try {
        const targetRecords = records.filter((r) => r.sheetId === id);
        await Promise.all(
          targetRecords.map((r) => duelRecordRepository.remove(r.id)),
        );
        await duelSheetRepository.remove(id);
        setError(null);
        await refresh();
        return true;
      } catch {
        setError("シートを削除できませんでした。");
        return false;
      }
    },
    [records, refresh, sheets],
  );

  const addDeck = useCallback(
    async (nameOrInput: string | AddPlayerDeckInput, memoArg = "") => {
      const input: AddPlayerDeckInput =
        typeof nameOrInput === "string"
          ? { name: nameOrInput, memo: memoArg }
          : nameOrInput;
      const trimmed = input.name.trim();
      if (!trimmed) {
        return null;
      }
      try {
        const now = new Date().toISOString();
        const candidate: PlayerDeck = {
          id: `deck-${crypto.randomUUID().slice(0, 8)}`,
          name: trimmed,
          memo: (input.memo ?? "").trim(),
          aliases: input.aliases ?? [],
          pinned: input.pinned ?? false,
          preferSecond: input.preferSecond ?? false,
          archived: false,
          createdAt: now,
          updatedAt: now,
        };
        const saved = await playerDeckRepository.save(candidate);
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("デッキを登録できませんでした。入力内容を確認してください。");
        return null;
      }
    },
    [refresh],
  );

  const updateDeck = useCallback(
    async (deck: PlayerDeck) => {
      try {
        const saved = await playerDeckRepository.save({
          ...deck,
          name: deck.name.trim(),
          memo: deck.memo.trim(),
          updatedAt: new Date().toISOString(),
        });
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("デッキを更新できませんでした。入力内容を確認してください。");
        return null;
      }
    },
    [refresh],
  );

  const toggleArchiveDeck = useCallback(
    async (deck: PlayerDeck) =>
      updateDeck({ ...deck, archived: !deck.archived }),
    [updateDeck],
  );

  const togglePinDeck = useCallback(
    async (deck: PlayerDeck) => updateDeck({ ...deck, pinned: !deck.pinned }),
    [updateDeck],
  );

  const deleteDeck = useCallback(
    async (id: string) => {
      try {
        await playerDeckRepository.remove(id);
        setError(null);
        await refresh();
        return true;
      } catch {
        setError("デッキを削除できませんでした。");
        return false;
      }
    },
    [refresh],
  );

  const upsertOpponentDeck = useCallback(
    async (input: UpsertOpponentDeckInput) => {
      const trimmed = input.name.trim();
      if (!trimmed) return null;
      try {
        const normalized = normalizeDeckSearchText(trimmed);
        const existing = opponentDecks.find(
          (d) => normalizeDeckSearchText(d.name) === normalized,
        );
        const now = new Date().toISOString();
        const saved = await opponentDeckRepository.save({
          id: existing?.id ?? `opp-${crypto.randomUUID().slice(0, 8)}`,
          name: trimmed,
          aliases: input.aliases ?? existing?.aliases ?? [],
          pinned: input.pinned ?? existing?.pinned ?? false,
          hidden: input.hidden ?? existing?.hidden ?? false,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("相手デッキ候補を保存できませんでした。");
        return null;
      }
    },
    [opponentDecks, refresh],
  );

  const updateOpponentDeck = useCallback(
    async (deck: OpponentDeckMaster) => {
      try {
        const saved = await opponentDeckRepository.save({
          ...deck,
          name: deck.name.trim(),
          updatedAt: new Date().toISOString(),
        });
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("相手デッキ候補を更新できませんでした。");
        return null;
      }
    },
    [refresh],
  );

  const deleteOpponentDeck = useCallback(
    async (id: string) => {
      try {
        await opponentDeckRepository.remove(id);
        setError(null);
        await refresh();
        return true;
      } catch {
        setError("相手デッキ候補を削除できませんでした。");
        return false;
      }
    },
    [refresh],
  );

  const addTag = useCallback(
    async (rawName: string) => {
      const parsed = duelTagNameSchema.safeParse(rawName);
      if (!parsed.success) {
        setError(
          parsed.error.issues[0]?.message ?? "タグ名を確認してください。",
        );
        return null;
      }
      const normalized = normalizeDeckSearchText(parsed.data);
      if (tags.some((t) => normalizeDeckSearchText(t.name) === normalized)) {
        setError("同じタグがすでに登録されています。");
        return null;
      }
      try {
        const now = new Date().toISOString();
        const saved = await duelTagRepository.save({
          id: `tag-${crypto.randomUUID().slice(0, 8)}`,
          name: parsed.data,
          createdAt: now,
          updatedAt: now,
        });
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("タグを登録できませんでした。");
        return null;
      }
    },
    [refresh, tags],
  );

  const deleteTag = useCallback(
    async (id: string) => {
      try {
        await duelTagRepository.remove(id);
        setError(null);
        await refresh();
        return true;
      } catch {
        setError("タグを削除できませんでした。");
        return false;
      }
    },
    [refresh],
  );

  const addAliasRule = useCallback(
    async (from: string, to: string) => {
      const trimmedFrom = from.trim();
      const trimmedTo = to.trim();
      if (!trimmedFrom || !trimmedTo) {
        setError("分類元と分類先の両方を入力してください。");
        return null;
      }
      try {
        const now = new Date().toISOString();
        const saved = await aliasRuleRepository.save({
          id: `rule-${crypto.randomUUID().slice(0, 8)}`,
          from: trimmedFrom,
          to: trimmedTo,
          updatedAt: now,
        });
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("対面分類ルールを保存できませんでした。");
        return null;
      }
    },
    [refresh],
  );

  const deleteAliasRule = useCallback(
    async (id: string) => {
      try {
        await aliasRuleRepository.remove(id);
        setError(null);
        await refresh();
        return true;
      } catch {
        setError("対面分類ルールを削除できませんでした。");
        return false;
      }
    },
    [refresh],
  );

  const resetAliasRules = useCallback(async () => {
    try {
      await aliasRuleRepository.clear();
      setError(null);
      await refresh();
      return true;
    } catch {
      setError("対面分類ルールをリセットできませんでした。");
      return false;
    }
  }, [refresh]);

  const saveRecord = useCallback(
    async (input: SaveDuelRecordInput, existingId?: string) => {
      try {
        const now = new Date().toISOString();
        const targetSheetId =
          input.sheetId || activeSheetId || sheets[0]?.id || "";
        const candidate: DuelRecord = {
          id: existingId ?? `duel-${crypto.randomUUID().slice(0, 8)}`,
          sheetId: targetSheetId,
          playedAt: input.playedAt,
          matchType: input.matchType,
          rank: input.rank.trim(),
          rating: input.rating,
          dp: input.dp,
          playerDeckId: input.playerDeckId,
          playerDeckName: input.playerDeckName.trim(),
          opponentDeck: input.opponentDeck.trim(),
          opponentDeckSize: input.opponentDeckSize,
          coinFlip: input.coinFlip,
          turnOrder: input.turnOrder,
          result: input.result,
          tags: Array.from(
            new Set(input.tags.map((t) => t.trim()).filter(Boolean)),
          ),
          memo: input.memo.trim().slice(0, 500),
          updatedAt: now,
        };
        const parsed = duelRecordSchema.safeParse(candidate);
        if (!parsed.success) {
          setError(
            "入力内容が不足しています。シート・自分デッキ・相手デッキを確認してください。",
          );
          return null;
        }
        const saved = await duelRecordRepository.save(parsed.data);
        setError(null);
        await refresh();
        return saved;
      } catch {
        setError("対戦ログを保存できませんでした。もう一度お試しください。");
        return null;
      }
    },
    [activeSheetId, refresh, sheets],
  );

  const deleteRecord = useCallback(
    async (id: string) => {
      try {
        await duelRecordRepository.remove(id);
        setError(null);
        await refresh();
        return true;
      } catch {
        setError("対戦ログを削除できませんでした。");
        return false;
      }
    },
    [refresh],
  );

  const importCsvRows = useCallback(
    async (rows: readonly ParsedCsvDuelRow[]) => {
      try {
        const now = new Date().toISOString();
        const sheetByNorm = new Map<string, DuelSheet>(
          sheets.map((s) => [normalizeDeckSearchText(s.name), s]),
        );
        const deckByNorm = new Map<string, PlayerDeck>(
          decks.map((d) => [normalizeDeckSearchText(d.name), d]),
        );
        const tagByNorm = new Set<string>(
          tags.map((t) => normalizeDeckSearchText(t.name)),
        );

        let importedCount = 0;

        for (const row of rows) {
          const sheetKey = normalizeDeckSearchText(row.sheetName);
          let sheet = sheetByNorm.get(sheetKey);
          if (!sheet) {
            sheet = await duelSheetRepository.save({
              id: `sheet-${crypto.randomUUID().slice(0, 8)}`,
              name: row.sheetName,
              archived: false,
              createdAt: now,
              updatedAt: now,
            });
            sheetByNorm.set(sheetKey, sheet);
          }

          const deckKey = normalizeDeckSearchText(row.playerDeckName);
          let deck = deckByNorm.get(deckKey);
          if (!deck) {
            deck = await playerDeckRepository.save({
              id: `deck-${crypto.randomUUID().slice(0, 8)}`,
              name: row.playerDeckName,
              memo: "",
              aliases: [],
              pinned: false,
              preferSecond: false,
              archived: false,
              createdAt: now,
              updatedAt: now,
            });
            deckByNorm.set(deckKey, deck);
          }

          for (const tagName of row.tags) {
            const tagKey = normalizeDeckSearchText(tagName);
            if (!tagByNorm.has(tagKey)) {
              const valid = duelTagNameSchema.safeParse(tagName);
              if (valid.success) {
                await duelTagRepository.save({
                  id: `tag-${crypto.randomUUID().slice(0, 8)}`,
                  name: valid.data,
                  createdAt: now,
                  updatedAt: now,
                });
                tagByNorm.add(tagKey);
              }
            }
          }

          await duelRecordRepository.save({
            id: `duel-${crypto.randomUUID().slice(0, 8)}`,
            sheetId: sheet.id,
            playedAt: row.playedAt,
            matchType: row.matchType,
            rank: row.rank,
            rating: row.rating,
            dp: row.dp,
            playerDeckId: deck.id,
            playerDeckName: deck.name,
            opponentDeck: row.opponentDeck,
            opponentDeckSize: row.opponentDeckSize,
            coinFlip: row.coinFlip,
            turnOrder: row.turnOrder,
            result: row.result,
            tags: row.tags,
            memo: row.memo,
            updatedAt: now,
          });
          importedCount += 1;
        }

        setError(null);
        await refresh();
        return importedCount;
      } catch {
        setError("CSV データの取り込みに失敗しました。");
        return 0;
      }
    },
    [decks, refresh, sheets, tags],
  );

  return {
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
    refresh,
  };
}
