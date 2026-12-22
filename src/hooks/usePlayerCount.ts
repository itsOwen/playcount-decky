/**
 * Custom hook that keeps the current player count of a game up to date
 */

import { fetchPlayerCount } from '../utils/api';
import { TIMING } from '../constants';

export type PlayerCountState =
  | { status: 'loading' }
  | { status: 'ready'; formatted: string }
  | { status: 'no-data' } // Steam has no player count for this app
  | { status: 'offline' }; // Steam couldn't be reached

interface StoredCount {
  appId: string;
  state: PlayerCountState;
  updatedAt: number;
}

const LOADING: PlayerCountState = { status: 'loading' };

/**
 * @param appId - Steam application ID, if any
 * @param enabled - Set to false to stop all requests while the count isn't shown
 */
export const usePlayerCount = (appId: string | undefined, enabled: boolean): PlayerCountState => {
  const [stored, setStored] = window.SP_REACT.useState<StoredCount | null>(null);

  window.SP_REACT.useEffect(() => {
    if (!appId || !enabled) return;

    // Set once this game is no longer shown, so a late reply can't replace a newer count
    let cancelled = false;
    let lastSent = 0;
    let lastShown = 0;
    let delay: number = TIMING.PLAYER_COUNT_REFRESH;

    const refresh = async () => {
      const request = ++lastSent;
      const result = await fetchPlayerCount(appId);
      // Slow replies can arrive after newer ones
      if (cancelled || request < lastShown) return;
      lastShown = request;

      // Most apps without a player count never get one, so check them less often
      const newDelay = result.noData ? TIMING.NO_DATA_REFRESH : TIMING.PLAYER_COUNT_REFRESH;
      if (newDelay !== delay) {
        delay = newDelay;
        clearInterval(interval);
        interval = setInterval(refresh, delay);
      }

      setStored((previous: StoredCount | null) => {
        const now = Date.now();
        if (result.success) {
          return { appId, state: { status: 'ready', formatted: result.formatted }, updatedAt: now };
        }
        if (result.noData) {
          return { appId, state: { status: 'no-data' }, updatedAt: now };
        }
        // Ride out short connection problems by keeping the last known count
        const isRecent =
          previous?.appId === appId &&
          previous.state.status === 'ready' &&
          now - previous.updatedAt < TIMING.CACHE_EXPIRY_SHORT;
        return isRecent ? previous : { appId, state: { status: 'offline' }, updatedAt: now };
      });
    };

    let interval = setInterval(refresh, delay);
    refresh();

    return () => {
      cancelled = true;
      clearInterval(interval);
      // Start fresh next time instead of showing a count that may be hours old
      setStored(null);
    };
  }, [appId, enabled]);

  // Never show one game's count on another game's page
  return stored && stored.appId === appId ? stored.state : LOADING;
};
