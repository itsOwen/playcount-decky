import { useState, useEffect } from 'react';
import { fetchNoCors } from '@decky/api';
import { ChartData, PlayerHistory, PlayerStats } from './types';
import { calculateStats, removeFailedReadings } from './utils';
import { CACHE } from '../../utils/Cache';

const CACHE_KEY_PREFIX = 'player_stats_';
const CACHE_KEY_CHART = 'chart_data_';

/**
 * Player count history of a game from SteamCharts, with the stats calculated from it
 */
export const usePlayerHistory = (appId: string): PlayerHistory => {
  const [history, setHistory] = useState<PlayerHistory>({ status: 'loading' });

  useEffect(() => {
    let isActive = true;
    const update = (next: PlayerHistory) => {
      if (isActive) setHistory(next);
    };

    const load = async () => {
      try {
        const cachedChartData = await CACHE.loadValue<ChartData[]>(`${CACHE_KEY_CHART}${appId}`);
        const cachedStats = await CACHE.loadValue<PlayerStats>(`${CACHE_KEY_PREFIX}${appId}`);

        if (cachedChartData && cachedStats && Array.isArray(cachedChartData)) {
          update({ status: 'ready', stats: cachedStats, chartData: cachedChartData });
          return;
        }

        const response = await fetchNoCors(
          `https://steamcharts.com/app/${appId}/chart-data.json`,
          { method: 'GET' }
        );

        // SteamCharts doesn't track every game
        if (response.status === 404) {
          update({ status: 'empty' });
          return;
        }

        if (!response.ok) throw new Error('Failed to fetch data');

        const data = JSON.parse(await response.text());
        if (Array.isArray(data) && data.length === 0) {
          update({ status: 'empty' });
          return;
        }

        const chartData = removeFailedReadings(data.map((item: [number, number]) => ({
          timestamp: item[0],
          players: item[1]
        })));
        const stats = calculateStats(chartData);

        await CACHE.setValue(`${CACHE_KEY_CHART}${appId}`, chartData);
        await CACHE.setValue(`${CACHE_KEY_PREFIX}${appId}`, stats);

        update({ status: 'ready', stats, chartData });
      } catch (error) {
        console.error('[PlayCount] Failed to load player history:', error);
        update({ status: 'error' });
      }
    };

    setHistory({ status: 'loading' });
    load();

    return () => {
      isActive = false;
    };
  }, [appId]);

  return history;
};

export const HISTORY_MESSAGES = {
  loading: 'Loading...',
  empty: 'No player count history available for this game.',
  error: "Couldn't load player history from SteamCharts. Check your connection and try again."
};
