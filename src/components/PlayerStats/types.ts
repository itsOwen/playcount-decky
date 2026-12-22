export interface ChartData {
  timestamp: number;
  players: number;
}

// Values are null when there isn't enough history to calculate them
export interface PlayerStats {
  currentPlayers: number;
  peak24h: number;
  weekAverage: number;
  weekOverWeekGrowth: number | null;
  monthAverage: number;
  monthOverMonthGrowth: number | null;
  allTimePeak: number;
  allTimePeakDate: string;
  weekendAvg: number | null;
  nightAvg: number | null;
  dayAvg: number | null;
  volatility: number;
  stabilityScore: number;
  hourlyGrowth: number;
  predictedTrend: 'growing' | 'stable' | 'declining' | 'unknown';
  trendConfidence: number;
}

export interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: number | string;
}

export enum ModalPage {
  STATS = 'stats',
  CHARTS = 'charts',
  ANALYSIS = 'analysis',
  INSIGHTS = 'insights'
}