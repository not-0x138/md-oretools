import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheatSheetView,
  cheatSheetEntrySchema,
  DEFAULT_CHEAT_SHEET_TEMPLATES,
} from "@/features/cheat-sheet";
import {
  createInitialLiveSession,
  createInitialResultPromptGateState,
  evaluateResultPromptGate,
  type LiveDuelSession,
  type LiveSessionEvent,
  type ResultPromptGateState,
  reduceLiveDuelSession,
  resetResultPromptGate,
  type ScreenCaptureCallbacks,
  ScreenCaptureView,
  type ThemeDictionaryItem,
  useCaptureSettings,
  useScreenCapture,
} from "@/features/screen-capture";
import {
  createInitialSimulatorConfig,
  HandSimulatorView,
  type SimulatorConfig,
} from "@/features/simulator";
import { TrackerView } from "@/features/tracker";
import { type DatabaseNoticeType, db } from "@/shared/db/database";
import { createValidatedRepository } from "@/shared/db/repository";
import {
  requestStoragePersistence,
  type StoragePersistenceStatus,
} from "@/shared/lib/storagePersistence";
import {
  loadUiPreferences,
  saveUiPreferences,
} from "@/shared/lib/uiPreferences";
import { BackupDialog } from "./BackupDialog";
import { DuelModeView } from "./DuelModeView";
import { PORTAL_NAV_ITEMS, PortalShell, type ToolId } from "./PortalShell";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const VALID_TOOL_IDS = new Set<string>(PORTAL_NAV_ITEMS.map((item) => item.id));

const cheatSheetOverrideRepo = createValidatedRepository(
  db.cheatSheetOverrides,
  cheatSheetEntrySchema,
);

function resolveToolId(raw: string): ToolId {
  if (VALID_TOOL_IDS.has(raw)) {
    const matched = PORTAL_NAV_ITEMS.find((item) => item.id === raw);
    if (matched) {
      return matched.id;
    }
  }
  return "simulator";
}

function toDefaultDictionary(): ThemeDictionaryItem[] {
  return DEFAULT_CHEAT_SHEET_TEMPLATES.map((entry) => ({
    id: entry.id,
    themeName: entry.themeName,
    aliases: entry.aliases,
    signatureCards: entry.signatureCards,
  }));
}

export function App() {
  const [initialPrefs] = useState(() => loadUiPreferences());
  const [activeTool, setActiveTool] = useState<ToolId>(() =>
    resolveToolId(initialPrefs.activeTool),
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    initialPrefs.sidebarCollapsed,
  );
  const [simulatorConfig, setSimulatorConfig] = useState<SimulatorConfig>(() =>
    createInitialSimulatorConfig(),
  );
  const [isCheatSheetEditing, setIsCheatSheetEditing] = useState(false);
  const [dbNotice, setDbNotice] = useState<DatabaseNoticeType | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [storageStatus, setStorageStatus] =
    useState<StoragePersistenceStatus>("unsupported");
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [themeDictionary, setThemeDictionary] = useState<ThemeDictionaryItem[]>(
    () => toDefaultDictionary(),
  );
  const [extraExcludedCards, setExtraExcludedCards] = useState<
    readonly string[]
  >([]);

  // 進行中の対戦セッションと結果ポップアップ抑止状態は App 層で永続保持し、
  // デュエル中に別タブへ移動してもコイントス・先攻後攻・相手デッキが消えないようにする
  const [liveSession, setLiveSession] = useState<LiveDuelSession>(() =>
    createInitialLiveSession(),
  );
  const liveSessionRef = useRef(liveSession);
  liveSessionRef.current = liveSession;

  const dispatchLiveSession = useCallback((event: LiveSessionEvent) => {
    const nextSession = reduceLiveDuelSession(liveSessionRef.current, event);
    liveSessionRef.current = nextSession;
    setLiveSession(nextSession);
  }, []);

  const resultPromptGateRef = useRef<ResultPromptGateState>(
    createInitialResultPromptGateState(),
  );

  // デュエル画面が表示中のみUI連携コールバックを受け取れるよう、App 層で橋渡しする
  const duelCallbacksRef = useRef<ScreenCaptureCallbacks>({});
  const registerDuelCallbacks = useCallback(
    (callbacks: ScreenCaptureCallbacks) => {
      duelCallbacksRef.current = callbacks;
    },
    [],
  );

  // 画面共有ストリームと読み取り設定は App 層で永続保持し、別タブへ移動しても共有が途切れないようにする
  const captureSettingsStore = useCaptureSettings();
  const screenCapture = useScreenCapture({
    settings: captureSettingsStore.settings,
    dictionary: themeDictionary,
    extraExcludedCards,
    callbacks: {
      onCoinDetected: (coinFlip, at) => {
        resultPromptGateRef.current = resetResultPromptGate();
        dispatchLiveSession({ type: "coin_detected", coinFlip, at });
        duelCallbacksRef.current.onCoinDetected?.(coinFlip, at);
      },
      onTurnOrderDetected: (turnOrder, at) => {
        resultPromptGateRef.current = resetResultPromptGate();
        dispatchLiveSession({ type: "turn_order_detected", turnOrder, at });
        duelCallbacksRef.current.onTurnOrderDetected?.(turnOrder, at);
      },
      onOpponentInferred: (themeId, themeName, at) => {
        dispatchLiveSession({
          type: "opponent_inferred",
          themeId,
          themeName,
          at,
        });
        duelCallbacksRef.current.onOpponentInferred?.(themeId, themeName, at);
      },
      onResultDetected: (result, at) => {
        duelCallbacksRef.current.onResultDetected?.(result, at);
      },
      onResultFrameEvaluated: (result, at, atMs) => {
        if (duelCallbacksRef.current.onResultFrameEvaluated) {
          duelCallbacksRef.current.onResultFrameEvaluated(result, at, atMs);
          return;
        }
        // デュエル画面が非表示の間も、リザルト画面からの離脱判定だけは進め続ける
        const { nextState } = evaluateResultPromptGate(
          resultPromptGateRef.current,
          {
            detectedResult: result,
            nowMs: atMs,
            isDialogOpen: false,
          },
        );
        resultPromptGateRef.current = nextState;
      },
    },
  });

  const opponentThemeSuggestions = themeDictionary.map(
    (entry) => entry.themeName,
  );

  useEffect(() => {
    saveUiPreferences({
      sidebarCollapsed,
      activeTool,
    });
  }, [sidebarCollapsed, activeTool]);

  useEffect(() => db.subscribeNotice(setDbNotice), []);

  useEffect(() => {
    void requestStoragePersistence().then(setStorageStatus);
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
    };
  }, []);

  const refreshThemeDictionary = useCallback(async () => {
    try {
      const res = await cheatSheetOverrideRepo.list();
      const map = new Map<string, ThemeDictionaryItem>();
      for (const entry of DEFAULT_CHEAT_SHEET_TEMPLATES) {
        map.set(entry.id, {
          id: entry.id,
          themeName: entry.themeName,
          aliases: entry.aliases,
          signatureCards: entry.signatureCards,
        });
      }
      for (const item of res.items) {
        map.set(item.id, {
          id: item.id,
          themeName: item.themeName,
          aliases: item.aliases,
          signatureCards: item.signatureCards,
        });
      }
      setThemeDictionary(Array.from(map.values()));
    } catch {
      // 読み込み失敗時はテンプレート候補をそのまま維持する
    }
  }, []);

  // features 間の直接参照を避けるため、誘発カンペのテーマ辞書は app 層で集約して各機能へ渡す
  useEffect(() => {
    if (
      activeTool !== "tracker" &&
      activeTool !== "screen-capture" &&
      activeTool !== "duel-mode"
    ) {
      return;
    }
    void refreshThemeDictionary();
  }, [activeTool, refreshThemeDictionary]);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) {
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const handleSelectTool = useCallback(
    (nextTool: ToolId) => {
      if (nextTool === activeTool) {
        return;
      }
      if (
        (activeTool === "cheat-sheet" || activeTool === "duel-mode") &&
        isCheatSheetEditing &&
        !window.confirm(
          "誘発カンペの編集内容が保存されていません。変更を破棄して移動しますか？",
        )
      ) {
        return;
      }
      setActiveTool(nextTool);
    },
    [activeTool, isCheatSheetEditing],
  );

  const renderContent = () => {
    switch (activeTool) {
      case "simulator":
        return (
          <HandSimulatorView
            key={`simulator-${dataVersion}`}
            config={simulatorConfig}
            onConfigChange={setSimulatorConfig}
          />
        );
      case "cheat-sheet":
        return (
          <CheatSheetView
            key={`cheat-sheet-${dataVersion}`}
            onEditingStateChange={setIsCheatSheetEditing}
          />
        );
      case "tracker":
        return (
          <TrackerView
            key={`tracker-${dataVersion}`}
            opponentThemeSuggestions={opponentThemeSuggestions}
          />
        );
      case "screen-capture":
        return (
          <ScreenCaptureView
            key={`screen-capture-${dataVersion}`}
            capture={screenCapture}
            settingsStore={captureSettingsStore}
          />
        );
      case "duel-mode":
        return (
          <DuelModeView
            key={`duel-mode-${dataVersion}`}
            capture={screenCapture}
            captureSettings={captureSettingsStore.settings}
            session={liveSession}
            sessionRef={liveSessionRef}
            onDispatchSession={dispatchLiveSession}
            resultPromptGateRef={resultPromptGateRef}
            onRegisterCallbacks={registerDuelCallbacks}
            onExtraExcludedCardsChange={setExtraExcludedCards}
            onEditingStateChange={setIsCheatSheetEditing}
          />
        );
    }
  };

  return (
    <>
      {/* 画面共有フレーム取得用の常駐 video。sr-only(1px) だとブラウザ省電力でデコード停止しやすいため最小可視サイズで背面に配置する */}
      <video
        ref={screenCapture.videoRef}
        autoPlay
        playsInline
        muted
        tabIndex={-1}
        className="pointer-events-none fixed bottom-0 right-0 -z-50 h-4 w-4 opacity-[0.001]"
      />

      <PortalShell
        activeTool={activeTool}
        sidebarCollapsed={sidebarCollapsed}
        dbNotice={dbNotice}
        canInstallApp={installPrompt !== null}
        captureState={screenCapture.captureState}
        onSelectTool={handleSelectTool}
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onOpenBackup={() => setBackupOpen(true)}
        onInstallApp={() => void handleInstallApp()}
      >
        {renderContent()}
      </PortalShell>

      <BackupDialog
        open={backupOpen}
        storageStatus={storageStatus}
        onClose={() => setBackupOpen(false)}
        onRestored={() => {
          setDataVersion((prev) => prev + 1);
          void refreshThemeDictionary();
        }}
      />
    </>
  );
}
