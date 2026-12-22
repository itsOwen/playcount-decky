import type { PlayerStats, Tone } from './types';
import { formatGrowth } from './utils';

const DESCRIPTIONS = {
  trendPrediction:
    "Direction of the weekly averages over the last 4 weeks. Confidence is higher when the weeks follow a clear line.",
  weekOverWeek:
    "Average players over the last 7 days compared with the 7 days before.",
  stability:
    "Overall consistency of player base. >70%: highly stable, 40-70%: moderate, <40%: unstable.",
  volatility:
    "Average hour-to-hour change over the last 24 hours, with recent hours counting the most. Lower score (<30%) indicates stable numbers, higher scores show significant variations.",
  hourlyGrowth:
    "Short-term player changes using moving averages. Shows immediate trends and daily patterns."
};

export type MetricId = keyof typeof DESCRIPTIONS;

export interface Metric {
  id: MetricId;
  name: string;
  value: string;
  // What the value means, in a few words
  summary: string;
  tone: Tone;
  description: string;
}

const NO_DATA = 'Not enough history yet';

const describeChange = (change: number | null, up: string, down: string, same: string): string =>
  change === null ? NO_DATA : change > 0 ? up : change < 0 ? down : same;

/**
 * The figures on the Insights tab with their explanations
 */
export const getMetrics = (stats: PlayerStats): Metric[] => {
  const { predictedTrend, trendConfidence, weekOverWeekGrowth, stabilityScore, volatility, hourlyGrowth } = stats;
  const metric = (id: MetricId, name: string, value: string, summary: string, tone: Tone): Metric =>
    ({ id, name, value, summary, tone, description: DESCRIPTIONS[id] });

  return [
    predictedTrend === 'unknown'
      ? metric('trendPrediction', 'Trend', 'N/A', NO_DATA, 'none')
      : metric(
          'trendPrediction',
          'Trend',
          predictedTrend.charAt(0).toUpperCase() + predictedTrend.slice(1),
          `${trendConfidence}% confidence`,
          predictedTrend === 'growing' ? 'good' : predictedTrend === 'declining' ? 'bad' : 'none'
        ),
    metric(
      'weekOverWeek',
      'Week over week',
      formatGrowth(weekOverWeekGrowth).text,
      describeChange(weekOverWeekGrowth, 'More players than last week', 'Fewer players than last week', 'Same as last week'),
      formatGrowth(weekOverWeekGrowth).tone
    ),
    metric(
      'stability',
      'Stability',
      stabilityScore === null ? 'N/A' : `${stabilityScore}%`,
      stabilityScore === null ? NO_DATA : stabilityScore > 70 ? 'Highly stable' : stabilityScore >= 40 ? 'Moderate' : 'Unstable',
      stabilityScore === null ? 'none' : stabilityScore > 70 ? 'good' : stabilityScore >= 40 ? 'fair' : 'bad'
    ),
    metric(
      'volatility',
      'Volatility',
      volatility === null ? 'N/A' : `${volatility}%`,
      volatility === null ? NO_DATA : volatility < 30 ? 'Steady from hour to hour' : 'Changes a lot from hour to hour',
      volatility === null ? 'none' : volatility < 30 ? 'good' : volatility < 60 ? 'fair' : 'bad'
    ),
    metric(
      'hourlyGrowth',
      'Hourly growth',
      formatGrowth(hourlyGrowth).text,
      describeChange(hourlyGrowth, 'Rising right now', 'Falling right now', 'Flat right now'),
      formatGrowth(hourlyGrowth).tone
    )
  ];
};
