import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChart, formatCompact, formatHour, formatTimes, getTimeframe } from '../src/components/PlayerStats/chart.ts';
import { formatGrowth, getHourlyAverages } from '../src/components/PlayerStats/utils.ts';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const start = new Date(2026, 5, 1).getTime();
const hourly = (count, getPlayers) => Array.from({ length: count }, (_, i) => ({ timestamp: start + i * HOUR, players: getPlayers(i) }));

test('a timeframe keeps only its own days, and 0 keeps everything', () => {
  const data = hourly(72, () => 5);
  assert.equal(getTimeframe(data, 1).length, 24);
  assert.equal(getTimeframe(data, 0).length, 72);
  assert.deepEqual(getTimeframe([], 7), []);
});

test('the chart places points by time and scales them to the highest count', () => {
  const chart = buildChart([
    { timestamp: start, players: 50 },
    { timestamp: start + DAY, players: 100 },
    { timestamp: start + 4 * DAY, players: 0 }
  ]);
  assert.equal(chart.line, 'M0.00 50.00L25.00 0.00L100.00 100.00');
  assert.equal(chart.area, `${chart.line}L100 100L0 100Z`);
  assert.deepEqual(chart.highest, { players: 100, timestamp: start + DAY, x: 25, y: 0 });
  assert.deepEqual(chart.times, [0, 1, 2, 3, 4].map(i => start + i * DAY));
});

test('grid lines are one to three round numbers below the highest count, for any size of game', () => {
  for (const max of [2, 3, 7, 40, 99, 431, 1000, 9999, 43783, 952523, 3257248]) {
    const { gridLines } = buildChart(hourly(3, i => (i === 1 ? max : 0)));
    assert.ok(gridLines.length >= 1 && gridLines.length <= 3, `${max}: ${gridLines.map(line => line.value)}`);
    for (const { value } of gridLines) assert.ok(Number.isInteger(value) && value < max, `${max}: ${value}`);
  }
});

test('games without players or with one point do not break the chart', () => {
  const flat = buildChart(hourly(24, () => 0));
  assert.deepEqual(flat.gridLines, []);
  assert.ok(!/NaN|Infinity/.test(flat.line));
  assert.equal(buildChart(hourly(1, () => 5)), null);
  assert.equal(buildChart([]), null);
});

test('labels are short and years are not repeated', () => {
  assert.equal(formatCompact(20000), '20K');
  assert.equal(formatCompact(2500000), '2.5M');
  const labels = formatTimes([0, 1, 2, 3, 4].map(i => start - (4 - i) * 0.9 * 365 * DAY));
  assert.equal(new Set(labels).size, 5);
});

test('hourly averages use the last 7 days and leave hours without data empty', () => {
  const data = hourly(24 * 10, i => (i < 72 ? 9999 : (i % 24) * 10)).filter(point => new Date(point.timestamp).getHours() !== 3);
  const averages = getHourlyAverages(data);
  assert.equal(averages.length, 24);
  assert.equal(averages[3], null);
  assert.equal(averages[19], 190);
  assert.equal(averages[0], 0);
});

test('hours read as times and no change has no arrow', () => {
  assert.match(formatHour(19), /^(19:00|7.PM)$/i);
  assert.deepEqual([12, 0, -3, null].map(value => formatGrowth(value).text), ['↑12%', '0%', '↓3%', 'N/A']);
});
