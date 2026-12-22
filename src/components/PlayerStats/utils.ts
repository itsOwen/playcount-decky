import type { ChartData, PlayerStats, Tone } from './types';

// Size of the popup in every style. It fits the Steam Deck with room to spare.
export const POPUP_SIZE = { width: 720, height: 428 };

/*
 * SteamCharts history gets coarser with age: hourly player counts for the last
 * 30 days, then one point per day holding that day's PEAK for the 60 days before
 * that, then one point per month holding that month's peak. Averages must only
 * use the hourly part; comparisons reaching further back must use daily peaks.
 * Games with few or no players can have gaps and irregular points at any age.
 */
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Share of a period that must have data before we compare it with another one
const MIN_COVERAGE = 0.75;

// A drop from at least this many players to 0 and back within an hour is a failed reading
const MIN_PLAYERS_BEFORE_OUTAGE = 100;

/**
 * Remove the single zeros SteamCharts records when it can't reach Steam
 */
export const removeFailedReadings = (data: ChartData[]): ChartData[] =>
  data.filter((item, i) => {
    if (item.players !== 0 || i === 0) return true;
    const next = data[i + 1];
    return data[i - 1].players < MIN_PLAYERS_BEFORE_OUTAGE || (next !== undefined && next.players < MIN_PLAYERS_BEFORE_OUTAGE);
  });

const average = (values: number[]): number | null =>
  values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : null;

const roundedAverage = (values: number[]): number | null => {
  const avg = average(values);
  return avg === null ? null : Math.round(avg);
};

const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

const players = (data: ChartData[]): number[] => data.map(item => item.players);

/**
 * Points from a period of `days`, ending `endDaysAgo` days before the latest point
 */
const getWindow = (data: ChartData[], days: number, endDaysAgo: number = 0): ChartData[] => {
  if (data.length === 0) return [];
  const end = data[data.length - 1].timestamp - endDaysAgo * DAY_MS;
  const start = end - days * DAY_MS;
  return data.filter(item => item.timestamp > start && item.timestamp <= end);
};

/**
 * Average of a 7-day period of hourly data, or null if too much of it is missing.
 * Whole weeks always contain the same mix of weekdays and hours, so they compare fairly.
 */
const getWeekAverage = (data: ChartData[], weeksAgo: number): number | null => {
  const week = getWindow(data, 7, weeksAgo * 7);
  return week.length >= 7 * 24 * MIN_COVERAGE ? average(players(week)) : null;
};

export const calculateMovingAverage = (data: number[], window: number): number[] => {
  const result: number[] = [];
  for (let i = 0; i < data.length - window + 1; i++) {
    const windowSlice = data.slice(i, i + window);
    const average = windowSlice.reduce((a, b) => a + b) / window;
    result.push(average);
  }
  return result;
};

export const calculateLinearRegression = (yValues: number[]): { slope: number; intercept: number; r2: number } => {
  const n = yValues.length;
  if (n === 0) return { slope: 0, intercept: 0, r2: 0 };

  const xMean = (n - 1) / 2;
  const yMean = yValues.reduce((a, b) => a + b) / n;

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < n; i++) {
    numerator += (i - xMean) * (yValues[i] - yMean);
    denominator += Math.pow(i - xMean, 2);
  }

  const slope = denominator > 0 ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;

  const ssRes = yValues.reduce((sum, y, i) => sum + Math.pow(y - (slope * i + intercept), 2), 0);
  const ssTot = yValues.reduce((sum, y) => sum + Math.pow(y - yMean, 2), 0);
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;

  return { slope, intercept, r2 };
};

// Whether hourly data for one day is complete enough to describe that day
const coversDay = (data: ChartData[]): boolean => data.length >= 24 * MIN_COVERAGE;

/**
 * Average hour-to-hour change over a day in percent, with recent hours counting the most
 * @returns Volatility, or null if there isn't enough data
 */
export const calculateEnhancedVolatility = (data: ChartData[], decayFactor: number = 0.94): number | null => {
  if (!coversDay(data)) return null;

  let weightSum = 0;
  let volatilitySum = 0;

  for (let i = 1; i < data.length; i++) {
    const currentValue = data[i].players;
    const previousValue = data[i - 1].players;

    if (previousValue === 0) continue;

    const weight = Math.pow(decayFactor, data.length - 1 - i);
    volatilitySum += Math.abs(currentValue - previousValue) / previousValue * 100 * weight;
    weightSum += weight;
  }

  return weightSum > 0 ? Math.round(volatilitySum / weightSum) : null;
};

export const calculateStabilityScore = (volatility: number): number => {
  const normalizedVolatility = Math.min(volatility, 100) / 100;
  const stabilityScore = 100 * Math.pow(1 - normalizedVolatility, 1.5);
  return Math.round(stabilityScore);
};

/**
 * Average players in the last 7 days compared with the 7 days before
 * @returns Change in percent, or null if there isn't enough history
 */
export const calculateWeekOverWeekGrowth = (data: ChartData[]): number | null => {
  const current = getWeekAverage(data, 0);
  const previous = getWeekAverage(data, 1);
  return current === null || previous === null ? null : percentChange(current, previous);
};

/**
 * Average daily peak in the last 30 full days compared with the 30 days before
 * @returns Change in percent, or null if there isn't enough history
 */
export const calculateMonthOverMonthGrowth = (data: ChartData[]): number | null => {
  if (data.length === 0) return null;

  const peaks = new Map<number, number>();
  for (const { timestamp, players } of data) {
    const day = Math.floor(timestamp / DAY_MS);
    peaks.set(day, Math.max(peaks.get(day) ?? 0, players));
  }

  // The latest day is still in progress, so its peak isn't known yet
  const today = Math.floor(data[data.length - 1].timestamp / DAY_MS);
  const averagePeak = (firstDaysAgo: number): number | null => {
    const values: number[] = [];
    for (let i = 0; i < 30; i++) {
      const peak = peaks.get(today - firstDaysAgo - i);
      if (peak !== undefined) values.push(peak);
    }
    return values.length >= 30 * MIN_COVERAGE ? average(values) : null;
  };

  const current = averagePeak(1);
  const previous = averagePeak(31);
  return current === null || previous === null ? null : percentChange(current, previous);
};

/**
 * Average change per hour over a day in percent, with recent hours counting the most
 * @returns Change in percent, or null if there isn't enough data
 */
export const calculateHourlyGrowthTrend = (data: ChartData[]): number | null => {
  if (!coversDay(data)) return null;

  const movingAvg = calculateMovingAverage(players(data), 3);
  if (movingAvg.every(value => value === 0)) return null;

  const hourlyChanges = movingAvg.slice(1).map((val, i) => {
    const prevVal = movingAvg[i];
    return prevVal !== 0 ? ((val - prevVal) / prevVal * 100) : 0;
  });

  const weights = hourlyChanges.map((_, i) => Math.pow(0.85, hourlyChanges.length - i - 1));
  const weightedSum = hourlyChanges.reduce((sum, change, i) => sum + change * weights[i], 0);
  const weightSum = weights.reduce((a, b) => a + b, 0);

  return Math.round(weightedSum / weightSum);
};

/**
 * Direction of the weekly averages over the last 2-4 weeks
 */
export const predictTrend = (data: ChartData[]): {
  trend: PlayerStats['predictedTrend'];
  confidence: number;
} => {
  const weeks: number[] = [];
  for (let weeksAgo = 0; weeksAgo < 4; weeksAgo++) {
    const weekAverage = getWeekAverage(data, weeksAgo);
    if (weekAverage === null) break;
    weeks.unshift(weekAverage);
  }

  const mean = average(weeks);
  if (weeks.length < 2 || !mean) return { trend: 'unknown', confidence: 0 };

  const { slope, r2 } = calculateLinearRegression(weeks);
  const weeklyChange = (slope / mean) * 100;

  // Smaller games fluctuate more, so they need a bigger weekly change to count as a trend
  const threshold = mean > 100000 ? 3 : mean > 10000 ? 4 : 6;
  const size = Math.abs(weeklyChange) / threshold;

  if (size < 1) {
    // More certain the more weeks we have and the flatter they are
    return {
      trend: 'stable',
      confidence: Math.round(50 + 10 * (weeks.length - 2) + 25 * (1 - size))
    };
  }

  // A line always fits two points perfectly, so the fit only means something from three on
  const confidence = weeks.length === 2 ? 40 : 10 * weeks.length - 15 + 65 * r2;
  return {
    trend: weeklyChange > 0 ? 'growing' : 'declining',
    confidence: Math.round(confidence)
  };
};

/**
 * Calculate everything shown in the stats modal
 * @param data - Full SteamCharts history, oldest first, with at least one point
 */
export const calculateStats = (data: ChartData[]): PlayerStats => {
  const lastDay = getWindow(data, 1);
  const lastWeek = getWindow(data, 7);
  const lastMonth = getWindow(data, 30);

  const hourOf = (item: ChartData) => new Date(item.timestamp).getHours();
  const dayOf = (item: ChartData) => new Date(item.timestamp).getDay();

  const peak = data.reduce((max, item) => (item.players > max.players ? item : max));
  const volatility = calculateEnhancedVolatility(lastDay);
  const prediction = predictTrend(data);

  return {
    currentPlayers: data[data.length - 1].players,
    lastUpdated: data[data.length - 1].timestamp,
    peak24h: Math.max(...players(lastDay)),
    weekAverage: roundedAverage(players(lastWeek)) ?? 0,
    weekOverWeekGrowth: calculateWeekOverWeekGrowth(data),
    monthAverage: roundedAverage(players(lastMonth)) ?? 0,
    monthOverMonthGrowth: calculateMonthOverMonthGrowth(data),
    allTimePeak: peak.players,
    // Old points are dated midnight UTC on the 1st, which is the previous month in the Americas
    allTimePeakDate: new Date(peak.timestamp)
      .toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
    weekendAvg: roundedAverage(players(lastWeek.filter(item => [0, 6].includes(dayOf(item))))),
    nightAvg: roundedAverage(players(lastWeek.filter(item => hourOf(item) < 6))),
    dayAvg: roundedAverage(players(lastWeek.filter(item => hourOf(item) >= 6))),
    volatility,
    stabilityScore: volatility === null ? null : calculateStabilityScore(volatility),
    hourlyGrowth: calculateHourlyGrowthTrend(lastDay),
    predictedTrend: prediction.trend,
    trendConfidence: prediction.confidence
  };
};

/**
 * SteamCharts can stop updating a game for days, so an old count isn't the current one
 */
export const isCountRecent = (stats: PlayerStats): boolean => Date.now() - stats.lastUpdated < 3 * HOUR_MS;

export const formatLastDate = (stats: PlayerStats): string =>
  new Date(stats.lastUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * Average players in each hour of the day over the last 7 days, or null for hours without data
 */
export const getHourlyAverages = (data: ChartData[]): Array<number | null> => {
  const hours: number[][] = Array.from({ length: 24 }, () => []);
  for (const { timestamp, players } of getWindow(data, 7)) hours[new Date(timestamp).getHours()].push(players);
  return hours.map(roundedAverage);
};

/**
 * Text and tone for a growth figure
 */
export const formatGrowth = (growth: number | null): { text: string; tone: Tone } => {
  if (growth === null) return { text: 'N/A', tone: 'none' };
  if (growth === 0) return { text: '0%', tone: 'none' };
  return growth > 0 ? { text: `↑${growth}%`, tone: 'good' } : { text: `↓${-growth}%`, tone: 'bad' };
};

/**
 * Scale that makes the popup fit in the given space. It is never enlarged, so it has the same size on every screen
 * that has room for it.
 */
export const getPopupScale = (width: number, height: number): number =>
  Math.min(1, width / POPUP_SIZE.width, height / POPUP_SIZE.height);
