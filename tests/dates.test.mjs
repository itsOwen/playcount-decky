// Dates must not shift in time zones behind UTC; must be set before any Date is used
process.env.TZ = 'America/New_York';

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoment, formatTimes } from '../src/components/PlayerStats/chart.ts';
import { formatLastDate, isCountRecent } from '../src/components/PlayerStats/utils.ts';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

test('the first label of an old game is the month of its first point', () => {
  const first = Date.UTC(2012, 0, 1);
  const span = Date.UTC(2026, 11, 1) - first;
  const [label] = formatTimes([first, first + span]);
  assert.match(label, /2012/);
  assert.equal(label, formatMoment(first, span));
});

test('a daily peak keeps its own day', () => {
  const peak = Date.UTC(2026, 10, 3);
  assert.match(formatMoment(peak, 60 * DAY), /\b3\b/);
  assert.match(formatTimes([peak, peak + 60 * DAY])[0], /\b3\b/);
});

test('hourly points use local time', () => {
  // 2 AM UTC is still the evening before in New York
  assert.match(formatMoment(Date.UTC(2026, 11, 20, 2), 30 * DAY), /\b19\b/);
});

test('a count is recent for 3 hours, and has a date after that', () => {
  assert.equal(isCountRecent({ lastUpdated: Date.now() - 2.9 * HOUR }), true);
  assert.equal(isCountRecent({ lastUpdated: Date.now() - 3.1 * HOUR }), false);
  assert.equal(formatLastDate({ lastUpdated: Date.UTC(2026, 11, 22, 12) }), 'Dec 22, 2026');
});
