import { Plus, Tag, Trash2 } from "lucide-react";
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
import { type DuelTag, duelTagNameSchema } from "../domain/types";

interface TagManagerPanelProps {
  tags: readonly DuelTag[];
  onAddTag: (name: string) => Promise<DuelTag | null>;
  onDeleteTag: (id: string) => Promise<boolean>;
}

const RECOMMENDED_TAGS = [
  "増G通った",
  "誘発貫通",
  "手札事故",
  "プレミ",
  "後攻捲り",
  "時間切れ",
];

export function TagManagerPanel({
  tags,
  onAddTag,
  onDeleteTag,
}: TagManagerPanelProps) {
  const [newTagName, setNewTagName] = useState("");
  const validation = newTagName.trim()
    ? duelTagNameSchema.safeParse(newTagName)
    : null;
  const validationError =
    validation && !validation.success
      ? (validation.error.issues[0]?.message ?? "入力内容を確認してください")
      : null;

  const handleAdd = async (nameToUse = newTagName) => {
    const created = await onAddTag(nameToUse);
    if (created && nameToUse === newTagName) {
      setNewTagName("");
    }
  };

  const registeredNames = new Set(tags.map((t) => t.name));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">登録タグを追加</CardTitle>
          <CardDescription>
            よく使う振り返りタグを登録しておくと、対戦記録フォームからワンタップで付与でき、タグ別の勝率も集計されます（1〜40文字、先頭に
            # は不要）。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input
              aria-label="新しいタグ名"
              placeholder="例: 増G通った、手札事故、誘発貫通"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault();
                  if (newTagName.trim() && !validationError) {
                    void handleAdd();
                  }
                }
              }}
              className="max-w-sm"
            />
            <Button
              type="button"
              onClick={() => void handleAdd()}
              disabled={!newTagName.trim() || Boolean(validationError)}
            >
              <Plus className="h-4 w-4" />
              追加
            </Button>
          </div>

          {validationError && (
            <p className="text-xs text-destructive">{validationError}</p>
          )}

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-muted-foreground">おすすめ候補:</span>
            {RECOMMENDED_TAGS.filter((t) => !registeredNames.has(t)).map(
              (preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 px-2 text-xs"
                  onClick={() => void handleAdd(preset)}
                >
                  <Plus className="h-3 w-3" />#{preset}
                </Button>
              ),
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1.5 text-base">
            <Tag className="h-4 w-4 text-primary" />
            登録済みタグ一覧（{tags.length}件）
          </CardTitle>
          <CardDescription>
            タグを削除しても、過去の対戦ログに記録済みのタグ表示は残ります。
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tags.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              登録済みのタグはまだありません。上のフォームやおすすめ候補から追加してください。
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 py-1 pl-3 pr-1.5"
                >
                  <Badge variant="secondary" className="px-1.5 py-0 text-xs">
                    #{tag.name}
                  </Badge>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`タグ「${tag.name}」を削除`}
                    onClick={() => {
                      if (
                        window.confirm(`タグ「#${tag.name}」を削除しますか？`)
                      ) {
                        void onDeleteTag(tag.id);
                      }
                    }}
                    className="h-6 w-6 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
