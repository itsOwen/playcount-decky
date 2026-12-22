/**
 * Store page patch - detects Steam store pages and tracks app IDs
 */

import { fetchNoCors } from '@decky/api';
import { findModuleChild, Router } from '@decky/ui';
import { CACHE } from '../utils/Cache';
import { API, ROUTES } from '../constants';
import { extractAppIdFromUrl, isSteamStoreUrl } from '../utils/api';

/**
 * Chrome DevTools tab info
 */
interface Tab {
  description: string;
  devtoolsFrontendUrl: string;
  id: string;
  title: string;
  type: 'page';
  url: string;
  webSocketDebuggerUrl: string;
}

/**
 * History navigation info
 */
interface HistoryInfo {
  hash: string;
  key: string;
  pathname: string;
  search: string;
  state?: { force?: number; url?: string };
}

interface HistoryModule {
  listen: (callback: (info: HistoryInfo) => void) => () => void;
}

/**
 * Steam's navigation history, which newer versions of Steam keep in the main window
 */
const getWindowHistory = (): HistoryModule | undefined =>
  (Router as unknown as {
    WindowStore?: { GamepadUIMainWindowInstance?: { m_history?: HistoryModule } };
  })?.WindowStore?.GamepadUIMainWindowInstance?.m_history;

/**
 * Steam's navigation history in older versions of Steam. This searches all of Steam's code, so it is slow.
 */
const findModuleHistory = (): HistoryModule | undefined =>
  findModuleChild((m: unknown) => {
    if (typeof m !== 'object' || m === null) return undefined;
    for (const prop in m as Record<string, unknown>) {
      const module = (m as Record<string, { m_history?: HistoryModule }>)[prop];
      if (module?.m_history) return module.m_history;
    }
    return undefined;
  });

/**
 * How often to check for a new main window (ms), as it can open after the plugin loads
 */
const WINDOW_CHECK_INTERVAL = 5000;

/**
 * Poll interval for checking store tabs (ms)
 */
const STORE_POLL_INTERVAL = 1500;

/**
 * Checks without a store tab before giving up on the current game, and the
 * slower interval (ms) used from then on
 */
const MAX_MISSED_CHECKS = 3;
const STORE_SEARCH_INTERVAL = 5000;

/**
 * Patch the store page to track app IDs for player count display
 * @returns Cleanup function
 */
export function patchStore(): () => void {
  let pollTimer: ReturnType<typeof setTimeout> | null = null;
  let lastKnownAppId: string | null = null;
  // Changes whenever tracking starts or stops, so checks still in flight know they're outdated
  let session = 0;
  let missedChecks = 0;

  /**
   * Clear the polling timer
   */
  const clearPoll = (): void => {
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = null;
    }
  };

  /**
   * Start polling for store tab changes
   */
  const startPoll = (interval: number = STORE_POLL_INTERVAL): void => {
    clearPoll();
    pollTimer = setTimeout(getCurrentAppID, interval);
  };

  /**
   * Start tracking the store tab, replacing any check already in progress
   */
  const startTracking = (): void => {
    session++;
    missedChecks = 0;
    clearPoll();
    getCurrentAppID();
  };

  /**
   * Stop tracking the store tab, including a check already in progress
   */
  const stopTracking = (): void => {
    session++;
    clearPoll();
    lastKnownAppId = null;
    CACHE.setValue(CACHE.APP_ID_KEY, '');
  };

  /**
   * Handle window focus - restore app ID if on store page
   */
  const handleFocus = (): void => {
    if (window.location.pathname.includes(ROUTES.STEAM_WEB) && lastKnownAppId) {
      CACHE.setValue(CACHE.APP_ID_KEY, lastKnownAppId);
      startTracking();
    }
  };

  /**
   * Fetch current tabs and find Steam store app ID
   */
  const getCurrentAppID = async (): Promise<void> => {
    const currentSession = session;
    let tabs: Tab[] = [];

    try {
      const response = await fetchNoCors(API.CEF_DEBUG);
      tabs = JSON.parse(await response.text()) || [];
    } catch {
      tabs = [];
    }

    // Left the store or unloaded the plugin while waiting for the reply
    if (currentSession !== session) return;

    // Find Steam store tab
    const storeTab = tabs.find((tab) => isSteamStoreUrl(tab.url));

    // Check for ITAD (IsThereAnyDeal) - if found, keep polling but don't update
    const itadTab = tabs.find((tab) => tab.url.includes('isthereanydeal.com'));

    if (itadTab) {
      startPoll();
      return;
    }

    if (storeTab?.url) {
      missedChecks = 0;
      const appId = extractAppIdFromUrl(storeTab.url);

      // Write it on every check, as clearing the cache removes it
      lastKnownAppId = appId;
      await CACHE.setValue(CACHE.APP_ID_KEY, appId ?? '');

      if (currentSession === session) startPoll();
    } else {
      // The check failed or the store tab isn't listed right now, so keep looking
      missedChecks++;
      if (missedChecks < MAX_MISSED_CHECKS) {
        startPoll();
        return;
      }

      lastKnownAppId = null;
      await CACHE.setValue(CACHE.APP_ID_KEY, '');
      if (currentSession === session) startPoll(STORE_SEARCH_INTERVAL);
    }
  };

  // Add event listeners
  window.addEventListener('focus', handleFocus);

  // Address the store was opened with, or null outside the store
  let openedUrl: string | null = null;

  // Runs inside Steam's own navigation, so it must not fail on anything unexpected
  const handleNavigation = (info?: Partial<HistoryInfo>): void => {
    const url = info?.pathname?.includes(ROUTES.STEAM_WEB) ? info.state?.url ?? '' : null;
    // Steam reports the same page several times
    if (url === openedUrl) return;

    openedUrl = url;
    if (url === null) {
      stopTracking();
    } else {
      startTracking();
    }
  };

  // Listen for navigation changes
  let history: HistoryModule | undefined;
  let unlisten: (() => void) | null = null;

  const listenTo = (newHistory: HistoryModule | undefined): void => {
    if (!newHistory?.listen || newHistory === history) return;

    unlisten?.();
    history = newHistory;
    unlisten = history.listen(handleNavigation);
    // The store may already be open
    handleNavigation({ pathname: window.location.pathname });
  };

  // Forget the game of an earlier session
  stopTracking();
  listenTo(getWindowHistory() ?? findModuleHistory());
  const windowCheck = setInterval(() => listenTo(getWindowHistory()), WINDOW_CHECK_INTERVAL);

  // Return cleanup function
  return () => {
    unlisten?.();
    clearInterval(windowCheck);
    window.removeEventListener('focus', handleFocus);
    stopTracking();
  };
}
