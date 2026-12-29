import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface DocumentPiPApi {
  requestWindow: (options?: {
    width?: number;
    height?: number;
  }) => Promise<Window>;
  window?: Window | null;
}

function getDocumentPiP(): DocumentPiPApi | null {
  if (typeof window === "undefined") {
    return null;
  }
  const maybe = (
    window as unknown as { documentPictureInPicture?: DocumentPiPApi }
  ).documentPictureInPicture;
  return maybe && typeof maybe.requestWindow === "function" ? maybe : null;
}

function copyStylesToWindow(targetWin: Window, title: string): void {
  const targetDoc = targetWin.document;
  targetDoc.title = title;
  targetDoc.documentElement.className = document.documentElement.className;
  targetDoc.body.className =
    "min-h-screen bg-background text-foreground antialiased p-3";

  for (const styleSheet of Array.from(document.styleSheets)) {
    try {
      if (styleSheet.href) {
        const link = targetDoc.createElement("link");
        link.rel = "stylesheet";
        link.href = styleSheet.href;
        targetDoc.head.appendChild(link);
      } else {
        const cssRules = Array.from(styleSheet.cssRules)
          .map((rule) => rule.cssText)
          .join("\n");
        const style = targetDoc.createElement("style");
        style.textContent = cssRules;
        targetDoc.head.appendChild(style);
      }
    } catch {
      // クロスオリジンの外部スタイルシートは読み取れない場合があるためスキップする
    }
  }
}

export interface PopoutController {
  isOpen: boolean;
  isAlwaysOnTop: boolean;
  open: () => Promise<boolean>;
  close: () => void;
  container: HTMLElement | null;
}

/**
 * React コンポーネントを別ウィンドウ（小窓）へ切り出すためのフック。
 * Chromium 系の Document Picture-in-Picture API が利用可能で未占有の場合は
 * 常に最前面に表示される小窓を開き、非対応環境や2窓目以降は window.open へフォールバックする。
 */
export function usePopoutWindow(options: {
  title: string;
  width?: number;
  height?: number;
}): PopoutController {
  const { title, width = 560, height = 520 } = options;
  const winRef = useRef<Window | null>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(false);

  const close = useCallback(() => {
    const win = winRef.current;
    winRef.current = null;
    setContainer(null);
    setIsAlwaysOnTop(false);
    if (win && !win.closed) {
      win.close();
    }
  }, []);

  const open = useCallback(async () => {
    if (winRef.current && !winRef.current.closed) {
      winRef.current.focus();
      return true;
    }

    let openedWin: Window | null = null;
    let alwaysOnTop = false;

    const pip = getDocumentPiP();
    if (pip && !pip.window) {
      try {
        openedWin = await pip.requestWindow({ width, height });
        alwaysOnTop = true;
      } catch {
        openedWin = null;
      }
    }

    if (!openedWin) {
      openedWin = window.open(
        "",
        "",
        `popup=yes,width=${width},height=${height},resizable=yes,scrollbars=yes`,
      );
    }

    if (!openedWin) {
      return false;
    }

    copyStylesToWindow(openedWin, title);
    const mountRoot = openedWin.document.createElement("div");
    openedWin.document.body.innerHTML = "";
    openedWin.document.body.appendChild(mountRoot);

    const handleClosed = () => {
      winRef.current = null;
      setContainer(null);
      setIsAlwaysOnTop(false);
    };
    openedWin.addEventListener("pagehide", handleClosed, { once: true });
    openedWin.addEventListener("beforeunload", handleClosed, { once: true });

    winRef.current = openedWin;
    setIsAlwaysOnTop(alwaysOnTop);
    setContainer(mountRoot);
    return true;
  }, [height, title, width]);

  useEffect(() => {
    const handleParentUnload = () => {
      if (winRef.current && !winRef.current.closed) {
        winRef.current.close();
      }
    };
    window.addEventListener("beforeunload", handleParentUnload);
    return () => {
      window.removeEventListener("beforeunload", handleParentUnload);
      if (winRef.current && !winRef.current.closed) {
        winRef.current.close();
      }
    };
  }, []);

  return {
    isOpen: container !== null,
    isAlwaysOnTop,
    open,
    close,
    container,
  };
}

interface PopoutPortalProps {
  controller: PopoutController;
  children: React.ReactNode;
}

export function PopoutPortal({ controller, children }: PopoutPortalProps) {
  if (!controller.container) {
    return null;
  }
  return createPortal(children, controller.container);
}
