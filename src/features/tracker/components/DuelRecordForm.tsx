import { Check, ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import type { SearchableDeckOption } from "../domain/deckSearch";
import { resolveAutoTurnOrder } from "../domain/stats";
import {
  type CoinFlip,
  type DuelRecord,
  type DuelResult,
  type DuelTag,
  MATCH_TYPE_OPTIONS,
  type MatchType,
  type PlayerDeck,
  RANK_PRESETS,
  type TurnOrder,
  UNKNOWN_OPPONENT_LABEL,
} from "../domain/types";
import type { SaveDuelRecordInput } from "../hooks/useTrackerStore";
import { DeckCombobox } from "./DeckCombobox";

function toLocalDateTimeInputValue(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

interface DuelRecordFormProps {
  sheetId: string;
  decks: readonly PlayerDeck[];
  opponentOptions: readonly SearchableDeckOption[];
  tags: readonly DuelTag[];
  editingRecord: DuelRecord | null;
  onSave: (
    input: SaveDuelRecordInput,
    existingId?: string,
  ) => Promise<DuelRecord | null>;
  onCancelEdit: () => void;
  onQuickAddPlayerDeck: (name: string) => Promise<PlayerDeck | null>;
  onQuickAddOpponentDeck: (name: string) => Promise<void>;
  headerAction?: React.ReactNode;
}

export function DuelRecordForm({
  sheetId,
  decks,
  opponentOptions,
  tags,
  editingRecord,
  onSave,
  onCancelEdit,
  onQuickAddPlayerDeck,
  onQuickAddOpponentDeck,
  headerAction,
}: DuelRecordFormProps) {
  const activeDecks = useMemo(
    () => decks.filter((deck) => !deck.archived),
    [decks],
  );

  const playerDeckOptions = useMemo<SearchableDeckOption[]>(() => {
    const list =
      editingRecord &&
      !activeDecks.some((deck) => deck.id === editingRecord.playerDeckId)
        ? [
            ...activeDecks,
            ...decks.filter((deck) => deck.id === editingRecord.playerDeckId),
          ]
        : activeDecks;

    return list.map((deck) => ({
      id: deck.id,
      name: deck.archived ? `${deck.name}（アーカイブ）` : deck.name,
      aliases: deck.aliases,
      pinned: deck.pinned,
    }));
  }, [activeDecks, decks, editingRecord]);

  const [matchType, setMatchType] = useState<MatchType>("ranked");
  const [rank, setRank] = useState("");
  const [ratingText, setRatingText] = useState("");
  const [dpText, setDpText] = useState("");
  const [playerDeckId, setPlayerDeckId] = useState(
    () => activeDecks[0]?.id ?? "",
  );
  const [opponentDeck, setOpponentDeck] = useState(UNKNOWN_OPPONENT_LABEL);
  const [opponentDeckSizeText, setOpponentDeckSizeText] = useState("");
  const [coinFlip, setCoinFlip] = useState<CoinFlip>("unknown");
  const [turnOrder, setTurnOrder] = useState<TurnOrder>("unknown");
  const [isTurnOrderManuallySet, setIsTurnOrderManuallySet] = useState(false);
  const [preferSecond, setPreferSecond] = useState(false);
  const [result, setResult] = useState<DuelResult>("win");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [memo, setMemo] = useState("");
  const [showDateTime, setShowDateTime] = useState(false);
  const [playedAtLocal, setPlayedAtLocal] = useState(() =>
    toLocalDateTimeInputValue(new Date()),
  );
  const [quickDeckName, setQuickDeckName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const selectedDeck = useMemo(
    () => decks.find((d) => d.id === playerDeckId) ?? null,
    [decks, playerDeckId],
  );

  useEffect(() => {
    if (editingRecord) {
      setMatchType(editingRecord.matchType);
      setRank(editingRecord.rank);
      setRatingText(
        editingRecord.rating === null ? "" : String(editingRecord.rating),
      );
      setDpText(editingRecord.dp === null ? "" : String(editingRecord.dp));
      setPlayerDeckId(editingRecord.playerDeckId);
      setOpponentDeck(editingRecord.opponentDeck);
      setOpponentDeckSizeText(
        editingRecord.opponentDeckSize === null
          ? ""
          : String(editingRecord.opponentDeckSize),
      );
      setCoinFlip(editingRecord.coinFlip);
      setTurnOrder(editingRecord.turnOrder);
      setIsTurnOrderManuallySet(editingRecord.turnOrder !== "unknown");
      setResult(editingRecord.result);
      setSelectedTags(editingRecord.tags);
      setMemo(editingRecord.memo);
      setPlayedAtLocal(toLocalDateTimeInputValue(editingRecord.playedAt));
      setShowDateTime(true);
      return;
    }
    setPlayedAtLocal(toLocalDateTimeInputValue(new Date()));
  }, [editingRecord]);

  useEffect(() => {
    if (!editingRecord && !playerDeckId && activeDecks[0]) {
      setPlayerDeckId(activeDecks[0].id);
      setPreferSecond(activeDecks[0].preferSecond);
    }
  }, [activeDecks, editingRecord, playerDeckId]);

  const handleSelectPlayerDeck = (deckId: string) => {
    setPlayerDeckId(deckId);
    const picked = decks.find((d) => d.id === deckId);
    if (picked) {
      setPreferSecond(picked.preferSecond);
    }
  };

  const handleSelectCoin = (nextCoin: CoinFlip) => {
    setCoinFlip(nextCoin);
    const nextTurn = resolveAutoTurnOrder(
      nextCoin,
      turnOrder,
      preferSecond,
      isTurnOrderManuallySet,
    );
    setTurnOrder(nextTurn);
  };

  const handleTogglePreferSecond = (checked: boolean) => {
    setPreferSecond(checked);
    if (!isTurnOrderManuallySet && coinFlip === "heads") {
      setTurnOrder(checked ? "second" : "first");
    }
  };

  const handleSelectTurnOrder = (nextTurn: TurnOrder) => {
    setTurnOrder(nextTurn);
    setIsTurnOrderManuallySet(nextTurn !== "unknown");
  };

  const handleToggleTag = (tagName: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagName)
        ? prev.filter((t) => t !== tagName)
        : [...prev, tagName],
    );
  };

  const handleQuickAddFirstDeck = async () => {
    const trimmed = quickDeckName.trim();
    if (!trimmed) return;
    const created = await onQuickAddPlayerDeck(trimmed);
    if (created) {
      setQuickDeckName("");
      setPlayerDeckId(created.id);
      setPreferSecond(created.preferSecond);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedDeckName =
      selectedDeck?.name ?? editingRecord?.playerDeckName ?? "";
    if (!playerDeckId || !resolvedDeckName) return;

    const parsedRating =
      matchType === "rating" && ratingText.trim() !== ""
        ? Number(ratingText)
        : null;
    const parsedDp =
      matchType === "dc" && dpText.trim() !== "" ? Number(dpText) : null;
    const parsedDeckSize =
      opponentDeckSizeText.trim() !== ""
        ? Number.parseInt(opponentDeckSizeText, 10)
        : null;
    const validDeckSize =
      parsedDeckSize !== null &&
      Number.isInteger(parsedDeckSize) &&
      parsedDeckSize >= 40 &&
      parsedDeckSize <= 60
        ? parsedDeckSize
        : null;

    const playedAtDate =
      showDateTime && playedAtLocal ? new Date(playedAtLocal) : new Date();
    const playedAtIso = Number.isNaN(playedAtDate.getTime())
      ? new Date().toISOString()
      : playedAtDate.toISOString();

    setIsSaving(true);
    try {
      const saved = await onSave(
        {
          sheetId: editingRecord?.sheetId ?? sheetId,
          playedAt: playedAtIso,
          matchType,
          rank: matchType === "ranked" ? rank.trim() : "",
          rating:
            parsedRating !== null && Number.isFinite(parsedRating)
              ? parsedRating
              : null,
          dp: parsedDp !== null && Number.isFinite(parsedDp) ? parsedDp : null,
          playerDeckId,
          playerDeckName: resolvedDeckName,
          opponentDeck: opponentDeck.trim() || UNKNOWN_OPPONENT_LABEL,
          opponentDeckSize: validDeckSize,
          coinFlip,
          turnOrder,
          result,
          tags: selectedTags,
          memo: memo.slice(0, 500),
        },
        editingRecord?.id,
      );
      if (saved) {
        if (editingRecord) {
          onCancelEdit();
          setShowDateTime(false);
        }
        // 連続記録しやすいよう、種別・ランク・自分デッキ・後手設定は引き継ぐ
        setOpponentDeck(UNKNOWN_OPPONENT_LABEL);
        setOpponentDeckSizeText("");
        setCoinFlip("unknown");
        setTurnOrder("unknown");
        setIsTurnOrderManuallySet(false);
        setSelectedTags([]);
        setMemo("");
        setPlayedAtLocal(toLocalDateTimeInputValue(new Date()));
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0 py-3.5">
        <div>
          <CardTitle className="text-base">
            {editingRecord ? "対戦ログを編集" : "対戦結果を記録"}
          </CardTitle>
          <CardDescription className="text-xs">
            {editingRecord
              ? "選択した対戦ログの内容を修正します。"
              : "対戦種別・自分のデッキは前回の選択を引き継ぎます。"}
          </CardDescription>
        </div>
        <div className="flex items-center gap-1.5">
          {headerAction}
          {editingRecord && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onCancelEdit}
            >
              <X className="h-4 w-4" />
              編集キャンセル
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {playerDeckOptions.length === 0 ? (
          <div className="space-y-3 rounded-md border border-dashed border-border bg-background/40 p-4">
            <p className="text-sm font-medium">
              まずは自分のデッキを 1 つ登録しましょう
            </p>
            <p className="text-xs text-muted-foreground">
              登録したデッキはこのブラウザに保存され、次からは検索・ワンクリックで選べます。
            </p>
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="最初のデッキ名"
                placeholder="例: スネークアイ、天盃龍"
                value={quickDeckName}
                onChange={(e) => setQuickDeckName(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.nativeEvent.isComposing &&
                    e.keyCode !== 229
                  ) {
                    e.preventDefault();
                    void handleQuickAddFirstDeck();
                  }
                }}
                className="max-w-xs"
              />
              <Button
                type="button"
                onClick={() => void handleQuickAddFirstDeck()}
                disabled={!quickDeckName.trim()}
              >
                <Plus className="h-4 w-4" />
                デッキを登録
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {/* 1段目: 自分デッキ / 相手デッキ + 相手枚数 */}
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_110px]">
              <div className="space-y-1">
                <label
                  htmlFor="tracker-player-deck"
                  className="text-xs font-medium text-muted-foreground"
                >
                  自分のデッキ <span className="text-destructive">*</span>
                </label>
                <DeckCombobox
                  id="tracker-player-deck"
                  valueLabel={selectedDeck?.name ?? ""}
                  placeholder="自分のデッキを選択..."
                  options={playerDeckOptions}
                  onSelect={(opt) => handleSelectPlayerDeck(opt.id)}
                  onCreateNew={async (name) => {
                    const created = await onQuickAddPlayerDeck(name);
                    if (created) {
                      handleSelectPlayerDeck(created.id);
                    }
                  }}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="tracker-opponent-deck"
                  className="text-xs font-medium text-muted-foreground"
                >
                  相手のデッキ
                </label>
                <DeckCombobox
                  id="tracker-opponent-deck"
                  valueLabel={opponentDeck}
                  placeholder="不明（検索または新規追加）"
                  options={opponentOptions}
                  onSelect={(opt) => setOpponentDeck(opt.name)}
                  onCreateNew={async (name) => {
                    await onQuickAddOpponentDeck(name);
                    setOpponentDeck(name);
                  }}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="tracker-opponent-size"
                  className="text-xs font-medium text-muted-foreground"
                >
                  相手枚数
                </label>
                <Input
                  id="tracker-opponent-size"
                  type="text"
                  inputMode="numeric"
                  placeholder="40〜60"
                  value={opponentDeckSizeText}
                  onChange={(e) =>
                    setOpponentDeckSizeText(
                      e.target.value.replace(/[^0-9]/g, "").slice(0, 2),
                    )
                  }
                />
              </div>
            </div>

            {/* 2段目: コイントス / 先後 / 勝敗（ピル型トグル統一） */}
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    コイントス
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={preferSecond}
                      onChange={(e) =>
                        handleTogglePreferSecond(e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    後手デッキ（表→後攻）
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { value: "unknown", label: "不明" },
                      { value: "heads", label: "表" },
                      { value: "tails", label: "裏" },
                    ] as const
                  ).map((opt) => (
                    <Button
                      key={opt.value}
                      type="button"
                      size="sm"
                      variant={coinFlip === opt.value ? "default" : "outline"}
                      onClick={() => handleSelectCoin(opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">
                  先攻 / 後攻
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { value: "unknown", label: "不明" },
                      { value: "first", label: "先攻" },
                      { value: "second", label: "後攻" },
                    ] as const
                  ).map((opt) => (
                    <Button
                      key={opt.value}
                      type="button"
                      size="sm"
                      variant={turnOrder === opt.value ? "default" : "outline"}
                      onClick={() => handleSelectTurnOrder(opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">
                  勝敗
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={result === "win" ? "default" : "outline"}
                    className={
                      result === "win"
                        ? "bg-emerald-600 text-white hover:bg-emerald-500"
                        : undefined
                    }
                    onClick={() => setResult("win")}
                  >
                    WIN
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={result === "lose" ? "destructive" : "outline"}
                    onClick={() => setResult("lose")}
                  >
                    LOSE
                  </Button>
                </div>
              </div>
            </div>

            {/* 3段目: 対戦種別（ピル型）+ 種別連動動的フィールド */}
            <div className="grid gap-3 lg:grid-cols-[1fr_220px]">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">
                  対戦種別
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {MATCH_TYPE_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      type="button"
                      size="sm"
                      variant={matchType === opt.value ? "default" : "outline"}
                      onClick={() => setMatchType(opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              {matchType === "ranked" && (
                <div className="space-y-1">
                  <label
                    htmlFor="tracker-rank"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    ランク帯（任意）
                  </label>
                  <Select
                    id="tracker-rank"
                    value={rank}
                    onChange={(e) => setRank(e.target.value)}
                  >
                    <option value="">指定無し</option>
                    {RANK_PRESETS.map((preset) => (
                      <option key={preset} value={preset}>
                        {preset}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {matchType === "rating" && (
                <div className="space-y-1">
                  <label
                    htmlFor="tracker-rating"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    終了時レート（任意）
                  </label>
                  <Input
                    id="tracker-rating"
                    type="text"
                    inputMode="decimal"
                    placeholder="例: 1620.5"
                    value={ratingText}
                    onChange={(e) =>
                      setRatingText(e.target.value.replace(/[^0-9.]/g, ""))
                    }
                  />
                </div>
              )}

              {matchType === "dc" && (
                <div className="space-y-1">
                  <label
                    htmlFor="tracker-dp"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    終了時 DP（任意）
                  </label>
                  <Input
                    id="tracker-dp"
                    type="text"
                    inputMode="numeric"
                    placeholder="例: 25000"
                    value={dpText}
                    onChange={(e) =>
                      setDpText(e.target.value.replace(/[^0-9]/g, ""))
                    }
                  />
                </div>
              )}
            </div>

            {/* 4段目: メモ + 登録タグチップ + 送信 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="tracker-memo"
                  className="text-xs font-medium text-muted-foreground"
                >
                  メモ（任意）
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {memo.length} / 500
                </span>
              </div>
              <Textarea
                id="tracker-memo"
                rows={2}
                maxLength={500}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="誘発の打ちどころ・プレミ反省・相手の構築メモなど"
              />

              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground">
                    タグ:
                  </span>
                  {tags.map((tag) => {
                    const active = selectedTags.includes(tag.name);
                    return (
                      <Button
                        key={tag.id}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        className="h-6 rounded-full px-2.5 text-[11px]"
                        onClick={() => handleToggleTag(tag.name)}
                      >
                        #{tag.name}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 下部: 日時折りたたみ & 記録ボタン */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2 text-xs text-muted-foreground"
                  onClick={() => setShowDateTime((prev) => !prev)}
                >
                  {showDateTime ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  対戦日時を指定
                </Button>
                {showDateTime && (
                  <Input
                    aria-label="対戦日時"
                    type="datetime-local"
                    value={playedAtLocal}
                    onChange={(e) => setPlayedAtLocal(e.target.value)}
                    className="h-8 w-48 text-xs"
                  />
                )}
              </div>

              <Button
                type="submit"
                disabled={isSaving || !playerDeckId}
                className="min-w-36"
              >
                <Check className="h-4 w-4" />
                {editingRecord ? "変更を保存" : "対戦を記録"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
