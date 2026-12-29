import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  createCsvFilename,
  exportDuelRecordsToCsv,
  type ParsedCsvDuelRow,
  parseDuelRecordsCsv,
} from "../domain/csv";
import type { DuelRecord, DuelSheet } from "../domain/types";

interface CsvSyncPanelProps {
  sheets: readonly DuelSheet[];
  records: readonly DuelRecord[];
  onImportRows: (rows: readonly ParsedCsvDuelRow[]) => Promise<number>;
}

export function CsvSyncPanel({
  sheets,
  records,
  onImportRows,
}: CsvSyncPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [exportSheetId, setExportSheetId] = useState<string>("all");
  const [pendingRows, setPendingRows] = useState<ParsedCsvDuelRow[] | null>(
    null,
  );
  const [pendingFileName, setPendingFileName] = useState("");
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const exportTargetRecords =
    exportSheetId === "all"
      ? records
      : records.filter((r) => r.sheetId === exportSheetId);

  const handleExportCsv = () => {
    const csv = exportDuelRecordsToCsv(exportTargetRecords, sheets);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = createCsvFilename();
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setMessage(
      `対戦ログ ${exportTargetRecords.length} 件を CSV ファイルとして書き出しました。`,
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage(null);
    try {
      const text = await file.text();
      const parsed = parseDuelRecordsCsv(text);
      setPendingRows(parsed.rows);
      setPendingFileName(file.name);
      setParseErrors(parsed.errors);
    } catch {
      setPendingRows(null);
      setPendingFileName("");
      setParseErrors(["CSV ファイルを読み込めませんでした。"]);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleImport = async () => {
    if (!pendingRows || pendingRows.length === 0) return;
    setIsBusy(true);
    try {
      const count = await onImportRows(pendingRows);
      setPendingRows(null);
      setPendingFileName("");
      setParseErrors([]);
      setMessage(
        `${count} 件の対戦ログをこのブラウザへ取り込みました（未登録のシート・デッキ・タグも自動作成されます）。`,
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {message && (
        <div
          role="status"
          className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-foreground"
        >
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            CSV ファイルに書き出し
          </CardTitle>
          <CardDescription>
            すべてのデータはクラウドへ送信せず、このブラウザ内にのみ保存されています。Excel
            やスプレッドシートで自由に集計・加工したい場合は CSV
            として書き出せます（シート名列付き）。
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label
              htmlFor="csv-export-sheet"
              className="text-xs font-medium text-muted-foreground"
            >
              書き出し対象
            </label>
            <Select
              id="csv-export-sheet"
              value={exportSheetId}
              onChange={(e) => setExportSheetId(e.target.value)}
              className="w-60"
            >
              <option value="all">
                すべてのシート（全 {records.length} 件）
              </option>
              {sheets.map((sheet) => {
                const count = records.filter(
                  (r) => r.sheetId === sheet.id,
                ).length;
                return (
                  <option key={sheet.id} value={sheet.id}>
                    {sheet.name}（{count} 件）
                  </option>
                );
              })}
            </Select>
          </div>
          <Button
            type="button"
            onClick={handleExportCsv}
            disabled={exportTargetRecords.length === 0}
          >
            <Download className="h-4 w-4" />
            CSV を書き出す（{exportTargetRecords.length} 件）
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">CSV ファイルから取り込み</CardTitle>
          <CardDescription>
            md-oretools で書き出した CSV
            ファイルを取り込み、現在のデータへ追加します。CSV
            内に含まれるシート名・デッキ名・タグが未登録の場合は自動で作成されます。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => void handleFileChange(e)}
            className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-accent"
          />

          {parseErrors.length > 0 && (
            <div
              role="alert"
              className="space-y-1 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs"
            >
              <p className="font-semibold">
                読み込み時の注意（{parseErrors.length}件）
              </p>
              <ul className="max-h-28 list-disc space-y-0.5 overflow-y-auto pl-4 text-muted-foreground">
                {parseErrors.slice(0, 10).map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {pendingRows && pendingRows.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary/5 p-3">
              <div className="text-xs">
                <p className="font-medium">読み込み済み：{pendingFileName}</p>
                <p className="mt-0.5 text-muted-foreground">
                  取り込み可能な対戦ログ：{pendingRows.length} 件
                </p>
              </div>
              <Button
                type="button"
                disabled={isBusy}
                onClick={() => void handleImport()}
              >
                <Upload className="h-4 w-4" />
                {pendingRows.length} 件を取り込む
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
