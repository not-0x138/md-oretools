import { describe, expect, it } from "vitest";
import {
  createCsvFilename,
  exportDuelRecordsToCsv,
  parseDuelRecordsCsv,
} from "./csv";
import type { DuelRecord, DuelSheet } from "./types";

const sheets: DuelSheet[] = [
  {
    id: "sheet-1",
    name: "2026年12月 ランク戦",
    archived: false,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
];

const sampleRecord: DuelRecord = {
  id: "rec-1",
  sheetId: "sheet-1",
  playedAt: "2026-12-10T12:34:56.000Z",
  matchType: "rating",
  rank: "",
  rating: 1620.5,
  dp: null,
  playerDeckId: "deck-1",
  playerDeckName: "スネークアイ",
  opponentDeck: "天盃龍",
  opponentDeckSize: 40,
  coinFlip: "heads",
  turnOrder: "first",
  result: "win",
  tags: ["増G通った", "誘発貫通"],
  memo: '1行目, "引用"\n2行目',
  updatedAt: "2026-12-10T12:34:56.000Z",
};

describe("exportDuelRecordsToCsv & parseDuelRecordsCsv", () => {
  it("カンマ・改行・ダブルクォート・タグを含む対戦ログを往復変換できる", () => {
    const csv = exportDuelRecordsToCsv([sampleRecord], sheets);
    expect(csv.startsWith("\uFEFF")).toBe(true);

    const parsed = parseDuelRecordsCsv(csv);
    expect(parsed.errors).toEqual([]);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]).toEqual({
      sheetName: "2026年12月 ランク戦",
      playedAt: "2026-12-10T12:34:56.000Z",
      matchType: "rating",
      rank: "",
      rating: 1620.5,
      dp: null,
      playerDeckName: "スネークアイ",
      opponentDeck: "天盃龍",
      opponentDeckSize: 40,
      coinFlip: "heads",
      turnOrder: "first",
      result: "win",
      tags: ["増G通った", "誘発貫通"],
      memo: '1行目, "引用"\n2行目',
    });
  });

  it("必須列不足や不正行を日本語エラーで報告しつつ正常行のみ取り込む", () => {
    const brokenHeader = parseDuelRecordsCsv("foo,bar\n1,2");
    expect(brokenHeader.rows).toHaveLength(0);
    expect(brokenHeader.errors[0]).toContain("必須列");

    const mixedCsv = [
      "sheetName,playerDeckName,opponentDeck,result,coinFlip,turnOrder",
      "シートA,スネークアイ,ユベル,勝ち,表,先攻",
      "シートA,,ユベル,win,heads,first",
      "シートA,天盃龍,粛声,draw,tails,second",
    ].join("\n");

    const parsed = parseDuelRecordsCsv(mixedCsv);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]?.result).toBe("win");
    expect(parsed.rows[0]?.coinFlip).toBe("heads");
    expect(parsed.rows[0]?.turnOrder).toBe("first");
    expect(parsed.errors).toHaveLength(2);
  });

  it("日付入りの CSV ファイル名を生成する", () => {
    expect(createCsvFilename(new Date(2026, 11, 29))).toBe(
      "md-oretools-duel-records-2026-12-29.csv",
    );
  });
});
