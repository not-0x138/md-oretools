import type { TurnOwner } from "./types";

export const OPPONENT_ACTIVITY_THRESHOLD = 0.025;
export const SELF_DOMINANT_THRESHOLD = 0.045;
export const DEFAULT_OPPONENT_ACTIVITY_WINDOW_MS = 4000;

/**
 * 画面右中央のターン表示コインの平均 RGB 値から、
 * 自分ターン（青）・相手ターン（赤）・判定不能（その他）を分類する。
 */
export function classifyTurnOwnerFromRgb(
  avgR: number,
  avgG: number,
  avgB: number,
): TurnOwner {
  if (
    !Number.isFinite(avgR) ||
    !Number.isFinite(avgG) ||
    !Number.isFinite(avgB)
  ) {
    return "unknown";
  }

  // マスターデュエルのターンコインは自分ターン＝青系、相手ターン＝赤系。
  // 背景の茶〜金（RとGがともに高くBが低い）を赤と誤認しないよう、R - G >= 35 を条件に含める。
  if (avgB - avgR >= 25 && avgB >= 75 && avgB >= avgG) {
    return "self";
  }
  if (avgR - avgB >= 30 && avgR - avgG >= 35 && avgR >= 85) {
    return "opponent";
  }
  return "unknown";
}

/**
 * 2フレーム間のグレースケール輝度配列（0〜255）から、0.0〜1.0 に正規化した平均変化量を算出する。
 * 初回フレーム（prev が null）やサイズ不一致時は誤検知を防ぐため 0 を返す。
 */
export function computeNormalizedRegionDiff(
  prevLuma: Uint8Array | null,
  nextLuma: Uint8Array,
): number {
  if (
    !prevLuma ||
    prevLuma.length === 0 ||
    prevLuma.length !== nextLuma.length
  ) {
    return 0;
  }

  let totalDiff = 0;
  for (let i = 0; i < nextLuma.length; i += 1) {
    const a = prevLuma[i] ?? 0;
    const b = nextLuma[i] ?? 0;
    totalDiff += Math.abs(a - b);
  }
  return totalDiff / (nextLuma.length * 255);
}

export interface OpponentCardGateParams {
  turnOwner: TurnOwner;
  opponentFieldDiff: number;
  opponentHandDiff: number;
  selfZoneDiff: number;
  lastOpponentActivityAt: number | null;
  nowMs: number;
  requireOpponentActivity: boolean;
  activityWindowMs?: number;
}

export interface OpponentCardGateResult {
  accept: boolean;
  hasOpponentActivity: boolean;
  updatedLastOpponentActivityAt: number | null;
  skipReason: string | null;
}

/**
 * 左上カード詳細パネルの読み取り結果を「相手のカード」として採用してよいか判定する。
 * 自分ターン中に自分の手札・フィールドを選択した際の誤爆を防ぐため、
 * 相手フィールド・相手手札の変化量およびターン表示（青/赤）を組み合わせてフィルタリングする。
 */
export function evaluateOpponentCardGate(
  params: OpponentCardGateParams,
): OpponentCardGateResult {
  const windowMs =
    params.activityWindowMs ?? DEFAULT_OPPONENT_ACTIVITY_WINDOW_MS;
  const opponentActivity = Math.max(
    params.opponentFieldDiff,
    params.opponentHandDiff,
  );

  // 全画面フラッシュ等で自分側が圧倒的に大きく動いたフレームを相手変化と誤認しないよう比率条件を設ける
  const hasFreshOpponentChange =
    opponentActivity >= OPPONENT_ACTIVITY_THRESHOLD &&
    opponentActivity >= params.selfZoneDiff * 0.55;

  const updatedLastOpponentActivityAt = hasFreshOpponentChange
    ? params.nowMs
    : params.lastOpponentActivityAt;

  const hasRecentOpponentActivity =
    updatedLastOpponentActivityAt !== null &&
    params.nowMs - updatedLastOpponentActivityAt <= windowMs;

  if (!params.requireOpponentActivity) {
    return {
      accept: true,
      hasOpponentActivity: hasRecentOpponentActivity,
      updatedLastOpponentActivityAt,
      skipReason: null,
    };
  }

  if (params.turnOwner === "self") {
    if (hasRecentOpponentActivity) {
      return {
        accept: true,
        hasOpponentActivity: true,
        updatedLastOpponentActivityAt,
        skipReason: null,
      };
    }
    return {
      accept: false,
      hasOpponentActivity: false,
      updatedLastOpponentActivityAt,
      skipReason: "自分ターン中の自カード操作として除外",
    };
  }

  if (params.turnOwner === "opponent") {
    if (
      hasRecentOpponentActivity ||
      params.selfZoneDiff < SELF_DOMINANT_THRESHOLD
    ) {
      return {
        accept: true,
        hasOpponentActivity: hasRecentOpponentActivity,
        updatedLastOpponentActivityAt,
        skipReason: null,
      };
    }
    return {
      accept: false,
      hasOpponentActivity: false,
      updatedLastOpponentActivityAt,
      skipReason: "自分側エリアの操作として除外",
    };
  }

  // turnOwner === "unknown"（演出中・デュエル盤面外など）
  if (hasRecentOpponentActivity) {
    return {
      accept: true,
      hasOpponentActivity: true,
      updatedLastOpponentActivityAt,
      skipReason: null,
    };
  }
  return {
    accept: false,
    hasOpponentActivity: false,
    updatedLastOpponentActivityAt,
    skipReason:
      params.selfZoneDiff >= SELF_DOMINANT_THRESHOLD
        ? "自分側エリアの操作として除外"
        : "相手盤面・手札の変化待ち",
  };
}
