export { RoiOverlayPreview } from "./components/RoiOverlayPreview";
export { ScreenCaptureView } from "./components/ScreenCaptureView";
export {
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
} from "./domain/eventDetector";
export {
  accumulateInferenceScore,
  createInitialInferenceState,
  isExcludedCardName,
  matchCardNameToThemes,
  normalizeRecognitionText,
} from "./domain/inference";
export {
  classifyTurnOwnerFromRgb,
  computeNormalizedRegionDiff,
  evaluateOpponentCardGate,
  type OpponentCardGateParams,
  type OpponentCardGateResult,
} from "./domain/opponentContext";
export { clampRoiRect, type PixelRect, resolvePixelRect } from "./domain/roi";
export {
  type CaptureRoiConfig,
  type CaptureSettings,
  type CardMatchResult,
  type CoinFlipValue,
  captureRoiConfigSchema,
  captureSettingsSchema,
  createDefaultCaptureSettings,
  DEFAULT_16_9_ROIS,
  DEFAULT_CAPTURE_SETTINGS_ID,
  DEFAULT_EXCLUDED_GENERIC_CARDS,
  type DuelResultValue,
  type InferenceEngineState,
  type LiveDuelSession,
  type LiveSessionEvent,
  type ResultPromptGateState,
  type RoiRect,
  type RoiRegionKey,
  roiRectSchema,
  roiRegionKeySchema,
  type ThemeDictionaryItem,
  type ThemeScoreRecord,
  type TurnOrderValue,
  type TurnOwner,
} from "./domain/types";
export {
  type CaptureSettingsStore,
  useCaptureSettings,
} from "./hooks/useCaptureSettings";
export {
  type CaptureState,
  type ReaderStatus,
  type RecognitionLogEntry,
  type ScreenCaptureCallbacks,
  type ScreenCaptureController,
  type UseScreenCaptureOptions,
  useScreenCapture,
} from "./hooks/useScreenCapture";
