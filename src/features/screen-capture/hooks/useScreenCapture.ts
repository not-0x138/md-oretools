import { useCallback, useEffect, useRef, useState } from "react";
import type { Worker as TesseractWorker } from "tesseract.js";
import {
  detectCoinFlipFromText,
  detectDuelResultFromText,
  detectTurnOrderFromText,
} from "../domain/eventDetector";
import {
  accumulateInferenceScore,
  createInitialInferenceState,
  matchCardNameToThemes,
} from "../domain/inference";
import {
  classifyTurnOwnerFromRgb,
  computeNormalizedRegionDiff,
  evaluateOpponentCardGate,
} from "../domain/opponentContext";
import { resolvePixelRect } from "../domain/roi";
import type {
  CaptureSettings,
  CoinFlipValue,
  DuelResultValue,
  InferenceEngineState,
  RoiRect,
  RoiRegionKey,
  ThemeDictionaryItem,
  TurnOrderValue,
  TurnOwner,
} from "../domain/types";

export interface RecognitionLogEntry {
  id: string;
  at: string;
  region: RoiRegionKey;
  rawText: string;
  confidence: number;
  summary: string;
}

export interface ScreenCaptureCallbacks {
  onCoinDetected?: (coinFlip: CoinFlipValue, at: string) => void;
  onTurnOrderDetected?: (turnOrder: TurnOrderValue, at: string) => void;
  onOpponentInferred?: (themeId: string, themeName: string, at: string) => void;
  onResultDetected?: (result: DuelResultValue, at: string) => void;
  /** 1フレームの読み取り完了時に勝敗テキストの有無を通知する（リザルト画面離脱の検知用） */
  onResultFrameEvaluated?: (
    result: DuelResultValue | null,
    at: string,
    atMs: number,
  ) => void;
}

export interface UseScreenCaptureOptions {
  settings: CaptureSettings;
  dictionary: readonly ThemeDictionaryItem[];
  extraExcludedCards?: readonly string[];
  callbacks?: ScreenCaptureCallbacks;
}

export type CaptureState = "idle" | "capturing" | "paused";
export type ReaderStatus = "idle" | "loading" | "ready" | "error";

const MAX_LOG_ENTRIES = 25;
const ROI_UPSCALE_FACTOR = 2;
const OCR_PADDING_PX = 24;
const BRIGHT_TEXT_LO = 165;
const BRIGHT_TEXT_HI = 235;
const SAMPLE_DIFF_WIDTH = 48;
const SAMPLE_DIFF_HEIGHT = 27;
const TURN_SAMPLE_SIZE = 16;
const SKIP_LOG_COOLDOWN_MS = 5000;

// 自分側の盤面・手札エリア（画面下半分）。相手盤面の変化と対比し、自操作のみを識別する。
const SELF_PLAY_AREA_ROI: RoiRect = {
  x: 0.18,
  y: 0.52,
  width: 0.64,
  height: 0.46,
};

function isSameRoi(a: RoiRect, b: RoiRect): boolean {
  return (
    Math.abs(a.x - b.x) < 0.0005 &&
    Math.abs(a.y - b.y) < 0.0005 &&
    Math.abs(a.width - b.width) < 0.0005 &&
    Math.abs(a.height - b.height) < 0.0005
  );
}

function cropAndPreprocessRegion(
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number,
  roi: RoiRect,
  canvas: HTMLCanvasElement,
): boolean {
  const rect = resolvePixelRect(roi, sourceWidth, sourceHeight);
  if (rect.width <= 0 || rect.height <= 0) {
    return false;
  }

  const contentWidth = Math.max(1, Math.round(rect.width * ROI_UPSCALE_FACTOR));
  const contentHeight = Math.max(
    1,
    Math.round(rect.height * ROI_UPSCALE_FACTOR),
  );
  const targetWidth = contentWidth + OCR_PADDING_PX * 2;
  const targetHeight = contentHeight + OCR_PADDING_PX * 2;
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return false;
  }

  // Tesseract LSTM は「白背景に黒文字＋十分な余白」で学習されているため、
  // 周囲を白でパディングし、ゲームUIの白〜黄文字を黒・色付き背景やエフェクトを白へ反転抽出する。
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    source,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    OCR_PADDING_PX,
    OCR_PADDING_PX,
    contentWidth,
    contentHeight,
  );

  const imageData = ctx.getImageData(
    OCR_PADDING_PX,
    OCR_PADDING_PX,
    contentWidth,
    contentHeight,
  );
  const data = imageData.data;
  const range = BRIGHT_TEXT_HI - BRIGHT_TEXT_LO;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    let inverted: number;
    if (gray <= BRIGHT_TEXT_LO) {
      inverted = 255;
    } else if (gray >= BRIGHT_TEXT_HI) {
      inverted = 0;
    } else {
      inverted = Math.round(((BRIGHT_TEXT_HI - gray) / range) * 255);
    }
    data[i] = inverted;
    data[i + 1] = inverted;
    data[i + 2] = inverted;
  }
  ctx.putImageData(imageData, OCR_PADDING_PX, OCR_PADDING_PX);
  return true;
}

function sampleRegionLuma(
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number,
  roi: RoiRect,
  sampleCanvas: HTMLCanvasElement,
): Uint8Array | null {
  const rect = resolvePixelRect(roi, sourceWidth, sourceHeight);
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }
  sampleCanvas.width = SAMPLE_DIFF_WIDTH;
  sampleCanvas.height = SAMPLE_DIFF_HEIGHT;
  const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }
  ctx.drawImage(
    source,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    0,
    0,
    SAMPLE_DIFF_WIDTH,
    SAMPLE_DIFF_HEIGHT,
  );
  const { data } = ctx.getImageData(
    0,
    0,
    SAMPLE_DIFF_WIDTH,
    SAMPLE_DIFF_HEIGHT,
  );
  const luma = new Uint8Array(SAMPLE_DIFF_WIDTH * SAMPLE_DIFF_HEIGHT);
  for (let p = 0, i = 0; p < luma.length; p += 1, i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    luma[p] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }
  return luma;
}

function sampleTurnOwner(
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number,
  roi: RoiRect,
  sampleCanvas: HTMLCanvasElement,
): TurnOwner {
  const rect = resolvePixelRect(roi, sourceWidth, sourceHeight);
  if (rect.width <= 0 || rect.height <= 0) {
    return "unknown";
  }
  // コイン外側の金枠や背景を避けるため、中心 60% の色を抽出する
  const insetX = Math.round(rect.width * 0.2);
  const insetY = Math.round(rect.height * 0.2);
  const innerW = Math.max(1, rect.width - insetX * 2);
  const innerH = Math.max(1, rect.height - insetY * 2);

  sampleCanvas.width = TURN_SAMPLE_SIZE;
  sampleCanvas.height = TURN_SAMPLE_SIZE;
  const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return "unknown";
  }
  ctx.drawImage(
    source,
    rect.x + insetX,
    rect.y + insetY,
    innerW,
    innerH,
    0,
    0,
    TURN_SAMPLE_SIZE,
    TURN_SAMPLE_SIZE,
  );
  const { data } = ctx.getImageData(0, 0, TURN_SAMPLE_SIZE, TURN_SAMPLE_SIZE);
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  const pixelCount = TURN_SAMPLE_SIZE * TURN_SAMPLE_SIZE;
  for (let i = 0; i < data.length; i += 4) {
    sumR += data[i] ?? 0;
    sumG += data[i + 1] ?? 0;
    sumB += data[i + 2] ?? 0;
  }
  return classifyTurnOwnerFromRgb(
    sumR / pixelCount,
    sumG / pixelCount,
    sumB / pixelCount,
  );
}

// バックグラウンドタブでもブラウザのタイマースロットリングを受けにくい Web Worker タイマーを生成する。
// Blob Worker が利用できない環境では null を返し、通常の setTimeout へフォールバックする。
function createTimerWorker(): Worker | null {
  if (typeof Worker === "undefined" || typeof Blob === "undefined") {
    return null;
  }
  try {
    const code = `
      let timerId = null;
      self.onmessage = (e) => {
        const msg = e.data;
        if (msg && msg.type === "schedule") {
          if (timerId !== null) clearTimeout(timerId);
          timerId = setTimeout(() => {
            timerId = null;
            self.postMessage("tick");
          }, Math.max(100, Number(msg.delayMs) || 1000));
        } else if (msg && msg.type === "cancel") {
          if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
          }
        }
      };
    `;
    const blob = new Blob([code], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    return worker;
  } catch {
    return null;
  }
}

export function useScreenCapture({
  settings,
  dictionary,
  extraExcludedCards = [],
  callbacks,
}: UseScreenCaptureOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workerRef = useRef<TesseractWorker | null>(null);
  const workerPromiseRef = useRef<Promise<TesseractWorker> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const busyRef = useRef(false);
  const manualStopRef = useRef(false);
  const lastInferredThemeIdRef = useRef<string | null>(null);
  const prevOpponentFieldLumaRef = useRef<Uint8Array | null>(null);
  const prevOpponentHandLumaRef = useRef<Uint8Array | null>(null);
  const prevSelfZoneLumaRef = useRef<Uint8Array | null>(null);
  const lastOpponentActivityAtRef = useRef<number | null>(null);
  const lastSkipLogAtRef = useRef<Record<string, number>>({});

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const dictionaryRef = useRef(dictionary);
  dictionaryRef.current = dictionary;
  const extraExcludedRef = useRef(extraExcludedCards);
  extraExcludedRef.current = extraExcludedCards;
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [captureState, setCaptureState] = useState<CaptureState>("idle");
  const [isStreamMuted, setIsStreamMuted] = useState(false);
  const [disconnectNotice, setDisconnectNotice] = useState<string | null>(null);
  const [readerStatus, setReaderStatus] = useState<ReaderStatus>("idle");
  const [readerProgress, setReaderProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<RecognitionLogEntry[]>([]);
  const [turnOwner, setTurnOwner] = useState<TurnOwner>("unknown");
  const [hasOpponentActivity, setHasOpponentActivity] = useState(false);
  const [inferenceState, setInferenceState] = useState<InferenceEngineState>(
    () => createInitialInferenceState(),
  );
  const inferenceStateRef = useRef(inferenceState);
  inferenceStateRef.current = inferenceState;

  const isSupported =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getDisplayMedia);

  const appendLog = useCallback((entry: Omit<RecognitionLogEntry, "id">) => {
    setLogs((prev) => [
      { ...entry, id: crypto.randomUUID() },
      ...prev.slice(0, MAX_LOG_ENTRIES - 1),
    ]);
  }, []);

  const ensureWorker = useCallback(async (): Promise<TesseractWorker> => {
    if (workerRef.current) {
      return workerRef.current;
    }
    if (workerPromiseRef.current) {
      return workerPromiseRef.current;
    }

    setReaderStatus("loading");
    setReaderProgress(0);

    const initPromise = (async () => {
      const { createWorker, OEM, PSM } = await import("tesseract.js");
      const worker = await createWorker("jpn", OEM.LSTM_ONLY, {
        logger: (msg) => {
          if (typeof msg.progress === "number") {
            setReaderProgress(Math.round(msg.progress * 100));
          }
        },
      });
      // 全OCR領域を単一行テキストに特化して切り出すため、単一行モードを指定して精度と速度を高める
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_LINE,
      });
      workerRef.current = worker;
      setReaderStatus("ready");
      setReaderProgress(100);
      return worker;
    })();

    workerPromiseRef.current = initPromise;

    try {
      return await initPromise;
    } catch (err) {
      workerPromiseRef.current = null;
      setReaderStatus("error");
      throw err;
    }
  }, []);

  const resetActivityTracking = useCallback(() => {
    prevOpponentFieldLumaRef.current = null;
    prevOpponentHandLumaRef.current = null;
    prevSelfZoneLumaRef.current = null;
    lastOpponentActivityAtRef.current = null;
    lastSkipLogAtRef.current = {};
    setTurnOwner("unknown");
    setHasOpponentActivity(false);
  }, []);

  const resetInference = useCallback(() => {
    const initial = createInitialInferenceState();
    inferenceStateRef.current = initial;
    lastInferredThemeIdRef.current = null;
    setInferenceState(initial);
    resetActivityTracking();
  }, [resetActivityTracking]);

  const cleanupStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
    setIsStreamMuted(false);
    setCaptureState("idle");
    resetActivityTracking();
  }, [resetActivityTracking]);

  const stopCapture = useCallback(() => {
    manualStopRef.current = true;
    setDisconnectNotice(null);
    cleanupStream();
  }, [cleanupStream]);

  const startCapture = useCallback(async () => {
    if (!isSupported) {
      setError(
        "このブラウザでは画面共有を利用できません。Chrome または Edge をお試しください。",
      );
      return false;
    }

    setError(null);
    setDisconnectNotice(null);
    try {
      // max frameRate を縛るとウィンドウ切替や解像度変更でトラックが落ちやすいため ideal のみ指定する
      const mediaStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 5 },
        },
        audio: false,
      });

      if (streamRef.current) {
        manualStopRef.current = true;
        for (const oldTrack of streamRef.current.getTracks()) {
          oldTrack.stop();
        }
      }
      manualStopRef.current = false;

      const videoTrack = mediaStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener("ended", () => {
          const wasManual = manualStopRef.current;
          manualStopRef.current = false;
          cleanupStream();
          if (!wasManual) {
            setDisconnectNotice(
              "画面共有が途中で切断されました（ウィンドウの最小化・画面モード変更・共有停止など）。再度「マスターデュエルの画面を選択」から接続してください。",
            );
          }
        });
        videoTrack.addEventListener("mute", () => {
          setIsStreamMuted(true);
        });
        videoTrack.addEventListener("unmute", () => {
          setIsStreamMuted(false);
          if (videoRef.current?.paused) {
            void videoRef.current.play().catch(() => {});
          }
        });
      }

      streamRef.current = mediaStream;
      setStream(mediaStream);
      setIsStreamMuted(false);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play().catch(() => {
          // 自動再生ポリシーで失敗しても映像フレーム取得は継続できる
        });
      }
      setCaptureState("capturing");
      void ensureWorker().catch(() => {
        setError(
          "文字の読み取りデータの準備に失敗しました。ネットワーク接続を確認して再度お試しください。",
        );
      });
      return true;
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("画面の選択がキャンセルされました。");
      } else {
        setError(
          "画面共有を開始できませんでした。マスターデュエルをウィンドウ表示またはボーダーレス表示にしてお試しください。",
        );
      }
      return false;
    }
  }, [cleanupStream, ensureWorker, isSupported]);

  const togglePause = useCallback(() => {
    setCaptureState((prev) => {
      if (prev === "capturing") {
        return "paused";
      }
      if (prev === "paused") {
        return "capturing";
      }
      return prev;
    });
  }, []);

  const analyzeSource = useCallback(
    async (
      source: HTMLVideoElement | HTMLImageElement,
      sourceWidth: number,
      sourceHeight: number,
      options?: { skipActivityGate?: boolean },
    ) => {
      if (busyRef.current || sourceWidth <= 0 || sourceHeight <= 0) {
        return;
      }
      busyRef.current = true;
      try {
        const worker = await ensureWorker();
        if (!canvasRef.current) {
          canvasRef.current = document.createElement("canvas");
        }
        if (!sampleCanvasRef.current) {
          sampleCanvasRef.current = document.createElement("canvas");
        }
        const canvas = canvasRef.current;
        const sampleCanvas = sampleCanvasRef.current;
        const currentSettings = settingsRef.current;
        const nowIso = new Date().toISOString();
        const nowMs = Date.now();
        const combinedExcluded = [
          ...currentSettings.excludedCards,
          ...extraExcludedRef.current,
        ];

        // ライブ映像時は相手フィールド・相手手札・自分側エリアの動きとターン表示の色を事前計測する
        let gateAccept = true;
        let gateSkipReason: string | null = null;
        if (!options?.skipActivityGate) {
          const nextOppField = sampleRegionLuma(
            source,
            sourceWidth,
            sourceHeight,
            currentSettings.rois.opponentField,
            sampleCanvas,
          );
          const nextOppHand = sampleRegionLuma(
            source,
            sourceWidth,
            sourceHeight,
            currentSettings.rois.opponentHand,
            sampleCanvas,
          );
          const nextSelfZone = sampleRegionLuma(
            source,
            sourceWidth,
            sourceHeight,
            SELF_PLAY_AREA_ROI,
            sampleCanvas,
          );

          const oppFieldDiff = nextOppField
            ? computeNormalizedRegionDiff(
                prevOpponentFieldLumaRef.current,
                nextOppField,
              )
            : 0;
          const oppHandDiff = nextOppHand
            ? computeNormalizedRegionDiff(
                prevOpponentHandLumaRef.current,
                nextOppHand,
              )
            : 0;
          const selfZoneDiff = nextSelfZone
            ? computeNormalizedRegionDiff(
                prevSelfZoneLumaRef.current,
                nextSelfZone,
              )
            : 0;

          if (nextOppField) {
            prevOpponentFieldLumaRef.current = nextOppField;
          }
          if (nextOppHand) {
            prevOpponentHandLumaRef.current = nextOppHand;
          }
          if (nextSelfZone) {
            prevSelfZoneLumaRef.current = nextSelfZone;
          }

          const detectedTurnOwner = sampleTurnOwner(
            source,
            sourceWidth,
            sourceHeight,
            currentSettings.rois.turnIndicator,
            sampleCanvas,
          );
          setTurnOwner(detectedTurnOwner);

          const gate = evaluateOpponentCardGate({
            turnOwner: detectedTurnOwner,
            opponentFieldDiff: oppFieldDiff,
            opponentHandDiff: oppHandDiff,
            selfZoneDiff,
            lastOpponentActivityAt: lastOpponentActivityAtRef.current,
            nowMs,
            requireOpponentActivity: currentSettings.requireOpponentActivity,
          });
          lastOpponentActivityAtRef.current =
            gate.updatedLastOpponentActivityAt;
          setHasOpponentActivity(gate.hasOpponentActivity);
          gateAccept = gate.accept;
          gateSkipReason = gate.skipReason;
        }

        const ocrRegions = ["cardName", "coin", "turnOrder", "result"] as const;

        // coin と turnOrder は同じメッセージ帯を共有するため、座標一致時は1回の読み取り結果を再利用する
        let cachedCoinOcr: { rawText: string; confidence: number } | null =
          null;
        const shareCoinAndTurnOrder = isSameRoi(
          currentSettings.rois.coin,
          currentSettings.rois.turnOrder,
        );
        // 1フレーム内で降参メッセージ帯とリザルト領域の両方に反応しても、勝敗通知は1回に集約する
        let frameDetectedResult: DuelResultValue | null = null;

        for (const region of ocrRegions) {
          let rawText = "";
          let confidence = 0;

          if (
            region === "turnOrder" &&
            shareCoinAndTurnOrder &&
            cachedCoinOcr
          ) {
            rawText = cachedCoinOcr.rawText;
            confidence = cachedCoinOcr.confidence;
          } else {
            const roi = currentSettings.rois[region];
            const cropped = cropAndPreprocessRegion(
              source,
              sourceWidth,
              sourceHeight,
              roi,
              canvas,
            );
            if (!cropped) {
              continue;
            }

            const { data } = await worker.recognize(canvas);
            rawText = data.text.trim();
            confidence = Math.round(data.confidence);
            if (region === "coin" && shareCoinAndTurnOrder) {
              cachedCoinOcr = { rawText, confidence };
            }
          }

          if (!rawText) {
            continue;
          }

          if (region === "coin") {
            const coin = detectCoinFlipFromText(rawText);
            if (coin) {
              callbacksRef.current?.onCoinDetected?.(coin, nowIso);
              appendLog({
                at: nowIso,
                region,
                rawText,
                confidence,
                summary: `コイントス検知: ${coin === "heads" ? "表" : "裏"}`,
              });
            }
            // 実機では降参直後の「降参しました」「対戦相手が降参しました」も同じメッセージ帯に出るため、
            // 追加OCRなしでここから勝敗も検知する。
            const messageResult = detectDuelResultFromText(rawText);
            if (messageResult) {
              if (!frameDetectedResult) {
                frameDetectedResult = messageResult;
              }
              appendLog({
                at: nowIso,
                region: "result",
                rawText,
                confidence,
                summary: `勝敗検知: ${messageResult === "win" ? "勝ち" : "負け"}`,
              });
            }
          } else if (region === "turnOrder") {
            const turnOrder = detectTurnOrderFromText(rawText);
            if (turnOrder) {
              callbacksRef.current?.onTurnOrderDetected?.(turnOrder, nowIso);
              appendLog({
                at: nowIso,
                region,
                rawText,
                confidence,
                summary: `先攻・後攻検知: ${turnOrder === "first" ? "先攻" : "後攻"}`,
              });
            }
          } else if (region === "result") {
            const result = detectDuelResultFromText(rawText);
            if (result) {
              if (!frameDetectedResult) {
                frameDetectedResult = result;
              }
              appendLog({
                at: nowIso,
                region,
                rawText,
                confidence,
                summary: `勝敗検知: ${result === "win" ? "勝ち" : "負け"}`,
              });
            }
          } else if (region === "cardName") {
            const matched = matchCardNameToThemes({
              rawText,
              ocrConfidence: confidence,
              dictionary: dictionaryRef.current,
              excludedCards: combinedExcluded,
              minOcrConfidence: currentSettings.minOcrConfidence,
            });
            if (matched) {
              if (!gateAccept) {
                const skipKey = `${matched.themeId}:${matched.matchedText}`;
                const lastSkipped = lastSkipLogAtRef.current[skipKey] ?? 0;
                if (nowMs - lastSkipped >= SKIP_LOG_COOLDOWN_MS) {
                  lastSkipLogAtRef.current[skipKey] = nowMs;
                  appendLog({
                    at: nowIso,
                    region,
                    rawText,
                    confidence,
                    summary: `スキップ: ${matched.matchedText}（${gateSkipReason ?? "相手盤面変化なし"}）`,
                  });
                }
                continue;
              }

              const nextState = accumulateInferenceScore(
                inferenceStateRef.current,
                matched,
                {
                  nowMs,
                  scoreThreshold: currentSettings.scoreThreshold,
                },
              );
              inferenceStateRef.current = nextState;
              setInferenceState(nextState);

              if (
                nextState.detectedThemeId &&
                nextState.detectedThemeName &&
                nextState.detectedThemeId !== lastInferredThemeIdRef.current
              ) {
                lastInferredThemeIdRef.current = nextState.detectedThemeId;
                callbacksRef.current?.onOpponentInferred?.(
                  nextState.detectedThemeId,
                  nextState.detectedThemeName,
                  nowIso,
                );
              }

              appendLog({
                at: nowIso,
                region,
                rawText,
                confidence,
                summary: `相手カード一致: ${matched.matchedText} → ${matched.themeName}`,
              });
            }
          }
        }

        if (frameDetectedResult) {
          callbacksRef.current?.onResultDetected?.(frameDetectedResult, nowIso);
        }
        callbacksRef.current?.onResultFrameEvaluated?.(
          frameDetectedResult,
          nowIso,
          nowMs,
        );
      } catch {
        setError("画面の文字読み取り中にエラーが発生しました。");
      } finally {
        busyRef.current = false;
      }
    },
    [appendLog, ensureWorker],
  );

  const analyzeTestImage = useCallback(
    async (img: HTMLImageElement) => {
      setError(null);
      await analyzeSource(img, img.naturalWidth, img.naturalHeight, {
        skipActivityGate: true,
      });
    },
    [analyzeSource],
  );

  // タブが非表示から復帰した際に、ブラウザによって一時停止された video 再生を自動で復旧する
  useEffect(() => {
    if (captureState === "idle") {
      return;
    }
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        videoRef.current &&
        streamRef.current?.active &&
        videoRef.current.paused
      ) {
        void videoRef.current.play().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [captureState]);

  useEffect(() => {
    if (captureState !== "capturing") {
      return;
    }

    let cancelled = false;
    let fallbackTimerId: number | null = null;
    const timerWorker = createTimerWorker();

    const scheduleNext = (delayMs: number) => {
      if (cancelled) {
        return;
      }
      if (timerWorker) {
        timerWorker.postMessage({ type: "schedule", delayMs });
      } else {
        fallbackTimerId = window.setTimeout(() => void tick(), delayMs);
      }
    };

    const tick = async () => {
      if (cancelled) {
        return;
      }
      const video = videoRef.current;
      const activeStream = streamRef.current;
      if (video && activeStream?.active) {
        if (video.paused) {
          await video.play().catch(() => {});
        }
        if (video.readyState >= 2 && video.videoWidth > 0) {
          await analyzeSource(video, video.videoWidth, video.videoHeight);
        }
      }
      scheduleNext(settingsRef.current.intervalMs);
    };

    if (timerWorker) {
      timerWorker.onmessage = () => {
        void tick();
      };
    }

    scheduleNext(400);

    return () => {
      cancelled = true;
      if (fallbackTimerId !== null) {
        window.clearTimeout(fallbackTimerId);
      }
      if (timerWorker) {
        timerWorker.postMessage({ type: "cancel" });
        timerWorker.terminate();
      }
    };
  }, [analyzeSource, captureState]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      cleanupStream();
      if (workerRef.current) {
        void workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, [cleanupStream]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const clearDisconnectNotice = useCallback(() => {
    setDisconnectNotice(null);
  }, []);

  return {
    videoRef,
    stream,
    isSupported,
    captureState,
    isStreamMuted,
    disconnectNotice,
    readerStatus,
    readerProgress,
    error,
    logs,
    turnOwner,
    hasOpponentActivity,
    inferenceState,
    startCapture,
    stopCapture,
    togglePause,
    analyzeTestImage,
    resetInference,
    clearLogs,
    clearDisconnectNotice,
  };
}

export type ScreenCaptureController = ReturnType<typeof useScreenCapture>;
