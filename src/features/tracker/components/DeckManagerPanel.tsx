import {
  Archive,
  ArchiveRestore,
  Eye,
  EyeOff,
  Pencil,
  Pin,
  PinOff,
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
import {
  normalizeDeckSearchText,
  parseAliasesInput,
} from "../domain/deckSearch";
import type { OpponentDeckMaster, PlayerDeck } from "../domain/types";
import type {
  AddPlayerDeckInput,
  UpsertOpponentDeckInput,
} from "../hooks/useTrackerStore";

interface DeckManagerPanelProps {
  decks: readonly PlayerDeck[];
  opponentDecks: readonly OpponentDeckMaster[];
  onAddDeck: (input: AddPlayerDeckInput) => Promise<PlayerDeck | null>;
  onUpdateDeck: (deck: PlayerDeck) => Promise<PlayerDeck | null>;
  onToggleArchive: (deck: PlayerDeck) => Promise<PlayerDeck | null>;
  onTogglePinDeck: (deck: PlayerDeck) => Promise<PlayerDeck | null>;
  onDeleteDeck: (id: string) => Promise<boolean>;
  onUpsertOpponentDeck: (
    input: UpsertOpponentDeckInput,
  ) => Promise<OpponentDeckMaster | null>;
  onUpdateOpponentDeck: (
    deck: OpponentDeckMaster,
  ) => Promise<OpponentDeckMaster | null>;
  onDeleteOpponentDeck: (id: string) => Promise<boolean>;
}

type DeckSubTab = "player" | "opponent";

export function DeckManagerPanel({
  decks,
  opponentDecks,
  onAddDeck,
  onUpdateDeck,
  onToggleArchive,
  onTogglePinDeck,
  onDeleteDeck,
  onUpsertOpponentDeck,
  onUpdateOpponentDeck,
  onDeleteOpponentDeck,
}: DeckManagerPanelProps) {
  const [subTab, setSubTab] = useState<DeckSubTab>("player");
  const [query, setQuery] = useState("");

  // 自分のデッキ用ステート
  const [newName, setNewName] = useState("");
  const [newAliases, setNewAliases] = useState("");
  const [newMemo, setNewMemo] = useState("");
  const [newPreferSecond, setNewPreferSecond] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editAliases, setEditAliases] = useState("");
  const [editMemo, setEditMemo] = useState("");
  const [editPreferSecond, setEditPreferSecond] = useState(false);

  // 相手デッキ候補用ステート
  const [newOppName, setNewOppName] = useState("");
  const [newOppAliases, setNewOppAliases] = useState("");
  const [showHiddenOpp, setShowHiddenOpp] = useState(false);
  const [editingOppId, setEditingOppId] = useState<string | null>(null);
  const [editOppName, setEditOppName] = useState("");
  const [editOppAliases, setEditOppAliases] = useState("");

  const activeDecks = useMemo(
    () => decks.filter((deck) => !deck.archived),
    [decks],
  );
  const archivedDecks = useMemo(
    () => decks.filter((deck) => deck.archived),
    [decks],
  );

  const visiblePlayerDecks = useMemo(() => {
    const source = showArchived ? archivedDecks : activeDecks;
    const norm = normalizeDeckSearchText(query);
    const filtered = norm
      ? source.filter(
          (d) =>
            normalizeDeckSearchText(d.name).includes(norm) ||
            d.aliases.some((a) => normalizeDeckSearchText(a).includes(norm)),
        )
      : [...source];
    return filtered.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.name.localeCompare(b.name, "ja");
    });
  }, [activeDecks, archivedDecks, query, showArchived]);

  const activeOppDecks = useMemo(
    () => opponentDecks.filter((d) => !d.hidden),
    [opponentDecks],
  );
  const hiddenOppDecks = useMemo(
    () => opponentDecks.filter((d) => d.hidden),
    [opponentDecks],
  );

  const visibleOppDecks = useMemo(() => {
    const source = showHiddenOpp ? hiddenOppDecks : activeOppDecks;
    const norm = normalizeDeckSearchText(query);
    const filtered = norm
      ? source.filter(
          (d) =>
            normalizeDeckSearchText(d.name).includes(norm) ||
            d.aliases.some((a) => normalizeDeckSearchText(a).includes(norm)),
        )
      : [...source];
    return filtered.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.name.localeCompare(b.name, "ja");
    });
  }, [activeOppDecks, hiddenOppDecks, query, showHiddenOpp]);

  const handleAddPlayerDeck = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created = await onAddDeck({
      name: trimmed,
      memo: newMemo,
      aliases: parseAliasesInput(newAliases),
      preferSecond: newPreferSecond,
    });
    if (created) {
      setNewName("");
      setNewAliases("");
      setNewMemo("");
      setNewPreferSecond(false);
    }
  };

  const handleSavePlayerEdit = async (deck: PlayerDeck) => {
    if (!editName.trim()) return;
    const updated = await onUpdateDeck({
      ...deck,
      name: editName.trim(),
      aliases: parseAliasesInput(editAliases),
      memo: editMemo.trim(),
      preferSecond: editPreferSecond,
    });
    if (updated) {
      setEditingId(null);
    }
  };

  const handleAddOpponentDeck = async () => {
    const trimmed = newOppName.trim();
    if (!trimmed) return;
    const saved = await onUpsertOpponentDeck({
      name: trimmed,
      aliases: parseAliasesInput(newOppAliases),
    });
    if (saved) {
      setNewOppName("");
      setNewOppAliases("");
    }
  };

  const handleSaveOpponentEdit = async (deck: OpponentDeckMaster) => {
    if (!editOppName.trim()) return;
    const updated = await onUpdateOpponentDeck({
      ...deck,
      name: editOppName.trim(),
      aliases: parseAliasesInput(editOppAliases),
    });
    if (updated) {
      setEditingOppId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-border bg-card p-1">
          <Button
            type="button"
            size="sm"
            variant={subTab === "player" ? "default" : "ghost"}
            onClick={() => setSubTab("player")}
          >
            自分のデッキ ({activeDecks.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={subTab === "opponent" ? "default" : "ghost"}
            onClick={() => setSubTab("opponent")}
          >
            相手デッキ候補・短縮入力 ({activeOppDecks.length})
          </Button>
        </div>

        <div className="relative flex items-center gap-1.5">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            aria-label="名前・短縮入力で検索"
            placeholder="名前・短縮入力で検索..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 w-56 pl-8 text-xs"
          />
          {query && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 px-2 text-xs"
              onClick={() => setQuery("")}
            >
              クリア
            </Button>
          )}
        </div>
      </div>

      {subTab === "player" ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">自分のデッキを登録</CardTitle>
              <CardDescription>
                短縮入力（例:
                「スネ,蛇眼」）や「後手デッキ」設定を登録しておくと、対戦記録時の検索・自動選択が高速になります。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2.5 md:grid-cols-3">
                <Input
                  aria-label="デッキ名"
                  placeholder="デッキ名（例: スネークアイ、天盃龍）"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.nativeEvent.isComposing &&
                      e.keyCode !== 229
                    ) {
                      e.preventDefault();
                      void handleAddPlayerDeck();
                    }
                  }}
                />
                <Input
                  aria-label="短縮入力（カンマ区切り）"
                  placeholder="短縮入力（任意: スネ, 蛇眼）"
                  value={newAliases}
                  onChange={(e) => setNewAliases(e.target.value)}
                />
                <Input
                  aria-label="デッキのメモ"
                  placeholder="メモ（任意: 誘発枚数や型など）"
                  value={newMemo}
                  onChange={(e) => setNewMemo(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={newPreferSecond}
                    onChange={(e) => setNewPreferSecond(e.target.checked)}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  後手デッキとして扱う（コイン表で自動的に後攻を選択）
                </label>
                <Button
                  type="button"
                  onClick={() => void handleAddPlayerDeck()}
                  disabled={!newName.trim()}
                >
                  <Plus className="h-4 w-4" />
                  登録
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle className="text-base">登録済みデッキ一覧</CardTitle>
                <CardDescription>
                  ピン留めしたデッキは選択候補の先頭に優先表示されます。
                </CardDescription>
              </div>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={!showArchived ? "default" : "outline"}
                  onClick={() => setShowArchived(false)}
                >
                  使用中 ({activeDecks.length})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={showArchived ? "default" : "outline"}
                  onClick={() => setShowArchived(true)}
                >
                  アーカイブ ({archivedDecks.length})
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {visiblePlayerDecks.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  該当するデッキはありません。
                </p>
              ) : (
                <div className="space-y-2.5">
                  {visiblePlayerDecks.map((deck) => {
                    const isEditing = editingId === deck.id;
                    return (
                      <div
                        key={deck.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background/40 p-3"
                      >
                        {isEditing ? (
                          <div className="flex flex-1 flex-col gap-2">
                            <div className="grid gap-2 md:grid-cols-3">
                              <Input
                                aria-label="デッキ名を編集"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                              />
                              <Input
                                aria-label="短縮入力を編集"
                                placeholder="短縮入力（カンマ区切り）"
                                value={editAliases}
                                onChange={(e) => setEditAliases(e.target.value)}
                              />
                              <Input
                                aria-label="メモを編集"
                                placeholder="メモ（任意）"
                                value={editMemo}
                                onChange={(e) => setEditMemo(e.target.value)}
                              />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                                <input
                                  type="checkbox"
                                  checked={editPreferSecond}
                                  onChange={(e) =>
                                    setEditPreferSecond(e.target.checked)
                                  }
                                  className="h-3.5 w-3.5 accent-primary"
                                />
                                後手デッキ（コイン表で後攻）
                              </label>
                              <div className="flex gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() =>
                                    void handleSavePlayerEdit(deck)
                                  }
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
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {deck.pinned && (
                                  <Pin className="h-3.5 w-3.5 text-amber-400" />
                                )}
                                <span className="font-medium">{deck.name}</span>
                                {deck.preferSecond && (
                                  <Badge
                                    variant="secondary"
                                    className="text-[10px]"
                                  >
                                    後手デッキ
                                  </Badge>
                                )}
                                {deck.archived && (
                                  <Badge
                                    variant="muted"
                                    className="text-[10px]"
                                  >
                                    アーカイブ
                                  </Badge>
                                )}
                              </div>
                              {deck.aliases.length > 0 && (
                                <p className="text-[11px] text-muted-foreground">
                                  短縮入力: {deck.aliases.join(" / ")}
                                </p>
                              )}
                              {deck.memo && (
                                <p className="text-xs text-muted-foreground">
                                  {deck.memo}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant={deck.pinned ? "secondary" : "outline"}
                                onClick={() => void onTogglePinDeck(deck)}
                              >
                                {deck.pinned ? (
                                  <>
                                    <PinOff className="h-3.5 w-3.5" />
                                    優先解除
                                  </>
                                ) : (
                                  <>
                                    <Pin className="h-3.5 w-3.5" />
                                    優先表示
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingId(deck.id);
                                  setEditName(deck.name);
                                  setEditAliases(deck.aliases.join(", "));
                                  setEditMemo(deck.memo);
                                  setEditPreferSecond(deck.preferSecond);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                編集
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => void onToggleArchive(deck)}
                              >
                                {deck.archived ? (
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
                                aria-label={`${deck.name}を削除`}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `デッキ「${deck.name}」を削除しますか？\n※過去の対戦ログは残りますが、使わなくなっただけのデッキは「アーカイブ」がおすすめです。`,
                                    )
                                  ) {
                                    void onDeleteDeck(deck.id);
                                  }
                                }}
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
        </>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                相手デッキ候補・短縮入力を追加
              </CardTitle>
              <CardDescription>
                よく当たる相手デッキを事前登録し、ピン留めや短縮入力（例:
                「てんぱい」「?」）を設定すると記録フォームで素早く選択できます。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
                <Input
                  aria-label="相手デッキ名"
                  placeholder="相手デッキ名（例: 天盃龍、不明）"
                  value={newOppName}
                  onChange={(e) => setNewOppName(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.nativeEvent.isComposing &&
                      e.keyCode !== 229
                    ) {
                      e.preventDefault();
                      void handleAddOpponentDeck();
                    }
                  }}
                />
                <Input
                  aria-label="相手デッキの短縮入力"
                  placeholder="短縮入力（例: てんぱい, 天盃）"
                  value={newOppAliases}
                  onChange={(e) => setNewOppAliases(e.target.value)}
                />
                <Button
                  type="button"
                  onClick={() => void handleAddOpponentDeck()}
                  disabled={!newOppName.trim()}
                >
                  <Plus className="h-4 w-4" />
                  候補に追加
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle className="text-base">
                  相手デッキ候補マスター
                </CardTitle>
                <CardDescription>
                  表示中 {activeOppDecks.length}件 / 非表示{" "}
                  {hiddenOppDecks.length}
                  件（誘発カンペのテーマも自動候補に入ります）
                </CardDescription>
              </div>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={!showHiddenOpp ? "default" : "outline"}
                  onClick={() => setShowHiddenOpp(false)}
                >
                  表示中 ({activeOppDecks.length})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={showHiddenOpp ? "default" : "outline"}
                  onClick={() => setShowHiddenOpp(true)}
                >
                  非表示 ({hiddenOppDecks.length})
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {visibleOppDecks.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  カスタム登録された相手デッキ候補はまだありません。
                </p>
              ) : (
                <div className="space-y-2.5">
                  {visibleOppDecks.map((deck) => {
                    const isEditing = editingOppId === deck.id;
                    return (
                      <div
                        key={deck.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background/40 p-3"
                      >
                        {isEditing ? (
                          <div className="flex flex-1 flex-wrap items-center gap-2">
                            <Input
                              aria-label="相手デッキ名を編集"
                              value={editOppName}
                              onChange={(e) => setEditOppName(e.target.value)}
                              className="min-w-40 flex-1"
                            />
                            <Input
                              aria-label="短縮入力を編集"
                              placeholder="短縮入力（カンマ区切り）"
                              value={editOppAliases}
                              onChange={(e) =>
                                setEditOppAliases(e.target.value)
                              }
                              className="min-w-40 flex-1"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleSaveOpponentEdit(deck)}
                              disabled={!editOppName.trim()}
                            >
                              保存
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingOppId(null)}
                            >
                              キャンセル
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                {deck.pinned && (
                                  <Pin className="h-3.5 w-3.5 text-amber-400" />
                                )}
                                <span className="font-medium">{deck.name}</span>
                              </div>
                              {deck.aliases.length > 0 && (
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                  短縮入力: {deck.aliases.join(" / ")}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant={deck.pinned ? "secondary" : "outline"}
                                onClick={() =>
                                  void onUpdateOpponentDeck({
                                    ...deck,
                                    pinned: !deck.pinned,
                                  })
                                }
                              >
                                {deck.pinned ? (
                                  <>
                                    <PinOff className="h-3.5 w-3.5" />
                                    優先解除
                                  </>
                                ) : (
                                  <>
                                    <Pin className="h-3.5 w-3.5" />
                                    優先表示
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingOppId(deck.id);
                                  setEditOppName(deck.name);
                                  setEditOppAliases(deck.aliases.join(", "));
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                編集
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  void onUpdateOpponentDeck({
                                    ...deck,
                                    hidden: !deck.hidden,
                                  })
                                }
                              >
                                {deck.hidden ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5" />
                                    表示する
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    非表示
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={`${deck.name}を削除`}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `相手デッキ候補「${deck.name}」を削除しますか？`,
                                    )
                                  ) {
                                    void onDeleteOpponentDeck(deck.id);
                                  }
                                }}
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
        </>
      )}
    </div>
  );
}
