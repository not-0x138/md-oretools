import { describe, expect, it } from "vitest";
import {
  filterAndSortDeckOptions,
  parseAliasesInput,
  type SearchableDeckOption,
} from "./deckSearch";

const sampleOptions: SearchableDeckOption[] = [
  {
    id: "unknown",
    name: "不明",
    aliases: ["ふめい", "?"],
    pinned: false,
    fixed: true,
  },
  {
    id: "se",
    name: "スネークアイ",
    aliases: ["スネ", "蛇眼"],
    pinned: true,
  },
  {
    id: "tp",
    name: "天盃龍",
    aliases: ["てんぱい", "天盃"],
    pinned: false,
  },
  {
    id: "race",
    name: "R-ACE",
    aliases: ["レスキューエース"],
    pinned: false,
  },
];

describe("filterAndSortDeckOptions", () => {
  it("空クエリでは固定項目を最上位、続いてピン留め項目を優先表示する", () => {
    const result = filterAndSortDeckOptions(sampleOptions, "");
    expect(result.map((o) => o.id)).toEqual(["unknown", "se", "race", "tp"]);
  });

  it("短縮入力（エイリアス）およびひらがな・カタカナ・全角半角ゆらぎでヒットする", () => {
    expect(
      filterAndSortDeckOptions(sampleOptions, "すね").map((o) => o.id),
    ).toEqual(["se"]);
    expect(
      filterAndSortDeckOptions(sampleOptions, "テンパイ").map((o) => o.id),
    ).toEqual(["tp"]);
    expect(
      filterAndSortDeckOptions(sampleOptions, "ｒ－ａｃｅ").map((o) => o.id),
    ).toEqual(["race"]);
    expect(
      filterAndSortDeckOptions(sampleOptions, "?").map((o) => o.id),
    ).toEqual(["unknown"]);
  });
});

describe("parseAliasesInput", () => {
  it("カンマ・読点・改行区切りのエイリアスを重複排除してパースする", () => {
    expect(parseAliasesInput("スネ, 蛇眼、すね\n蛇眼 ")).toEqual([
      "スネ",
      "蛇眼",
    ]);
  });
});
