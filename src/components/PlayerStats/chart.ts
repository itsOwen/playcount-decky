import type { ChartData } from './types';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const TIMEFRAMES = [
  { days: 1, label: '24h', name: '24 hours' },
  { days: 7, label: '7d', name: '7 days' },
  { days: 30, label: '30d', name: '30 days' },
  { days: 0, label: 'All', name: 'All time' }
];

/**
 * Points from the last `days` days of the history, or all of them for 0
 */
export const getTimeframe = (data: ChartData[], days: number): ChartData[] => {
  if (days === 0 || data.length === 0) return data;
  const cutoff = data[data.length - 1].timestamp - days * DAY_MS;
  return data.filter(point => point.timestamp > cutoff);
};

// Points older than 30 days are dated midnight UTC, which is the day before in the Americas
const isDatedInUtc = (span: number): boolean => span > 31 * DAY_MS;

export const getTickFormat = (span: number): Intl.DateTimeFormatOptions => {
  const timeZone = isDatedInUtc(span) ? 'UTC' : undefined;
  if (span <= DAY_MS) return { hour: '2-digit', minute: '2-digit' };
  if (span <= 7 * DAY_MS) return { weekday: 'short', hour: 'numeric' };
  if (span <= 180 * DAY_MS) return { month: 'short', day: 'numeric', timeZone };
  if (span <= 3 * 365 * DAY_MS) return { month: 'short', year: 'numeric', timeZone };
  return { year: 'numeric', timeZone };
};

// Smallest round step (1, 2, 2.5 or 5 times a power of ten) that gives at most three lines
const getGridStep = (max: number): number => {
  const power = Math.pow(10, Math.floor(Math.log10(max)) - 1);
  const step = [1, 2, 2.5, 5, 10, 20, 25, 50].map(factor => factor * power).find(value => max / value < 3.2);
  return Math.max(1, Math.ceil(step ?? max));
};

export interface ChartShape {
  line: string;
  area: string;
  highest: { players: number; timestamp: number; x: number; y: number };
  gridLines: Array<{ value: number; y: number }>;
  // Evenly spaced times from the first point to the last
  times: number[];
}

/**
 * SVG paths and labels for a line chart. Positions are percentages of the chart's
 * width and height, with the highest point at the top and 0 players at the bottom.
 * @returns The chart, or null if there aren't two points to draw a line between
 */
export const buildChart = (points: ChartData[], timeLabels: number = 5): ChartShape | null => {
  if (points.length < 2) return null;

  const start = points[0].timestamp;
  const end = points[points.length - 1].timestamp;
  if (end <= start) return null;

  const highest = points.reduce((max, point) => (point.players > max.players ? point : max));
  const max = highest.players;
  const getX = (timestamp: number) => ((timestamp - start) / (end - start)) * 100;
  const getY = (players: number) => (max > 0 ? 100 - (players / max) * 100 : 100);

  const line = points
    .map((point, i) => `${i === 0 ? 'M' : 'L'}${getX(point.timestamp).toFixed(2)} ${getY(point.players).toFixed(2)}`)
    .join('');

  const gridLines: ChartShape['gridLines'] = [];
  if (max > 0) {
    const step = getGridStep(max);
    // A line right under the highest point would only add clutter
    for (let value = step; value < max * 0.93; value += step) gridLines.push({ value, y: getY(value) });
  }

  return {
    line,
    area: `${line}L100 100L0 100Z`,
    highest: { ...highest, x: getX(highest.timestamp), y: getY(max) },
    gridLines,
    times: Array.from({ length: timeLabels }, (_, i) => start + ((end - start) * i) / (timeLabels - 1))
  };
};

export const formatCompact = (value: number): string =>
  value.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/**
 * Labels for the times under a chart
 */
export const formatTimes = (times: number[]): string[] => {
  const format = getTickFormat(times[times.length - 1] - times[0]);
  // Evenly spaced labels could show the same year twice, so add the month
  const formatter = new Intl.DateTimeFormat(undefined, format.year ? { ...format, month: 'short' } : format);
  return times.map(time => formatter.format(time));
};

/**
 * When the highest point was, as precisely as the timeframe allows
 */
export const formatMoment = (timestamp: number, span: number): string =>
  new Date(timestamp).toLocaleString(
    undefined,
    span <= DAY_MS
      ? { hour: 'numeric', minute: '2-digit' }
      : span <= 180 * DAY_MS
        ? { month: 'short', day: 'numeric', timeZone: isDatedInUtc(span) ? 'UTC' : undefined }
        : { month: 'short', year: 'numeric', timeZone: 'UTC' }
  );

export const formatHour = (hour: number): string => {
  const text = new Date(2000, 0, 1, hour).toLocaleTimeString(undefined, { hour: 'numeric' });
  // A 24-hour clock gives just the number, which doesn't read as a time
  return /^\d+$/.test(text) ? `${text}:00` : text;
};
