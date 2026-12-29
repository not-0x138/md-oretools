import type {
  CoinFlipValue,
  DuelResultValue,
  LiveDuelSession,
  LiveSessionEvent,
  ResultPromptGateState,
  TurnOrderValue,
} from "./types";

export const RESULT_CLEAR_GRACE_MS = 10_000;

function normalizeEventText(raw: string): string {
  return raw.normalize("NFKC").toUpperCase().replace(/\s+/g, "");
}

export function detectCoinFlipFromText(raw: string): CoinFlipValue | null {
  const text = normalizeEventText(raw);
  if (!text) {
    return null;
  }
  // 試合中の表示形式メッセージ（「表側攻撃表示」「裏側守備表示」等）をコイントスと誤認しないよう除外する
  if (text.includes("表側") || text.includes("裏側")) {
    return null;
  }
  // 実機UIではコインの表裏テキスト自体は表示されず、表なら「先攻・後攻を選択してください」、
  // 裏なら「対戦相手が先攻・後攻を選択しています」のメッセージ帯が表示される。
  const hasHeads =
    text.includes("選択してください") ||
    text.includes("表") ||
    text.includes("HEADS");
  const hasTails =
    (text.includes("対戦相手") && text.includes("選択")) ||
    text.includes("選択中") ||
    text.includes("選択しています") ||
    text.includes("裏") ||
    text.includes("TAILS");

  if (hasHeads && !hasTails) {
    return "heads";
  }
  if (hasTails && !hasHeads) {
    return "tails";
  }
  return null;
}

export function detectTurnOrderFromText(raw: string): TurnOrderValue | null {
  const text = normalizeEventText(raw);
  if (!text) {
    return null;
  }
  // コイントス直後の「先攻・後攻を選択してください」画面は、片方の文字が読み取り欠損しても
  // 先攻・後攻の確定と誤認しないよう除外する。
  if (
    text.includes("選択してください") ||
    text.includes("選択しています") ||
    text.includes("選択中")
  ) {
    return null;
  }

  const hasFirst =
    text.includes("先攻") || text.includes("先行") || text.includes("FIRST");
  const hasSecond = text.includes("後攻") || text.includes("SECOND");

  if (hasFirst && !hasSecond) {
    return "first";
  }
  if (hasSecond && !hasFirst) {
    return "second";
  }
  return null;
}

export function detectDuelResultFromText(raw: string): DuelResultValue | null {
  const text = normalizeEventText(raw);
  if (!text) {
    return null;
  }
  // 降参確認ダイアログ（「降参しますか？」）は確定前なので除外する
  if (text.includes("降参しますか")) {
    return null;
  }

  const isOpponentSurrender = text.includes("相手") && text.includes("降参");
  const isSelfSurrender =
    !text.includes("相手") &&
    text.includes("降参") &&
    (text.includes("ました") || text.includes("確定"));
  const isOpponentTimeoutOrDisconnect =
    text.includes("相手") &&
    (text.includes("時間切れ") || text.includes("接続"));

  const hasWin =
    text.includes("VICTORY") ||
    text.includes("勝利") ||
    text.includes("WIN") ||
    isOpponentSurrender ||
    isOpponentTimeoutOrDisconnect;
  const hasLose =
    text.includes("DEFEAT") ||
    text.includes("敗北") ||
    text.includes("LOSE") ||
    isSelfSurrender;

  if (hasWin && !hasLose) {
    return "win";
  }
  if (hasLose && !hasWin) {
    return "lose";
  }
  return null;
}

export function createInitialLiveSession(): LiveDuelSession {
  return {
    coinFlip: null,
    turnOrder: null,
    opponentDeck: "不明",
    opponentThemeId: null,
    opponentLockedByUser: false,
    lastUpdatedAt: null,
  };
}

/**
 * 進行中の対戦セッション状態遷移（純粋関数）。
 */
export function reduceLiveDuelSession(
  session: LiveDuelSession,
  event: LiveSessionEvent,
): LiveDuelSession {
  switch (event.type) {
    case "coin_detected":
      // 1試合中のコイントスは1回のみのため、一度確定した値を試合中の誤検知で上書きしない
      if (session.coinFlip !== null) {
        return session;
      }
      return {
        ...session,
        coinFlip: event.coinFlip,
        lastUpdatedAt: event.at,
      };

    case "coin_manual_set":
      return {
        ...session,
        coinFlip: event.coinFlip,
        lastUpdatedAt: event.at,
      };

    case "turn_order_detected":
      // 1試合中の先攻・後攻は1回のみのため、一度確定した値を試合中の誤検知で上書きしない
      if (session.turnOrder !== null) {
        return session;
      }
      return {
        ...session,
        turnOrder: event.turnOrder,
        lastUpdatedAt: event.at,
      };

    case "turn_order_manual_set":
      return {
        ...session,
        turnOrder: event.turnOrder,
        lastUpdatedAt: event.at,
      };

    case "opponent_inferred": {
      if (session.opponentLockedByUser) {
        return session;
      }
      return {
        ...session,
        opponentDeck: event.themeName,
        opponentThemeId: event.themeId,
        lastUpdatedAt: event.at,
      };
    }

    case "opponent_manual_set": {
      const cleaned = event.opponentDeck.trim() || "不明";
      return {
        ...session,
        opponentDeck: cleaned,
        opponentThemeId: event.themeId,
        opponentLockedByUser: true,
        lastUpdatedAt: event.at,
      };
    }

    case "reset_session":
      return createInitialLiveSession();
  }
}

export function createInitialResultPromptGateState(): ResultPromptGateState {
  return {
    suppressedUntilClear: false,
    lastResultSeenAtMs: null,
  };
}

/**
 * 登録完了・却下などの操作後に、現在表示中のリザルト画面に対する自動再ポップアップを抑止する。
 */
export function acknowledgeResultPrompt(
  _state: ResultPromptGateState,
  nowMs: number,
): ResultPromptGateState {
  return {
    suppressedUntilClear: true,
    lastResultSeenAtMs: nowMs,
  };
}

/**
 * 次の試合のイベント検知時などに、結果ポップアップの抑止状態を即座に解除する。
 */
export function resetResultPromptGate(): ResultPromptGateState {
  return createInitialResultPromptGateState();
}

/**
 * 1フレームの勝敗読み取り結果から、確認ダイアログを自動表示すべきか判定する。
 * 同じ試合のリザルト画面が映り続けている間（降参メッセージ→リザルト遷移を含む）は
 * 何度読み取られても2回目を出さず、勝敗表示が一定時間途切れた後に初めて次試合の検知を許可する。
 */
export function evaluateResultPromptGate(
  state: ResultPromptGateState,
  params: {
    detectedResult: DuelResultValue | null;
    nowMs: number;
    isDialogOpen: boolean;
    clearGraceMs?: number;
  },
): { shouldPrompt: boolean; nextState: ResultPromptGateState } {
  const clearGraceMs = params.clearGraceMs ?? RESULT_CLEAR_GRACE_MS;

  if (params.detectedResult !== null) {
    if (state.suppressedUntilClear || params.isDialogOpen) {
      return {
        shouldPrompt: false,
        nextState: {
          suppressedUntilClear: true,
          lastResultSeenAtMs: params.nowMs,
        },
      };
    }
    return {
      shouldPrompt: true,
      nextState: {
        suppressedUntilClear: true,
        lastResultSeenAtMs: params.nowMs,
      },
    };
  }

  if (
    state.suppressedUntilClear &&
    !params.isDialogOpen &&
    state.lastResultSeenAtMs !== null &&
    params.nowMs - state.lastResultSeenAtMs >= clearGraceMs
  ) {
    return {
      shouldPrompt: false,
      nextState: createInitialResultPromptGateState(),
    };
  }

  return {
    shouldPrompt: false,
    nextState: state,
  };
}
