export interface ChartData {
  timestamp: number;
  players: number;
}

// Values are null when there isn't enough history to calculate them
export interface PlayerStats {
  currentPlayers: number;
  lastUpdated: number;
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
  volatility: number | null;
  stabilityScore: number | null;
  hourlyGrowth: number | null;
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

export type PlayerHistory =
  | { status: 'loading' | 'empty' | 'error' }
  | { status: 'ready'; stats: PlayerStats; chartData: ChartData[] };

export interface PopupProps {
  appId: string;
  history: PlayerHistory;
  closeModal: () => void;
}

// What a figure says about the game: rising or healthy, in between, falling or unhealthy, or nothing
export type Tone = 'good' | 'fair' | 'bad' | 'none';
