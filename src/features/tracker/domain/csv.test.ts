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
      "sheetName,playedAt,matchType,rank,rating,dp,playerDeckName,opponentDeck,opponentDeckSize,coinFlip,turnOrder,result,tags,memo",
      "シートA,2026-12-01T10:00:00.000Z,ランクマッチ,マスター1,,,スネークアイ,ユベル,40,表,先攻,勝ち,#事故|誘発貫通,メモ",
      "シートA,invalid-date,dc,,abc,15000,天盃龍,,35,不明,不明,l,,",
      "シートB,2026-12-02T10:00:00.000Z,room,,,,粛声,白き森,65,tails,second,lose,,",
      "シートB,2026-12-03T10:00:00.000Z,other,,,,デモンスミス,青眼,45,裏,後攻,w,,",
      "シートA,2026-12-01T10:00:00.000Z,ranked,,,, ,ユベル,,heads,first,win,,",
      "シートA,2026-12-01T10:00:00.000Z,ranked,,,,天盃龍,粛声,,tails,second,draw,,",
    ].join("\r\n");

    const parsed = parseDuelRecordsCsv(mixedCsv);
    expect(parsed.rows).toHaveLength(4);
    expect(parsed.rows[0]?.matchType).toBe("ranked");
    expect(parsed.rows[0]?.tags).toEqual(["事故", "誘発貫通"]);
    expect(parsed.rows[1]?.matchType).toBe("dc");
    expect(parsed.rows[1]?.dp).toBe(15000);
    expect(parsed.rows[1]?.opponentDeck).toBe("不明");
    expect(parsed.rows[1]?.opponentDeckSize).toBeNull();
    expect(parsed.rows[1]?.coinFlip).toBe("unknown");
    expect(parsed.rows[1]?.turnOrder).toBe("unknown");
    expect(parsed.rows[2]?.matchType).toBe("room");
    expect(parsed.rows[2]?.opponentDeckSize).toBeNull();
    expect(parsed.rows[3]?.matchType).toBe("other");
    expect(parsed.rows[3]?.opponentDeckSize).toBe(45);
    expect(parsed.errors).toHaveLength(2);
  });

  it("データ行が空の CSV をエラーで拒否する", () => {
    const emptyRes = parseDuelRecordsCsv("sheetName,playerDeckName,result\n");
    expect(emptyRes.rows).toHaveLength(0);
    expect(emptyRes.errors).toHaveLength(1);
  });

  it("日付入りの CSV ファイル名を生成する", () => {
    expect(createCsvFilename(new Date(2026, 11, 29))).toBe(
      "md-oretools-duel-records-2026-12-29.csv",
    );
  });
});
