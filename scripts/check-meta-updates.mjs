#!/usr/bin/env node
/**
 * 誘発カンペの初期テンプレートと最新環境ランキング（Game8）を比較し、
 * 新規テーマ・Tier 変動・未登録の手札誘発を検知して Markdown レポートを出力する。
 *
 * 使い方:
 *   node scripts/check-meta-updates.mjs
 *   node scripts/check-meta-updates.mjs --output meta-report.md
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const DECK_RANKING_URL = "https://game8.jp/yugioh-masterduel/423817";
const HAND_TRAP_RANKING_URL = "https://game8.jp/yugioh-masterduel/641142";

const TEMPLATE_FILES = [
  "src/features/cheat-sheet/data/templatesTopTier.ts",
  "src/features/cheat-sheet/data/templatesMidTier.ts",
  "src/features/cheat-sheet/data/templatesClassicTier.ts",
];
const CATALOG_FILE = "src/features/cheat-sheet/data/handTrapCatalog.ts";

const TIER_LABELS = {
  tier1: "Tier 1",
  tier2: "Tier 2",
  tier3: "Tier 3",
  tier4: "Tier 4",
  tier5: "Tier 5",
  other: "その他",
};

function normalizeName(text) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s・･\-－ー()（）]/g, "")
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60),
    );
}

/**
 * 既存テンプレートファイルからテーマ名・別名・Tier を読み取る。
 * ビルド前の Node 単体実行で動くよう、依存ゼロのソース解析で抽出する。
 */
function loadLocalTemplates() {
  const entries = [];
  for (const relPath of TEMPLATE_FILES) {
    const content = fs.readFileSync(path.join(ROOT_DIR, relPath), "utf8");
    const blocks = content.split(/\n\s*\{\s*\n\s*id:\s*"/).slice(1);
    for (const block of blocks) {
      const id = block.match(/^([^"]+)"/)?.[1];
      const themeName = block.match(/themeName:\s*"([^"]+)"/)?.[1];
      const tier = block.match(/tier:\s*"([^"]+)"/)?.[1] ?? "other";
      const aliasesBlock = block.match(/aliases:\s*\[([\s\S]*?)\]/)?.[1] ?? "";
      const aliases = [...aliasesBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      if (id && themeName) {
        entries.push({
          id,
          themeName,
          tier,
          aliases,
          normalizedNames: new Set([
            normalizeName(themeName),
            ...aliases.map(normalizeName),
          ]),
        });
      }
    }
  }
  return entries;
}

/**
 * handTrapCatalog.ts から HAND_TRAP_CATALOG のラベル・短縮名を読み取る。
 */
function loadLocalHandTraps() {
  const content = fs.readFileSync(path.join(ROOT_DIR, CATALOG_FILE), "utf8");
  const start = content.indexOf("export const HAND_TRAP_CATALOG");
  const end = content.indexOf("];", start);
  const section = start >= 0 && end > start ? content.slice(start, end) : "";
  const names = new Set();
  for (const m of section.matchAll(/(?:label|shortLabel):\s*"([^"]+)"/g)) {
    for (const part of m[1].split("/")) {
      names.add(normalizeName(part));
    }
  }
  return names;
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "md-oretools-meta-checker/1.0 (+https://github.com)",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (${url})`);
  }
  return res.text();
}

/**
 * Game8「更新履歴」テーブルの最新エントリから Tier 変動をフォールバック抽出する。
 * 早見表がクライアント描画ウィジェット等で静的 HTML から取得できない場合に使用する。
 */
function parseDeckUpdateHistory(html) {
  const start = html.indexOf("更新履歴</h3>");
  if (start < 0) {
    return { historyDate: null, tiers: [] };
  }
  const end = html.indexOf("</table>", start);
  if (end < 0) {
    return { historyDate: null, tiers: [] };
  }

  const section = html.slice(start, end);
  const rows = [...section.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  const latestRow = rows[1]?.[1];
  if (!latestRow) {
    return { historyDate: null, tiers: [] };
  }

  const cells = [...latestRow.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
  const historyDate = cells[0]?.[1]?.replace(/<[^>]+>/g, "").trim() ?? null;
  const bodyHtml = cells[1]?.[1] ?? "";

  const grouped = new Map();
  const seenUrls = new Set();
  const entryRegex =
    /<a[^>]+href="((?:https:\/\/game8\.jp)?\/yugioh-masterduel\/\d+)"[^>]*>([\s\S]*?)<\/a>[\s\S]{0,40}?【([^】]+)】/gi;

  for (const m of bodyHtml.matchAll(entryRegex)) {
    const rawUrl = m[1];
    const url = rawUrl.startsWith("http")
      ? rawUrl
      : `https://game8.jp${rawUrl}`;
    const name = m[2].replace(/<[^>]+>/g, "").trim();
    const changeText = m[3].trim();
    if (!name || seenUrls.has(url)) {
      continue;
    }

    const toTierMatch =
      changeText.match(/→\s*Tier\s*([1-5])/i) ??
      changeText.match(/^Tier\s*([1-5])$/i);
    let tier = null;
    if (toTierMatch) {
      tier = `tier${toTierMatch[1]}`;
    } else if (/→\s*ランク外/.test(changeText)) {
      tier = "other";
    }
    if (!tier) {
      continue;
    }

    seenUrls.add(url);
    if (!grouped.has(tier)) {
      grouped.set(tier, []);
    }
    grouped.get(tier).push({ name, url, tier });
  }

  const tiers = [...grouped.entries()].map(([tier, decks]) => ({
    tier,
    decks,
  }));

  return { historyDate, tiers };
}

/**
 * Game8 環境最強ランキング早見表から Tier1〜Tier5 のテーマ一覧を抽出する。
 * 早見表がクライアント描画等で静的 HTML から取得できない場合は更新履歴へフォールバックする。
 */
function parseDeckTierTable(html) {
  const updatedDate =
    html.match(/最終更新日[：:]\s*([0-9]{4}\.[0-9]{2}\.[0-9]{2})/)?.[1] ?? null;
  const start = html.indexOf("環境最強ランキング早見表");
  const end = html.indexOf("評価基準", start);
  const tiers = [];

  if (start >= 0 && end >= 0) {
    const section = html.slice(start, end);
    const tierDefs = [
      { key: "tier1", marker: "Tier1" },
      { key: "tier2", marker: "Tier2" },
      { key: "tier3", marker: "Tier3" },
      { key: "tier4", marker: "Tier4" },
      { key: "tier5", marker: "Tier5" },
    ];

    for (let i = 0; i < tierDefs.length; i += 1) {
      const cur = tierDefs[i];
      const next = tierDefs[i + 1];
      const curIdx = section.indexOf(`>${cur.marker}<`);
      if (curIdx < 0) {
        continue;
      }
      const nextIdx = next
        ? section.indexOf(`>${next.marker}<`, curIdx)
        : section.length;
      const slice = section.slice(
        curIdx,
        nextIdx > curIdx ? nextIdx : undefined,
      );

      const seen = new Set();
      const decks = [];
      for (const m of slice.matchAll(
        /<a[^>]+href="(https:\/\/game8\.jp\/yugioh-masterduel\/\d+)"[^>]*>([\s\S]*?)<\/a>/gi,
      )) {
        const url = m[1];
        const name = m[2].replace(/<[^>]+>/g, "").trim();
        if (name && name !== "-" && !seen.has(url)) {
          seen.add(url);
          decks.push({ name, url, tier: cur.key });
        }
      }
      tiers.push({ tier: cur.key, decks });
    }
  }

  if (tiers.length > 0) {
    return {
      updatedDate,
      tiers,
      isFallbackFromHistory: false,
      historyDate: null,
    };
  }

  const fallback = parseDeckUpdateHistory(html);
  return {
    updatedDate,
    tiers: fallback.tiers,
    isFallbackFromHistory: true,
    historyDate: fallback.historyDate,
  };
}

/**
 * Game8「新たに登場・強化されたデッキ」セクションから
 * 新パックごとの登場・強化テーマ（仮評価含む）を抽出する。
 */
function parseNewlyAddedDecks(html) {
  const start = html.indexOf("新たに登場・強化されたデッキ");
  if (start < 0) {
    return [];
  }
  const end = html.indexOf("環境最強デッキランキング早見表", start);
  const section = html.slice(start, end > start ? end : start + 15000);

  const results = [];
  let currentPack = "新パック";
  const seenUrls = new Set();

  const cellRegex = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const match of section.matchAll(cellRegex)) {
    const tag = match[1].toLowerCase();
    const inner = match[2];
    if (tag === "th") {
      const heading = inner.replace(/<[^>]+>/g, "").trim();
      if (heading) {
        currentPack = heading;
      }
      continue;
    }

    const linkMatch = inner.match(
      /<a[^>]+href="(https:\/\/game8\.jp\/yugioh-masterduel\/\d+)"[^>]*>([\s\S]*?)<\/a>/i,
    );
    if (!linkMatch) {
      continue;
    }
    const url = linkMatch[1];
    const name = linkMatch[2].replace(/<[^>]+>/g, "").trim();
    if (!name || name === "-" || seenUrls.has(url)) {
      continue;
    }
    seenUrls.add(url);

    const ratingText = inner.match(/【([^】]+)】/)?.[1]?.trim() ?? "評価未定";
    const tierMatch = ratingText.match(/Tier\s*([1-5])/i);
    const tier = tierMatch ? `tier${tierMatch[1]}` : "other";
    const isProvisional = ratingText.includes("仮");

    results.push({
      name,
      url,
      pack: currentPack,
      ratingText,
      tier,
      isProvisional,
    });
  }

  return results;
}

/**
 * Game8 手札誘発ランキング（ランクSS〜B）からカード名を抽出する。
 */
function parseHandTrapRanking(html) {
  const start = html.indexOf("手札誘発の解説");
  const end = html.indexOf("手札誘発の一覧", start);
  if (start < 0 || end < 0) {
    return { updatedDate: null, traps: [] };
  }

  const updatedDate =
    html.match(/最終更新日[：:]\s*([0-9]{4}\.[0-9]{2}\.[0-9]{2})/)?.[1] ?? null;

  const section = html.slice(start, end);
  const rankDefs = [
    { rank: "SS", marker: "ランクSS" },
    { rank: "S", marker: "ランクS" },
    { rank: "A", marker: "ランクA" },
    { rank: "B", marker: "ランクB" },
  ];

  const traps = [];
  for (let i = 0; i < rankDefs.length; i += 1) {
    const cur = rankDefs[i];
    const next = rankDefs[i + 1];
    const curIdx = section.indexOf(cur.marker);
    if (curIdx < 0) {
      continue;
    }
    const nextIdx = next
      ? section.indexOf(next.marker, curIdx)
      : section.length;
    const slice = section.slice(curIdx, nextIdx > curIdx ? nextIdx : undefined);
    const seen = new Set();
    for (const m of slice.matchAll(/alt="([^"]+?)画像"/g)) {
      const name = m[1].trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        traps.push({ name, rank: cur.rank });
      }
    }
  }

  return { updatedDate, traps };
}

const TOP_TIERS = new Set(["tier1", "tier2", "tier3", "tier4"]);

function buildReport({
  localTemplates,
  localHandTraps,
  deckRanking,
  newlyAddedDecks,
  handTrapRanking,
}) {
  const missingDecks = [];
  const tierChanges = [];
  const seenMissingUrls = new Set();
  const seenChangedThemes = new Set();
  const matchedRemoteIds = new Set();

  for (const group of deckRanking.tiers) {
    for (const remote of group.decks) {
      const norm = normalizeName(remote.name);
      // テーマ名の完全一致を優先し、別名（例: VSK9 の alias "VS" / "K9"）による下位 Tier 誤検知を防ぐ
      const matched =
        localTemplates.find((tpl) => normalizeName(tpl.themeName) === norm) ??
        localTemplates.find((tpl) => tpl.normalizedNames.has(norm));
      if (!matched) {
        if (TOP_TIERS.has(remote.tier)) {
          missingDecks.push(remote);
          seenMissingUrls.add(remote.url);
        }
      } else if (!matchedRemoteIds.has(matched.id)) {
        matchedRemoteIds.add(matched.id);
        if (matched.tier !== remote.tier) {
          tierChanges.push({
            themeName: matched.themeName,
            localTier: matched.tier,
            remoteTier: remote.tier,
            ratingText: TIER_LABELS[remote.tier],
            url: remote.url,
          });
          seenChangedThemes.add(matched.themeName);
        }
      }
    }
  }

  // 「新たに登場・強化されたデッキ」セクションの上位テーマ（Tier 1〜4・仮評価含む）を検知
  const newFeaturedDecks = [];
  for (const item of newlyAddedDecks) {
    if (!TOP_TIERS.has(item.tier)) {
      continue;
    }
    const norm = normalizeName(item.name);
    const matched =
      localTemplates.find((tpl) => normalizeName(tpl.themeName) === norm) ??
      localTemplates.find((tpl) => tpl.normalizedNames.has(norm));
    if (!matched) {
      if (!seenMissingUrls.has(item.url)) {
        newFeaturedDecks.push(item);
        seenMissingUrls.add(item.url);
      }
    } else {
      matchedRemoteIds.add(matched.id);
      if (
        matched.tier !== item.tier &&
        !seenChangedThemes.has(matched.themeName)
      ) {
        tierChanges.push({
          themeName: matched.themeName,
          localTier: matched.tier,
          remoteTier: item.tier,
          ratingText: item.ratingText,
          url: item.url,
        });
        seenChangedThemes.add(matched.themeName);
      }
    }
  }

  // 早見表の全件が取得できた場合のみ、未掲載テーマのランク外降格を検知する
  // （クライアント描画等によるフォールバック時は全件比較できないため誤検知を防ぐ）
  const hasFullTierTable =
    !deckRanking.isFallbackFromHistory && deckRanking.tiers.length > 0;
  if (hasFullTierTable) {
    for (const tpl of localTemplates) {
      if (
        TOP_TIERS.has(tpl.tier) &&
        !matchedRemoteIds.has(tpl.id) &&
        !seenChangedThemes.has(tpl.themeName)
      ) {
        tierChanges.push({
          themeName: tpl.themeName,
          localTier: tpl.tier,
          remoteTier: "other",
          ratingText: "ランク外",
          url: DECK_RANKING_URL,
        });
        seenChangedThemes.add(tpl.themeName);
      }
    }
  }

  const missingHandTraps = handTrapRanking.traps.filter(
    (ht) => !localHandTraps.has(normalizeName(ht.name)),
  );

  const hasChanges =
    missingDecks.length > 0 ||
    newFeaturedDecks.length > 0 ||
    tierChanges.length > 0 ||
    missingHandTraps.length > 0;

  const lines = [
    "## 誘発カンペ 環境アップデート差分レポート",
    "",
    `- チェック日時: ${new Date().toISOString().slice(0, 10)}`,
    `- 現在の登録テーマ数: ${localTemplates.length} 件`,
    `- デッキランキング参照元: ${DECK_RANKING_URL}（最終更新: ${deckRanking.updatedDate ?? "不明"}）`,
    `- 手札誘発ランキング参照元: ${HAND_TRAP_RANKING_URL}（最終更新: ${handTrapRanking.updatedDate ?? "不明"}）`,
    ...(deckRanking.isFallbackFromHistory
      ? [
          `- 照合方式: 早見表がクライアント描画のため、最新更新履歴（${deckRanking.historyDate ?? "不明"}）からフォールバック照合`,
        ]
      : []),
    "",
  ];

  if (!hasChanges) {
    lines.push(
      "Tier 1〜Tier 4 のデッキ（新登場・仮評価含む）および上位手札誘発に未反映の差分はありません。",
    );
  } else {
    if (newFeaturedDecks.length > 0) {
      lines.push(
        "### 新たに登場・強化された注目テーマ（Tier 1〜4・仮評価含む）",
        "",
      );
      for (const d of newFeaturedDecks) {
        lines.push(
          `- [ ] **${d.name}**（${d.ratingText} / ${d.pack}） - ${d.url}`,
        );
      }
      lines.push("");
    }

    if (missingDecks.length > 0) {
      lines.push("### 未登録の環境上位テーマ（Tier 1〜Tier 4）", "");
      for (const d of missingDecks) {
        lines.push(`- [ ] **${d.name}**（${TIER_LABELS[d.tier]}） - ${d.url}`);
      }
      lines.push("");
    }

    if (tierChanges.length > 0) {
      lines.push("### Tier 変動が検知された既存テーマ", "");
      for (const c of tierChanges) {
        lines.push(
          `- [ ] **${c.themeName}**: ${TIER_LABELS[c.localTier] ?? c.localTier} → **${c.ratingText}**`,
        );
      }
      lines.push("");
    }

    if (missingHandTraps.length > 0) {
      lines.push("### 未登録の上位手札誘発（Tier SS〜B）", "");
      for (const ht of missingHandTraps) {
        lines.push(`- [ ] **${ht.name}**（ランク${ht.rank}）`);
      }
      lines.push("");
    }

    lines.push(
      "---",
      "### 更新手順",
      "ローカルで Antigravity に「この Issue の内容に沿って `update-cheat-sheet` スキルで誘発カンペを更新して」と指示してください。",
    );
  }

  return {
    hasChanges,
    newFeaturedDecks,
    missingDecks,
    tierChanges,
    missingHandTraps,
    markdown: `${lines.join("\n")}\n`,
  };
}

function parseArgs(argv) {
  let outputPath = null;
  let githubOutput = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--output" && argv[i + 1]) {
      outputPath = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--github-output" && argv[i + 1]) {
      githubOutput = argv[i + 1];
      i += 1;
    }
  }
  return { outputPath, githubOutput };
}

async function main() {
  const { outputPath, githubOutput } = parseArgs(process.argv.slice(2));
  const localTemplates = loadLocalTemplates();
  const localHandTraps = loadLocalHandTraps();

  const [deckHtml, handTrapHtml] = await Promise.all([
    fetchHtml(DECK_RANKING_URL),
    fetchHtml(HAND_TRAP_RANKING_URL),
  ]);

  const deckRanking = parseDeckTierTable(deckHtml);
  const newlyAddedDecks = parseNewlyAddedDecks(deckHtml);
  const handTrapRanking = parseHandTrapRanking(handTrapHtml);

  const report = buildReport({
    localTemplates,
    localHandTraps,
    deckRanking,
    newlyAddedDecks,
    handTrapRanking,
  });

  if (outputPath) {
    fs.writeFileSync(outputPath, report.markdown, "utf8");
  }
  if (githubOutput) {
    fs.appendFileSync(
      githubOutput,
      `has_changes=${report.hasChanges ? "true" : "false"}\n`,
      "utf8",
    );
  }

  console.log(report.markdown);
}

main().catch((err) => {
  console.error("[check-meta-updates] エラー:", err);
  process.exitCode = 1;
});
