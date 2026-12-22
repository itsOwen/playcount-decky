import assert from 'node:assert/strict';
import { test } from 'node:test';
import './resolve-ts.mjs';
import { formatGrowth, getPopupScale, POPUP_SIZE } from '../src/components/PlayerStats/utils.ts';

test('growth is good, a drop is bad, and no change or no data is neither', () => {
  assert.deepEqual([12, -3, 0, null].map(value => formatGrowth(value).tone), ['good', 'bad', 'none', 'none']);
});

test('the popup keeps its size on every screen with room for it, and shrinks as a whole on smaller ones', () => {
  const { width, height } = POPUP_SIZE;
  // Room Steam leaves for a popup on the Steam Deck, 720p, 1080p and 4K
  for (const [w, h] of [[838, 436], [1264, 622], [1904, 982], [3824, 2062]]) assert.equal(getPopupScale(w, h), 1);
  for (const [w, h] of [[624, 382], [600, 900], [900, 300]]) {
    const scale = getPopupScale(w, h);
    assert.ok(scale < 1 && width * scale <= w + 0.001 && height * scale <= h + 0.001);
  }
});

const { getMetrics } = await import('../src/components/PlayerStats/insights.ts');
const getTones = stats => Object.fromEntries(getMetrics(stats).map(({ id, tone }) => [id, tone]));

test('every figure on the Insights tab says whether it is good or bad', () => {
  assert.deepEqual(
    getTones({ predictedTrend: 'growing', trendConfidence: 80, weekOverWeekGrowth: 25, stabilityScore: 91, volatility: 6, hourlyGrowth: 2 }),
    { trendPrediction: 'good', weekOverWeek: 'good', stability: 'good', volatility: 'good', hourlyGrowth: 'good' }
  );
  assert.deepEqual(
    getTones({ predictedTrend: 'declining', trendConfidence: 80, weekOverWeekGrowth: -25, stabilityScore: 20, volatility: 75, hourlyGrowth: -2 }),
    { trendPrediction: 'bad', weekOverWeek: 'bad', stability: 'bad', volatility: 'bad', hourlyGrowth: 'bad' }
  );
  assert.deepEqual(
    getTones({ predictedTrend: 'stable', trendConfidence: 80, weekOverWeekGrowth: 0, stabilityScore: 40, volatility: 30, hourlyGrowth: 0 }),
    { trendPrediction: 'none', weekOverWeek: 'none', stability: 'fair', volatility: 'fair', hourlyGrowth: 'none' }
  );
  const unknown = getTones({ predictedTrend: 'unknown', trendConfidence: 0, weekOverWeekGrowth: null, stabilityScore: null, volatility: null, hourlyGrowth: null });
  assert.deepEqual(new Set(Object.values(unknown)), new Set(['none']));
});
