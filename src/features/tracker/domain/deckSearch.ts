export interface SearchableDeckOption {
  id: string;
  name: string;
  aliases: readonly string[];
  pinned: boolean;
  fixed?: boolean;
}

export function normalizeDeckSearchText(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60),
    )
    .trim();
}

export function filterAndSortDeckOptions<T extends SearchableDeckOption>(
  options: readonly T[],
  query: string,
): T[] {
  const normalizedQuery = normalizeDeckSearchText(query);

  const matched =
    normalizedQuery.length === 0
      ? [...options]
      : options.filter((option) => {
          if (normalizeDeckSearchText(option.name).includes(normalizedQuery)) {
            return true;
          }
          return option.aliases.some((alias) =>
            normalizeDeckSearchText(alias).includes(normalizedQuery),
          );
        });

  return matched.sort((a, b) => {
    if (Boolean(a.fixed) !== Boolean(b.fixed)) {
      return a.fixed ? -1 : 1;
    }
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    if (normalizedQuery.length > 0) {
      const aExact =
        normalizeDeckSearchText(a.name) === normalizedQuery ||
        a.aliases.some(
          (alias) => normalizeDeckSearchText(alias) === normalizedQuery,
        );
      const bExact =
        normalizeDeckSearchText(b.name) === normalizedQuery ||
        b.aliases.some(
          (alias) => normalizeDeckSearchText(alias) === normalizedQuery,
        );
      if (aExact !== bExact) {
        return aExact ? -1 : 1;
      }
      const aPrefix =
        normalizeDeckSearchText(a.name).startsWith(normalizedQuery) ||
        a.aliases.some((alias) =>
          normalizeDeckSearchText(alias).startsWith(normalizedQuery),
        );
      const bPrefix =
        normalizeDeckSearchText(b.name).startsWith(normalizedQuery) ||
        b.aliases.some((alias) =>
          normalizeDeckSearchText(alias).startsWith(normalizedQuery),
        );
      if (aPrefix !== bPrefix) {
        return aPrefix ? -1 : 1;
      }
    }
    return a.name.localeCompare(b.name, "ja");
  });
}

export function parseAliasesInput(raw: string): string[] {
  const seen = new Set<string>();
  const aliases: string[] = [];
  for (const part of raw.split(/[,、\n]/)) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }
    const key = normalizeDeckSearchText(trimmed);
    if (!seen.has(key)) {
      seen.add(key);
      aliases.push(trimmed);
    }
  }
  return aliases;
}
