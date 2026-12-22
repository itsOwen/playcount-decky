/**
 * Look of the library badge: a style decides its shape, a color theme decides its colors
 */

import type { CSSProperties } from 'react';
import type { Settings } from './Settings';
import { COLORS } from '../constants';
import { getBadgeColor } from './colors';

interface Palette {
  // Background of a filled badge, with the colors of the text and icon on it
  fill: string;
  text: string;
  icon: string;
  // Color that stands out on a dark background
  accent: string;
}

const THEMES: Record<string, Palette> = {
  blue: { fill: '#1a6fb5', text: '#ffffff', icon: '#cfe8ff', accent: '#66c0f4' },
  mint: { fill: '#8dffa8', text: '#0e2a20', icon: '#1c6b4a', accent: '#8dffa8' },
  gold: { fill: '#f2c14e', text: '#2b2005', icon: '#6b4a00', accent: '#f2c14e' },
  red: { fill: '#b3261e', text: '#ffffff', icon: '#ffd0cb', accent: '#ff8a80' },
  purple: { fill: '#6a4fc4', text: '#ffffff', icon: '#ddd3ff', accent: '#b9a5ff' },
  mono: { fill: '#23282f', text: '#ffffff', icon: '#c5ccd4', accent: '#ffffff' },
};

const OFFLINE: Palette = { fill: COLORS.BADGE_INACTIVE, text: '#ffffff', icon: COLORS.TEXT_SECONDARY, accent: '#9aa3ab' };

// The colors for the number of players are too dark for thin text, so these are lighter versions of them
const LIGHT_BADGE_COLORS: Record<string, string> = {
  [COLORS.BADGE_VERY_HIGH]: '#ff6b6b',
  [COLORS.BADGE_HIGH]: '#e8cf5a',
  [COLORS.BADGE_MEDIUM]: '#c8ced4',
  [COLORS.BADGE_LOW]: '#e0a064',
  [COLORS.BADGE_DEFAULT]: '#66b3f2',
  [COLORS.BADGE_INACTIVE]: OFFLINE.accent,
};

const getPalette = (settings: Settings, count: string): Palette => {
  const isOffline = count === 'Offline';

  if (settings.badgeTheme === 'custom') {
    return {
      fill: settings.customBadgeColor,
      text: settings.customTextColor,
      icon: isOffline ? COLORS.TEXT_SECONDARY : settings.customIconColor,
      accent: settings.customBadgeColor,
    };
  }
  if (isOffline) return OFFLINE;
  if (THEMES[settings.badgeTheme]) return THEMES[settings.badgeTheme];

  const fill = getBadgeColor(count);
  return { fill, text: '#ffffff', icon: COLORS.ICON_DEFAULT, accent: LIGHT_BADGE_COLORS[fill] };
};

/**
 * Color of the icon on store pages
 */
export const getStoreIconColor = ({ badgeTheme, customIconColor }: Settings): string =>
  badgeTheme === 'custom' ? customIconColor : THEMES[badgeTheme]?.accent ?? COLORS.ICON_DEFAULT;

export interface BadgeLook {
  box: CSSProperties;
  labelColor: string;
  iconColor: string;
}

export const getBadgeLook = (settings: Settings, count: string): BadgeLook => {
  const { fill, text, icon, accent } = getPalette(settings, count);
  const isCustom = settings.badgeTheme === 'custom';
  const px = (value: number) => `${value * settings.badgeSize}px`;
  const radius = (value: number) => (settings.roundedCorners ? px(value) : '0px');
  const shadow = '0 2px 4px rgba(0, 0, 0, 0.2)';

  // Styles with a dark background show the theme in the icon or number. Custom colors are used as they are.
  switch (settings.badgeStyle) {
    case 'native':
      return {
        box: { padding: `${px(6)} ${px(12)}`, borderRadius: radius(4), background: isCustom ? fill : '#171a21', color: isCustom ? text : '#ffffff', boxShadow: shadow },
        labelColor: isCustom ? text : '#b3bcc6',
        iconColor: isCustom ? icon : accent,
      };
    case 'skyline':
      return {
        box: { padding: `${px(6)} ${px(14)}`, borderRadius: radius(16), background: isCustom ? fill : '#17242e', color: isCustom ? text : accent, boxShadow: shadow },
        labelColor: isCustom ? text : '#c9d7dd',
        iconColor: isCustom ? icon : accent,
      };
    case 'outline':
      return {
        box: { padding: `${px(5)} ${px(11)}`, borderRadius: radius(6), border: `${px(1.5)} solid ${accent}`, background: 'rgba(14, 20, 27, 0.72)', color: isCustom ? text : '#ffffff' },
        labelColor: isCustom ? text : '#ffffff',
        iconColor: isCustom ? icon : accent,
      };
    case 'minimal':
      return {
        box: { padding: `${px(4)} ${px(4)}`, borderRadius: radius(4), background: 'transparent', color: isCustom ? text : '#ffffff', textShadow: '0 1px 3px rgba(0, 0, 0, 0.9)' },
        labelColor: isCustom ? text : '#ffffff',
        iconColor: isCustom ? icon : accent,
      };
    default:
      return {
        box: { padding: `${px(4)} ${px(8)}`, borderRadius: radius(12), background: fill, color: text, boxShadow: shadow },
        labelColor: text,
        iconColor: icon,
      };
  }
};
