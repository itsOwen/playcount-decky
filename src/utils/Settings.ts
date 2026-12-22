export type BadgePosition = 'top-right' | 'top-left';
export type IconType = 'dot' | 'signal' | 'wifi' | 'globe' | 'users' | 'gamepad' | 'power';

export type PopupStyle = 'native' | 'skyline' | 'classic';
export type BadgeStyle = 'classic' | 'native' | 'skyline' | 'outline' | 'minimal';
export type BadgeTheme = 'auto' | 'blue' | 'mint' | 'gold' | 'red' | 'purple' | 'mono' | 'custom';

export interface Settings {
  popupStyle: PopupStyle;
  badgeStyle: BadgeStyle;
  badgeTheme: BadgeTheme;
  badgePosition: BadgePosition;
  badgeSize: number;
  roundedCorners: boolean;
  showLibraryCount: boolean;
  showStoreCount: boolean;
  storeTextSize: number;
  storeTextPosition: number;
  storeTextBottom: number;
  hideLibraryOnlineText: boolean;
  hideStoreOnlineText: boolean;
  libraryIconType: IconType;
  storeIconType: IconType;
  enableCountAnimation: boolean;
  customBadgeColor: string;
  customTextColor: string;
  customIconColor: string;
}

export const DEFAULT_SETTINGS: Settings = {
  popupStyle: 'native',
  badgeStyle: 'classic',
  badgeTheme: 'auto',
  badgePosition: 'top-right',
  badgeSize: 1,
  roundedCorners: true,
  showLibraryCount: true,
  showStoreCount: true,
  storeTextSize: 1,
  storeTextPosition: 20,
  storeTextBottom: 2,
  hideLibraryOnlineText: false,
  hideStoreOnlineText: false,
  libraryIconType: 'dot',
  storeIconType: 'users',
  enableCountAnimation: true,
  customBadgeColor: '#4B9EEA',
  customTextColor: '#FFFFFF',
  customIconColor: '#4CAF50'
};

const SETTINGS_CHANGE_EVENT = 'playcount-settings-change';

/**
 * Complete saved settings with the defaults for everything they don't have
 */
export function parseSettings(saved: string): Settings {
  // Versions up to 1.7 had a switch for custom colors instead of color themes
  const { useCustomColors, ...settings } = JSON.parse(saved);
  return { ...DEFAULT_SETTINGS, ...(useCustomColors && { badgeTheme: 'custom' }), ...settings };
}

export function loadSettings(): Settings {
  try {
    const saved = localStorage.getItem('playCountSettings');
    if (saved) {
      return parseSettings(saved);
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem('playCountSettings', JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent(SETTINGS_CHANGE_EVENT, { detail: settings }));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
}

export function subscribeToSettings(callback: (settings: Settings) => void): () => void {
  const handler = (event: CustomEvent<Settings>) => callback(event.detail);
  window.addEventListener(SETTINGS_CHANGE_EVENT as any, handler as EventListener);
  return () => window.removeEventListener(SETTINGS_CHANGE_EVENT as any, handler as EventListener);
}
