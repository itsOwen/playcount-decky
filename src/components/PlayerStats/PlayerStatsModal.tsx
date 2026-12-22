import { useState, useEffect } from 'react';
import { fetchNoCors } from '@decky/api';
import {
    DialogBody,
    DialogButton,
    DialogControlsSection,
    DialogHeader,
    ModalRoot,
    Tabs
} from '@decky/ui';
import { PlayerStats, ChartData, ModalPage } from './types';
import { StatsTab } from './StatsTab';
import { TrendsTab } from './TrendsTab';
import { AnalysisTab } from './AnalysisTab';
import { InsightsTab } from './InsightsTab';
import { calculateStats } from './utils';
import { CACHE } from '../../utils/Cache';

interface PlayerStatsModalProps {
    appId: string;
    closeModal: () => void;
}

const CACHE_KEY_PREFIX = 'player_stats_';
const CACHE_KEY_CHART = 'chart_data_';

export const PlayerStatsModal = ({ appId, closeModal }: PlayerStatsModalProps) => {
    const [currentPage, setCurrentPage] = useState<ModalPage>(ModalPage.STATS);
    const [chartData, setChartData] = useState<ChartData[]>([]);
    const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
    const isLoading = status === 'loading';
    const [stats, setStats] = useState<PlayerStats>({
        currentPlayers: 0,
        peak24h: 0,
        weekAverage: 0,
        weekOverWeekGrowth: null,
        monthAverage: 0,
        monthOverMonthGrowth: null,
        allTimePeak: 0,
        allTimePeakDate: '',
        weekendAvg: null,
        nightAvg: null,
        dayAvg: null,
        volatility: 0,
        stabilityScore: 0,
        hourlyGrowth: 0,
        predictedTrend: 'unknown',
        trendConfidence: 0
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Check cache first
                const cachedChartData = await CACHE.loadValue<ChartData[]>(`${CACHE_KEY_CHART}${appId}`);
                const cachedStats = await CACHE.loadValue<PlayerStats>(`${CACHE_KEY_PREFIX}${appId}`);

                if (cachedChartData && cachedStats && Array.isArray(cachedChartData)) {
                    setChartData(cachedChartData);
                    setStats(cachedStats);
                    setStatus('ready');
                    return;
                }

                // If not in cache, fetch from API
                const response = await fetchNoCors(
                    `https://steamcharts.com/app/${appId}/chart-data.json`,
                    { method: "GET" }
                );

                if (!response.ok) throw new Error('Failed to fetch data');

                const data = JSON.parse(await response.text());
                if (Array.isArray(data) && data.length === 0) {
                    setStatus('empty');
                    return;
                }
                const processedData = data.map((item: [number, number]) => ({
                    timestamp: item[0],
                    players: item[1]
                }));

                // Process and cache the data
                const processedStats = calculateStats(processedData);
                
                // Save to cache
                await CACHE.setValue(`${CACHE_KEY_CHART}${appId}`, processedData);
                await CACHE.setValue(`${CACHE_KEY_PREFIX}${appId}`, processedStats);

                setChartData(processedData);
                setStats(processedStats);
                setStatus('ready');
            } catch (error) {
                console.error('[PlayCount] Failed to load player history:', error);
                setStatus('error');
            }
        };

        fetchData();
    }, [appId]);

    // Without data, say so in every tab instead of showing zeros as if they were real
    const renderTab = (tab: JSX.Element) => {
        if (status !== 'empty' && status !== 'error') return tab;
        return window.SP_REACT.createElement(
            'div',
            { style: { padding: '4px', fontSize: '12px' } },
            status === 'empty'
                ? 'No player count history available for this game.'
                : "Couldn't load player history from SteamCharts. Check your connection and try again."
        );
    };

    return window.SP_REACT.createElement(
        ModalRoot,
        { onCancel: closeModal },
        [
            window.SP_REACT.createElement(DialogHeader, null, 'PlayCount Stats'),
            window.SP_REACT.createElement(
                DialogBody,
                {
                    style: {
                        padding: '2px',
                        minHeight: '250px',
                        maxHeight: '70vh',
                        overflowY: 'auto'
                    }
                },
                window.SP_REACT.createElement(
                    Tabs,
                    {
                        activeTab: currentPage,
                        onShowTab: (tab: string) => setCurrentPage(tab as ModalPage),
                        tabs: [
                            { 
                                id: ModalPage.STATS, 
                                title: "Stats", 
                                content: renderTab(window.SP_REACT.createElement(StatsTab, { stats, isLoading }))
                            },
                            { 
                                id: ModalPage.CHARTS, 
                                title: "Trends", 
                                content: renderTab(window.SP_REACT.createElement(TrendsTab, { chartData, isLoading }))
                            },
                            { 
                                id: ModalPage.ANALYSIS, 
                                title: "Analysis", 
                                content: renderTab(window.SP_REACT.createElement(AnalysisTab, { stats, isLoading }))
                            },
                            { 
                                id: ModalPage.INSIGHTS, 
                                title: "Insights", 
                                content: renderTab(window.SP_REACT.createElement(InsightsTab, { stats, isLoading }))
                            }
                        ]
                    }
                )
            ),
            window.SP_REACT.createElement(DialogControlsSection, null,
                window.SP_REACT.createElement(DialogButton, {
                    onClick: closeModal
                }, 'Close')
            )
        ]
    );
};