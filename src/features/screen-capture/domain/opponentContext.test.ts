import { describe, expect, it } from "vitest";
import {
  classifyTurnOwnerFromRgb,
  computeNormalizedRegionDiff,
  evaluateOpponentCardGate,
} from "./opponentContext";

describe("opponentContext（相手盤面・手札の変化検知とターン色判定）", () => {
  it("ターン表示コインのRGB平均値から自分ターン（青）・相手ターン（赤）・不明を分類できる", () => {
    // 自分ターン（青いターンコイン）
    expect(classifyTurnOwnerFromRgb(35, 85, 165)).toBe("self");
    // 相手ターン（赤いターンコイン）
    expect(classifyTurnOwnerFromRgb(185, 55, 50)).toBe("opponent");
    // 盤面の砂・金・暗転背景は誤認せず unknown を返す
    expect(classifyTurnOwnerFromRgb(160, 145, 95)).toBe("unknown");
    expect(classifyTurnOwnerFromRgb(30, 30, 30)).toBe("unknown");
    expect(classifyTurnOwnerFromRgb(Number.NaN, 0, 0)).toBe("unknown");
  });

  it("2フレーム間の輝度差分から0.0〜1.0の変化量を計算し、初回フレームは0を返す", () => {
    const a = new Uint8Array([0, 0, 255, 255]);
    const b = new Uint8Array([255, 0, 255, 0]);
    expect(computeNormalizedRegionDiff(null, a)).toBe(0);
    expect(computeNormalizedRegionDiff(a, a)).toBe(0);
    expect(computeNormalizedRegionDiff(a, b)).toBeCloseTo(0.5);
  });

  it("自分ターン中に自分のカードを選択しても、相手盤面・手札に変化がなければ除外する", () => {
    const result = evaluateOpponentCardGate({
      turnOwner: "self",
      opponentFieldDiff: 0.005,
      opponentHandDiff: 0.004,
      selfZoneDiff: 0.08,
      lastOpponentActivityAt: null,
      nowMs: 10_000,
      requireOpponentActivity: true,
    });

    expect(result.accept).toBe(false);
    expect(result.skipReason).toContain("自分ターン");
  });

  it("自分ターン中でも、相手手札や相手フィールドに直近変化があれば相手カードとして採用する", () => {
    // 相手が手札誘発を発動し、相手手札エリアに変化が発生
    const first = evaluateOpponentCardGate({
      turnOwner: "self",
      opponentFieldDiff: 0.01,
      opponentHandDiff: 0.05,
      selfZoneDiff: 0.02,
      lastOpponentActivityAt: null,
      nowMs: 10_000,
      requireOpponentActivity: true,
    });
    expect(first.accept).toBe(true);
    expect(first.updatedLastOpponentActivityAt).toBe(10_000);

    // 2秒後、相手手札の変化が収まっても有効時間内なので採用される
    const second = evaluateOpponentCardGate({
      turnOwner: "self",
      opponentFieldDiff: 0.002,
      opponentHandDiff: 0.002,
      selfZoneDiff: 0.005,
      lastOpponentActivityAt: first.updatedLastOpponentActivityAt,
      nowMs: 12_000,
      requireOpponentActivity: true,
    });
    expect(second.accept).toBe(true);

    // 5秒後は有効時間を過ぎているため再び除外される
    const expired = evaluateOpponentCardGate({
      turnOwner: "self",
      opponentFieldDiff: 0.002,
      opponentHandDiff: 0.002,
      selfZoneDiff: 0.005,
      lastOpponentActivityAt: first.updatedLastOpponentActivityAt,
      nowMs: 15_000,
      requireOpponentActivity: true,
    });
    expect(expired.accept).toBe(false);
  });

  it("相手ターン中は原則採用しつつ、相手変化ゼロで自分側だけ大きく操作したフレームは除外する", () => {
    const opponentPlay = evaluateOpponentCardGate({
      turnOwner: "opponent",
      opponentFieldDiff: 0.04,
      opponentHandDiff: 0.01,
      selfZoneDiff: 0.01,
      lastOpponentActivityAt: null,
      nowMs: 20_000,
      requireOpponentActivity: true,
    });
    expect(opponentPlay.accept).toBe(true);

    const selfClickDuringOpponentTurn = evaluateOpponentCardGate({
      turnOwner: "opponent",
      opponentFieldDiff: 0.003,
      opponentHandDiff: 0.002,
      selfZoneDiff: 0.09,
      lastOpponentActivityAt: null,
      nowMs: 25_000,
      requireOpponentActivity: true,
    });
    expect(selfClickDuringOpponentTurn.accept).toBe(false);
  });

  it("相手盤面連動フィルタがオフの場合は常に採用する", () => {
    const result = evaluateOpponentCardGate({
      turnOwner: "self",
      opponentFieldDiff: 0,
      opponentHandDiff: 0,
      selfZoneDiff: 0.1,
      lastOpponentActivityAt: null,
      nowMs: 30_000,
      requireOpponentActivity: false,
    });
    expect(result.accept).toBe(true);
  });
});
