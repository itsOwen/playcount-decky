import assert from 'node:assert/strict';
import { test } from 'node:test';
import './resolve-ts.mjs';

const { getBadgeLook, getStoreIconColor } = await import('../src/utils/badge.ts');
const { DEFAULT_SETTINGS, parseSettings } = await import('../src/utils/Settings.ts');
const { BADGE_STYLES, BADGE_THEMES } = await import('../src/constants.ts');

const getLuminance = hex =>
  [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const getContrast = (a, b) => {
  const [low, high] = [getLuminance(a), getLuminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

test('the default badge looks like it did before there were styles', () => {
  const { box, labelColor, iconColor } = getBadgeLook(DEFAULT_SETTINGS, '29,193');
  assert.deepEqual([box.background, box.color, box.padding, box.borderRadius], ['#CFB53B', '#ffffff', '4px 8px', '12px']);
  assert.deepEqual([labelColor, iconColor], ['#ffffff', '#4CAF50']);
});

test('the text of every preset style and theme is easy to read', () => {
  for (const { value: badgeStyle } of BADGE_STYLES) {
    for (const { value: badgeTheme } of BADGE_THEMES) {
      // Custom colors are up to the user, and the original badge keeps its original colors
      if (badgeTheme === 'custom' || (badgeStyle === 'classic' && badgeTheme === 'auto')) continue;
      for (const count of ['60,000', '20,000', '7,000', '2,000', '10', 'Loading...', 'Offline']) {
        const { box, labelColor } = getBadgeLook({ ...DEFAULT_SETTINGS, badgeStyle, badgeTheme }, count);
        // Outline and Minimal sit on the page, which is dark there
        const background = box.background.startsWith('#') ? box.background : '#0e141b';
        for (const color of [box.color, labelColor]) {
          assert.ok(getContrast(color, background) >= 4.5, `${badgeStyle} ${badgeTheme} ${count}: ${color} on ${background}`);
        }
      }
    }
  }
});

test('custom colors are used in every style', () => {
  const custom = { ...DEFAULT_SETTINGS, badgeTheme: 'custom', customBadgeColor: '#111111', customTextColor: '#222222', customIconColor: '#333333' };
  for (const { value: badgeStyle } of BADGE_STYLES) {
    const { box, iconColor } = getBadgeLook({ ...custom, badgeStyle }, '10');
    assert.deepEqual([box.color, iconColor], ['#222222', '#333333']);
    if (badgeStyle !== 'minimal') assert.ok(`${box.background} ${box.border}`.includes('#111111'));
  }
});

test('size and corners apply to every style', () => {
  for (const { value: badgeStyle } of BADGE_STYLES) {
    const { box } = getBadgeLook({ ...DEFAULT_SETTINGS, badgeStyle, badgeSize: 1.5, roundedCorners: false }, '10');
    const normal = getBadgeLook({ ...DEFAULT_SETTINGS, badgeStyle }, '10').box;
    assert.equal(box.borderRadius, '0px');
    assert.equal(parseFloat(box.padding), parseFloat(normal.padding) * 1.5);
  }
});

test('saved settings from version 1.7 keep their custom colors', () => {
  const settings = parseSettings('{"useCustomColors":true,"customBadgeColor":"#E91E63","badgeSize":1.2}');
  assert.deepEqual([settings.badgeTheme, settings.badgeStyle, settings.customBadgeColor, settings.badgeSize], ['custom', 'classic', '#E91E63', 1.2]);
  assert.equal('useCustomColors' in settings, false);
  assert.equal(parseSettings('{"useCustomColors":false}').badgeTheme, 'auto');
  assert.equal(parseSettings('{"useCustomColors":true,"badgeTheme":"mint"}').badgeTheme, 'mint');
});

test('an offline badge is grey, and custom colors only lose their icon color', () => {
  const offline = getBadgeLook({ ...DEFAULT_SETTINGS, badgeTheme: 'mint' }, 'Offline');
  assert.deepEqual([offline.box.background, offline.iconColor], ['#686868', '#b8bcbf']);
  const custom = getBadgeLook({ ...DEFAULT_SETTINGS, badgeTheme: 'custom', customBadgeColor: '#111111' }, 'Offline');
  assert.deepEqual([custom.box.background, custom.iconColor], ['#111111', '#b8bcbf']);
});

test('the store icon follows the color theme and is green by default', () => {
  const getColor = badgeTheme => getStoreIconColor({ ...DEFAULT_SETTINGS, badgeTheme, customIconColor: '#123456' });
  assert.deepEqual(['auto', 'mint', 'custom', 'unknown'].map(getColor), ['#4CAF50', '#8dffa8', '#123456', '#4CAF50']);
});
