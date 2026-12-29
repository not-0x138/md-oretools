import {
  type CoinFlip,
  DEFAULT_SHEET_NAME,
  type DuelRecord,
  type DuelResult,
  type DuelSheet,
  type MatchType,
  type TurnOrder,
  UNKNOWN_OPPONENT_LABEL,
} from "./types";

export const CSV_HEADERS = [
  "sheetName",
  "playedAt",
  "matchType",
  "rank",
  "rating",
  "dp",
  "playerDeckName",
  "opponentDeck",
  "opponentDeckSize",
  "coinFlip",
  "turnOrder",
  "result",
  "tags",
  "memo",
] as const;

export interface ParsedCsvDuelRow {
  sheetName: string;
  playedAt: string;
  matchType: MatchType;
  rank: string;
  rating: number | null;
  dp: number | null;
  playerDeckName: string;
  opponentDeck: string;
  opponentDeckSize: number | null;
  coinFlip: CoinFlip;
  turnOrder: TurnOrder;
  result: DuelResult;
  tags: string[];
  memo: string;
}

export interface CsvParseResult {
  rows: ParsedCsvDuelRow[];
  errors: string[];
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportDuelRecordsToCsv(
  records: readonly DuelRecord[],
  sheets: readonly DuelSheet[],
): string {
  const sheetNameMap = new Map(sheets.map((s) => [s.id, s.name]));
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const record of records) {
    const sheetName = sheetNameMap.get(record.sheetId) ?? DEFAULT_SHEET_NAME;
    const row = [
      sheetName,
      record.playedAt,
      record.matchType,
      record.rank,
      record.rating === null ? "" : String(record.rating),
      record.dp === null ? "" : String(record.dp),
      record.playerDeckName,
      record.opponentDeck,
      record.opponentDeckSize === null ? "" : String(record.opponentDeckSize),
      record.coinFlip,
      record.turnOrder,
      record.result,
      record.tags.join("|"),
      record.memo,
    ];
    lines.push(row.map(escapeCsvCell).join(","));
  }

  // Excel で日本語が文字化けしないよう UTF-8 BOM を先頭に付与する
  return `\uFEFF${lines.join("\n")}`;
}

function parseRawCsvRows(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          currentCell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentCell);
      currentCell = "";
    } else if (ch === "\r") {
      if (cleaned[i + 1] === "\n") {
        i += 1;
      }
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else if (ch === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim().length > 0));
}

function parseMatchType(raw: string): MatchType {
  const v = raw.trim().toLowerCase();
  if (v === "ranked" || v === "ランクマッチ" || v === "ランク戦") {
    return "ranked";
  }
  if (v === "rating" || v === "レート戦" || v === "レート") {
    return "rating";
  }
  if (v === "dc" || v === "デュエリストカップ") {
    return "dc";
  }
  if (v === "room" || v === "ルームマッチ" || v === "ルーム") {
    return "room";
  }
  return "other";
}

function parseCoinFlip(raw: string): CoinFlip {
  const v = raw.trim().toLowerCase();
  if (v === "heads" || v === "表" || v === "win" || v === "勝ち") {
    return "heads";
  }
  if (v === "tails" || v === "裏" || v === "lose" || v === "負け") {
    return "tails";
  }
  return "unknown";
}

function parseTurnOrder(raw: string): TurnOrder {
  const v = raw.trim().toLowerCase();
  if (v === "first" || v === "先攻" || v === "先") {
    return "first";
  }
  if (v === "second" || v === "後攻" || v === "後") {
    return "second";
  }
  return "unknown";
}

function parseDuelResult(raw: string): DuelResult | null {
  const v = raw.trim().toLowerCase();
  if (v === "win" || v === "勝ち" || v === "勝" || v === "w") {
    return "win";
  }
  if (v === "lose" || v === "負け" || v === "敗" || v === "l") {
    return "lose";
  }
  return null;
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function parseNullableDeckSize(raw: string): number | null {
  const num = parseNullableNumber(raw);
  if (num === null) return null;
  const rounded = Math.trunc(num);
  if (rounded < 40 || rounded > 60) return null;
  return rounded;
}

export function parseDuelRecordsCsv(csvText: string): CsvParseResult {
  const rawRows = parseRawCsvRows(csvText);
  if (rawRows.length < 2) {
    return {
      rows: [],
      errors: [
        "読み込めるデータ行が見つかりませんでした。ヘッダー行と1件以上のデータを含むCSVを選択してください。",
      ],
    };
  }

  const headerRow = rawRows[0] ?? [];
  const headerIndex = new Map<string, number>();
  headerRow.forEach((col, index) => {
    headerIndex.set(col.trim(), index);
  });

  if (!headerIndex.has("playerDeckName") || !headerIndex.has("result")) {
    return {
      rows: [],
      errors: [
        "必須列（playerDeckName, result）が見つかりません。md-oretools で書き出した CSV 形式を確認してください。",
      ],
    };
  }

  const getCell = (row: string[], key: string): string => {
    const idx = headerIndex.get(key);
    return idx === undefined ? "" : (row[idx] ?? "");
  };

  const rows: ParsedCsvDuelRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < rawRows.length; i += 1) {
    const rawRow = rawRows[i];
    if (!rawRow) continue;
    const lineNo = i + 1;

    const playerDeckName = getCell(rawRow, "playerDeckName").trim();
    if (!playerDeckName) {
      errors.push(`${lineNo}行目: 自分のデッキ名が空のためスキップしました。`);
      continue;
    }

    const result = parseDuelResult(getCell(rawRow, "result"));
    if (!result) {
      errors.push(
        `${lineNo}行目: 勝敗（win / lose）が不正なためスキップしました。`,
      );
      continue;
    }

    const playedAtRaw = getCell(rawRow, "playedAt").trim();
    const playedAtDate = playedAtRaw ? new Date(playedAtRaw) : new Date();
    const playedAt = Number.isNaN(playedAtDate.getTime())
      ? new Date().toISOString()
      : playedAtDate.toISOString();

    const tagsRaw = getCell(rawRow, "tags").trim();
    const tags = tagsRaw
      ? tagsRaw
          .split("|")
          .map((t) => t.trim().replace(/^#/, ""))
          .filter((t) => t.length > 0 && t.length <= 40)
      : [];

    rows.push({
      sheetName: getCell(rawRow, "sheetName").trim() || DEFAULT_SHEET_NAME,
      playedAt,
      matchType: parseMatchType(getCell(rawRow, "matchType")),
      rank: getCell(rawRow, "rank").trim(),
      rating: parseNullableNumber(getCell(rawRow, "rating")),
      dp: parseNullableNumber(getCell(rawRow, "dp")),
      playerDeckName,
      opponentDeck:
        getCell(rawRow, "opponentDeck").trim() || UNKNOWN_OPPONENT_LABEL,
      opponentDeckSize: parseNullableDeckSize(
        getCell(rawRow, "opponentDeckSize"),
      ),
      coinFlip: parseCoinFlip(getCell(rawRow, "coinFlip")),
      turnOrder: parseTurnOrder(getCell(rawRow, "turnOrder")),
      result,
      tags,
      memo: getCell(rawRow, "memo").slice(0, 500),
    });
  }

  return { rows, errors };
}

export function createCsvFilename(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `md-oretools-duel-records-${y}-${m}-${d}.csv`;
}
