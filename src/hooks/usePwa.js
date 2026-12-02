import { useSyncExternalStore } from "react";
import {
  applyUpdate,
  dismissPwaNotice,
  getPwaState,
  isIos,
  isStandalone,
  promptInstall,
  subscribePwa,
} from "../pwa";

export const usePwa = () => {
  const state = useSyncExternalStore(subscribePwa, getPwaState, getPwaState);
  const standalone = isStandalone();
  const ios = isIos();
  return {
    // Chromium/Edge/Samsung: we hold a real install prompt.
    canPromptInstall: Boolean(state.installEvent) && !standalone,
    // iOS Safari has no prompt API; the user adds it from the share sheet.
    needsManualInstall: ios && !standalone,
    isInstalled: standalone || state.installed,
    updateReady: Boolean(state.updateReady),
    offlineReady: state.offlineReady,
    promptInstall,
    applyUpdate,
    dismissNotice: dismissPwaNotice,
  };
};
