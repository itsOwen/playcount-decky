// Shows that dates don't depend on the time zone; must be set before any Date is used
process.env.TZ = 'America/New_York';

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEnhancedVolatility,
  calculateHourlyGrowthTrend,
  calculateMonthOverMonthGrowth,
  calculateStats,
  calculateWeekOverWeekGrowth,
  calculateStabilityScore,
  formatGrowth,
  predictTrend,
  removeFailedReadings,
} from '../src/components/PlayerStats/utils.ts';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const END = Date.UTC(2026, 11, 23, 18);

// Players over a normal day, between 6,000 and 14,000
const dailyCycle = t => 10000 * (1 + 0.4 * Math.sin((t / DAY) * 2 * Math.PI));

const hourly = (count, end = END, scale = () => 1) =>
  Array.from({ length: count }, (_, i) => {
    const timestamp = end - (count - 1 - i) * HOUR;
    return { timestamp, players: Math.round(dailyCycle(timestamp) * scale((end - timestamp) / DAY)) };
  });

// Same layout as SteamCharts: monthly peaks, then 60 daily peaks, then 720 hourly counts
const steamCharts = ({ dailyPeak = 14000, monthlyPeak = 14000, scale } = {}) => {
  const recent = hourly(720, END, scale);
  const firstDay = Math.floor(recent[0].timestamp / DAY) * DAY;
  // The last daily point covers the day the hourly counts start, so it belongs to the current 30 days
  const daily = Array.from({ length: 60 }, (_, i) => ({
    timestamp: firstDay - (59 - i) * DAY,
    players: i === 59 ? 14000 : dailyPeak,
  }));
  const monthly = [6, 7, 8].map(month => ({ timestamp: Date.UTC(2026, month, 1), players: monthlyPeak }));
  return [...monthly, ...daily, ...recent];
};

test('week over week is 0% for a steady game, whenever the modal is opened', () => {
  for (let hours = 0; hours < 7 * 24; hours += 5) {
    assert.equal(calculateWeekOverWeekGrowth(hourly(720, END - hours * HOUR)), 0);
  }
});

test('week over week matches a known change', () => {
  assert.equal(calculateWeekOverWeekGrowth(hourly(720, END, daysAgo => (daysAgo < 7 ? 1.25 : 1))), 25);
  assert.equal(calculateWeekOverWeekGrowth(hourly(720, END, daysAgo => (daysAgo < 7 ? 0.8 : 1))), -20);
});

test('week over week needs two weeks of data', () => {
  assert.equal(calculateWeekOverWeekGrowth(hourly(7 * 24)), null);
  assert.equal(calculateWeekOverWeekGrowth([]), null);
});

test('month over month compares daily peaks with daily peaks', () => {
  assert.equal(calculateMonthOverMonthGrowth(steamCharts()), 0);
  assert.equal(calculateMonthOverMonthGrowth(steamCharts({ dailyPeak: 10000 })), 40);
  assert.equal(calculateMonthOverMonthGrowth(steamCharts({ dailyPeak: 28000 })), -50);
});

test('month over month ignores the current, unfinished day', () => {
  const data = steamCharts();
  data[data.length - 1].players = 10 * 14000;
  assert.equal(calculateMonthOverMonthGrowth(data), 0);
});

test('comparisons need most of both periods', () => {
  const thinned = hourly(720).filter((item, i) => i > 720 - 168 || i % 2 === 0);
  assert.equal(calculateWeekOverWeekGrowth(thinned), null);
});

test('month over month needs two months of data', () => {
  assert.equal(calculateMonthOverMonthGrowth(hourly(720)), null);
  assert.equal(calculateMonthOverMonthGrowth([]), null);
});

test('trend detects steady growth and decline', () => {
  const change = perWeek => daysAgo => Math.pow(1 + perWeek, -daysAgo / 7);
  assert.equal(predictTrend(hourly(720, END, change(0.1))).trend, 'growing');
  assert.equal(predictTrend(hourly(720, END, change(-0.1))).trend, 'declining');
  assert.equal(predictTrend(hourly(720, END, change(0.01))).trend, 'stable');
  assert.equal(predictTrend(hourly(720)).trend, 'stable');
  // Small games need a bigger change: 5% a week is a trend at 100,000 players but not at 10,000
  assert.equal(predictTrend(hourly(720, END, daysAgo => 0.5 * change(0.05)(daysAgo))).trend, 'stable');
  assert.equal(predictTrend(hourly(720, END, daysAgo => 20 * change(0.05)(daysAgo))).trend, 'growing');
});

test('a steady trend and a flat line are described with high confidence', () => {
  assert.deepEqual(predictTrend(hourly(720)), { trend: 'stable', confidence: 95 });
  const twoWeeks = predictTrend(hourly(14 * 24, END, daysAgo => (daysAgo < 7 ? 2 : 1)));
  assert.deepEqual(twoWeeks, { trend: 'growing', confidence: 40 });
});

test('trend is less confident when the weeks go up and down', () => {
  const steady = predictTrend(hourly(720, END, daysAgo => Math.pow(0.9, -daysAgo / 7)));
  const bumpy = predictTrend(hourly(720, END, daysAgo => [0.85, 0.7, 0.9, 1, 1][Math.floor(daysAgo / 7)]));
  assert.equal(steady.trend, 'declining');
  assert.equal(bumpy.trend, 'declining');
  assert.ok(steady.confidence >= 80, `steady: ${steady.confidence}`);
  assert.ok(bumpy.confidence < 65, `bumpy: ${bumpy.confidence}`);
});

test('trend is unknown without two weeks of data', () => {
  assert.deepEqual(predictTrend(hourly(100)), { trend: 'unknown', confidence: 0 });
});

test('volatility counts recent changes more than old ones', () => {
  const spikeAt = index => Array.from({ length: 24 }, (_, i) => ({ timestamp: i * HOUR, players: i === index ? 2000 : 1000 }));
  assert.ok(calculateEnhancedVolatility(spikeAt(21)) > calculateEnhancedVolatility(spikeAt(2)));
});

test('daily figures are unknown when nobody is playing or too many hours are missing', () => {
  for (const data of [hourly(24, END, () => 0), hourly(3), hourly(17), []]) {
    assert.equal(calculateEnhancedVolatility(data), null);
    assert.equal(calculateHourlyGrowthTrend(data), null);
  }
  const { volatility, stabilityScore, hourlyGrowth } = calculateStats(hourly(3));
  assert.deepEqual([volatility, stabilityScore, hourlyGrowth], [null, null, null]);
});

const constantGrowth = (count, perHour) =>
  Array.from({ length: count }, (_, i) => ({ timestamp: END - (count - 1 - i) * HOUR, players: 10000 * Math.pow(perHour, i) }));

test('hourly growth matches a known change, even with a few hours missing', () => {
  assert.equal(calculateHourlyGrowthTrend(constantGrowth(24, 1.05)), 5);
  assert.equal(calculateHourlyGrowthTrend(constantGrowth(24, 0.95)), -5);
  assert.equal(calculateHourlyGrowthTrend(constantGrowth(20, 1.05)), 5);
  assert.equal(calculateStats(constantGrowth(24, 1.05)).hourlyGrowth, 5);
});

test('volatility and stability match a known change', () => {
  assert.equal(calculateEnhancedVolatility(constantGrowth(24, 1.1)), 10);
  assert.equal(calculateStabilityScore(0), 100);
  assert.equal(calculateStabilityScore(19), 73);
  assert.equal(calculateStabilityScore(100), 0);
});

test('failed SteamCharts readings are removed, real zeros are kept', () => {
  const points = players => players.map((count, i) => ({ timestamp: i * HOUR, players: count }));
  const clean = players => removeFailedReadings(points(players)).map(item => item.players);
  assert.deepEqual(clean([5000, 0, 5100]), [5000, 5100]);
  assert.deepEqual(clean([5000, 5100, 0]), [5000, 5100]);
  assert.deepEqual(clean([5000, 0, 0, 0]), [5000, 0, 0, 0]);
  assert.deepEqual(clean([2, 0, 1, 0]), [2, 0, 1, 0]);
  assert.deepEqual(clean([0]), [0]);
});

test('each period only uses its own points', () => {
  // Players: 100 in the last day, 200 in the last week, 400 in the last 30 days
  const stats = calculateStats(steamCharts({ scale: daysAgo => (daysAgo < 1 ? 100 : daysAgo < 7 ? 200 : 400) }).map(item => {
    const daysAgo = (END - item.timestamp) / DAY;
    return daysAgo < 30 ? { ...item, players: daysAgo < 1 ? 100 : daysAgo < 7 ? 200 : 400 } : item;
  }));
  assert.equal(stats.currentPlayers, 100);
  assert.equal(stats.lastUpdated, END);
  assert.equal(stats.peak24h, 100);
  assert.equal(stats.weekAverage, Math.round((100 + 6 * 200) / 7));
  assert.equal(stats.monthAverage, Math.round((100 + 6 * 200 + 23 * 400) / 30));
});

test('weekend, night and day averages use the right hours', () => {
  const at = (day, hour) => day === 0 || day === 6 ? 300 : hour < 6 ? 100 : 200;
  const data = hourly(7 * 24).map(item => {
    const date = new Date(item.timestamp);
    return { ...item, players: at(date.getDay(), date.getHours()) };
  });
  const stats = calculateStats(data);
  assert.equal(stats.weekendAvg, 300);
  assert.equal(stats.nightAvg, Math.round((2 * 300 + 5 * 100) / 7));
  assert.equal(stats.dayAvg, Math.round((2 * 300 + 5 * 200) / 7));
});

test('stats never contain NaN or infinite values, even for brand-new games', () => {
  for (const data of [hourly(1), hourly(3), hourly(30), hourly(24, END, () => 0), hourly(720), steamCharts()]) {
    for (const [name, value] of Object.entries(calculateStats(data))) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name} is ${value}`);
    }
  }
});

test('missing times of day are null instead of 0', () => {
  // Three points on a Wednesday afternoon
  const stats = calculateStats(hourly(3));
  assert.equal(stats.weekendAvg, null);
  assert.equal(stats.nightAvg, null);
  assert.ok(stats.dayAvg > 0);
});

test('all-time peak is dated to the month SteamCharts reports', () => {
  const data = steamCharts();
  data[1].players = 50000; // Dated August 1st 00:00 UTC, which is still July in New York
  const stats = calculateStats(data);
  assert.equal(stats.allTimePeak, 50000);
  assert.match(stats.allTimePeakDate, /^Aug/);
});

test('growth is formatted with direction, and N/A when unknown', () => {
  assert.equal(formatGrowth(5).text, '↑5%');
  assert.equal(formatGrowth(-5).text, '↓5%');
  assert.equal(formatGrowth(null).text, 'N/A');
});
