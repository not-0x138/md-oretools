import { describe, expect, it } from "vitest";
import {
  acknowledgeResultPrompt,
  createInitialLiveSession,
  createInitialResultPromptGateState,
  detectCoinFlipFromText,
  detectDuelResultFromText,
  detectTurnOrderFromText,
  evaluateResultPromptGate,
  RESULT_CLEAR_GRACE_MS,
  reduceLiveDuelSession,
  resetResultPromptGate,
} from "./eventDetector";

describe("eventDetector（コイン・先攻後攻・勝敗判定とセッション遷移）", () => {
  it("テキストからコイントスの表・裏を判定できる", () => {
    expect(detectCoinFlipFromText("先攻・後攻を選択してください")).toBe(
      "heads",
    );
    expect(
      detectCoinFlipFromText("元 攻 ・ 後 攻 を 選択 し て くだ さい"),
    ).toBe("heads");
    expect(detectCoinFlipFromText("対戦相手が先攻・後攻を選択しています")).toBe(
      "tails",
    );
    expect(detectCoinFlipFromText("コイン 表")).toBe("heads");
    expect(detectCoinFlipFromText("HEADS")).toBe("heads");
    expect(detectCoinFlipFromText("裏 が出ました")).toBe("tails");
    expect(detectCoinFlipFromText("TAILS")).toBe("tails");
    // 試合中の表示形式メッセージはコイントスと誤認しない
    expect(detectCoinFlipFromText("表側攻撃表示で特殊召喚しますか")).toBeNull();
    expect(detectCoinFlipFromText("裏側守備表示でセットしますか")).toBeNull();
    expect(detectCoinFlipFromText("ノイズ文字列")).toBeNull();
  });

  it("テキストから先攻・後攻を判定できる", () => {
    expect(detectTurnOrderFromText("あな た が 先攻 で す 。")).toBe("first");
    expect(detectTurnOrderFromText("あなたが後攻です。")).toBe("second");
    expect(detectTurnOrderFromText("先攻")).toBe("first");
    expect(detectTurnOrderFromText("YOU GO FIRST")).toBe("first");
    expect(detectTurnOrderFromText("後攻")).toBe("second");
    expect(detectTurnOrderFromText("SECOND")).toBe("second");
    // 選択中メッセージは片方が文字化けしても確定扱いしない
    expect(detectTurnOrderFromText("元攻・後攻を選択してください")).toBeNull();
    expect(detectTurnOrderFromText("ドローフェイズ")).toBeNull();
  });

  it("テキストから勝敗（VICTORY / DEFEAT / リザルト画面 / 降参メッセージ）を判定できる", () => {
    expect(detectDuelResultFromText("デュ エル 勝利")).toBe("win");
    expect(detectDuelResultFromText("デュエル敗北")).toBe("lose");
    expect(detectDuelResultFromText("降参 し まし た")).toBe("lose");
    expect(detectDuelResultFromText("対戦相手が降参しました")).toBe("win");
    expect(detectDuelResultFromText("降参しますか？")).toBeNull();
    expect(detectDuelResultFromText("VICTORY")).toBe("win");
    expect(detectDuelResultFromText("勝利！")).toBe("win");
    expect(detectDuelResultFromText("DEFEAT")).toBe("lose");
    expect(detectDuelResultFromText("敗北")).toBe("lose");
    expect(detectDuelResultFromText("DRAW")).toBeNull();
  });

  it("コイン→先攻→相手類推→リセットの順に進行中セッションが更新される", () => {
    let session = createInitialLiveSession();

    session = reduceLiveDuelSession(session, {
      type: "coin_detected",
      coinFlip: "heads",
      at: "2026-11-26T12:00:00.000Z",
    });

    session = reduceLiveDuelSession(session, {
      type: "turn_order_detected",
      turnOrder: "first",
      at: "2026-11-26T12:00:05.000Z",
    });

    session = reduceLiveDuelSession(session, {
      type: "opponent_inferred",
      themeId: "tenpai",
      themeName: "天盃龍",
      at: "2026-11-26T12:01:00.000Z",
    });

    expect(session).toEqual({
      coinFlip: "heads",
      turnOrder: "first",
      opponentDeck: "天盃龍",
      opponentThemeId: "tenpai",
      opponentLockedByUser: false,
      lastUpdatedAt: "2026-11-26T12:01:00.000Z",
    });

    const reset = reduceLiveDuelSession(session, { type: "reset_session" });
    expect(reset).toEqual(createInitialLiveSession());
  });

  it("プレイヤーが手動で相手デッキを変更した後は、自動類推で上書きしない", () => {
    let session = createInitialLiveSession();
    session = reduceLiveDuelSession(session, {
      type: "opponent_manual_set",
      opponentDeck: "ラビュリンス",
      themeId: "labrynth",
      at: "2026-11-26T12:01:00.000Z",
    });

    session = reduceLiveDuelSession(session, {
      type: "opponent_inferred",
      themeId: "tenpai",
      themeName: "天盃龍",
      at: "2026-11-26T12:02:00.000Z",
    });

    expect(session.opponentDeck).toBe("ラビュリンス");
    expect(session.opponentThemeId).toBe("labrynth");
    expect(session.opponentLockedByUser).toBe(true);
  });

  it("一度確定したコイントスと先攻・後攻は、同一試合中の自動検知で上書きされず手動変更のみ反映される", () => {
    let session = createInitialLiveSession();
    session = reduceLiveDuelSession(session, {
      type: "coin_detected",
      coinFlip: "tails",
      at: "2026-11-26T12:00:00.000Z",
    });
    session = reduceLiveDuelSession(session, {
      type: "turn_order_detected",
      turnOrder: "second",
      at: "2026-11-26T12:00:03.000Z",
    });

    // 試合中の誤検知が飛んできても上書きされない
    session = reduceLiveDuelSession(session, {
      type: "coin_detected",
      coinFlip: "heads",
      at: "2026-11-26T12:02:00.000Z",
    });
    session = reduceLiveDuelSession(session, {
      type: "turn_order_detected",
      turnOrder: "first",
      at: "2026-11-26T12:02:01.000Z",
    });

    expect(session.coinFlip).toBe("tails");
    expect(session.turnOrder).toBe("second");

    // 手動ボタンによる補正は反映される
    session = reduceLiveDuelSession(session, {
      type: "coin_manual_set",
      coinFlip: "heads",
      at: "2026-11-26T12:02:10.000Z",
    });
    session = reduceLiveDuelSession(session, {
      type: "turn_order_manual_set",
      turnOrder: "first",
      at: "2026-11-26T12:02:11.000Z",
    });

    expect(session.coinFlip).toBe("heads");
    expect(session.turnOrder).toBe("first");
  });

  it("結果ポップアップは同一リザルト画面が映り続ける間は再表示されず、画面離脱後または次試合開始で再有効化される", () => {
    let gate = createInitialResultPromptGateState();

    // 1回目の勝敗検知でポップアップを表示する
    const first = evaluateResultPromptGate(gate, {
      detectedResult: "win",
      nowMs: 1000,
      isDialogOpen: false,
    });
    expect(first.shouldPrompt).toBe(true);
    gate = first.nextState;

    // 20秒かけて登録完了しダイアログを閉じる（この時点で抑止を更新）
    gate = acknowledgeResultPrompt(gate, 21_000);

    // 登録直後に同じリザルト画面が映り続けていても2回目は出ない
    const afterRegister1 = evaluateResultPromptGate(gate, {
      detectedResult: "win",
      nowMs: 22_000,
      isDialogOpen: false,
    });
    expect(afterRegister1.shouldPrompt).toBe(false);
    gate = afterRegister1.nextState;

    // さらに30秒リザルト画面を眺め続けていても2回目は出ない
    const afterRegister2 = evaluateResultPromptGate(gate, {
      detectedResult: "win",
      nowMs: 52_000,
      isDialogOpen: false,
    });
    expect(afterRegister2.shouldPrompt).toBe(false);
    gate = afterRegister2.nextState;

    // リザルト画面を抜けて猶予時間未満ではまだ抑止中
    const clearing = evaluateResultPromptGate(gate, {
      detectedResult: null,
      nowMs: 52_000 + RESULT_CLEAR_GRACE_MS - 1,
      isDialogOpen: false,
    });
    expect(clearing.nextState.suppressedUntilClear).toBe(true);
    gate = clearing.nextState;

    // 猶予時間以上経過すると抑止解除
    const cleared = evaluateResultPromptGate(gate, {
      detectedResult: null,
      nowMs: 52_000 + RESULT_CLEAR_GRACE_MS,
      isDialogOpen: false,
    });
    expect(cleared.nextState.suppressedUntilClear).toBe(false);
    gate = cleared.nextState;

    // 次の試合の勝敗検知では再びポップアップが出る
    const nextDuel = evaluateResultPromptGate(gate, {
      detectedResult: "lose",
      nowMs: 90_000,
      isDialogOpen: false,
    });
    expect(nextDuel.shouldPrompt).toBe(true);

    // 抑止中でも次試合開始（リセット）なら即座に解除される
    const resetGate = resetResultPromptGate();
    expect(resetGate.suppressedUntilClear).toBe(false);
  });
});
