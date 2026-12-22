/**
 * PlayerCount component - displays player count on Steam store pages
 */

import { Navigation, staticClasses } from '@decky/ui';
import { CACHE } from '../utils/Cache';
import { useSettingsValue } from '../hooks/useSettings';
import { getIconComponent } from '../utils/IconUtils';
import { usePlayerCount } from '../hooks/usePlayerCount';
import { createIconShadow } from '../utils/colors';
import {
  ROUTES,
  COLORS,
  UI,
  API,
} from '../constants';

const { useState, useEffect, useRef, useCallback } = window.SP_REACT;

export const PlayerCount = () => {
  const [appId, setAppId] = useState<string | undefined>(undefined);
  const settings = useSettingsValue();
  const playerCount = usePlayerCount(appId, settings.showStoreCount);
  const mountedRef = useRef<boolean>(true);

  // Load app ID from cache
  const loadAppId = useCallback(async () => {
    if (!mountedRef.current) return;

    const id = await CACHE.loadValue<string>(CACHE.APP_ID_KEY);
    if (!mountedRef.current) return;
    setAppId(id && typeof id === 'string' ? id : undefined);
  }, []);

  // Handle route changes
  const handleRouteChange = useCallback(() => {
    if (!window.location.pathname.includes(ROUTES.STEAM_WEB)) {
      setAppId(undefined);
      CACHE.setValue(CACHE.APP_ID_KEY, '');
    }
  }, []);

  // Handle focus event
  const handleFocus = useCallback(() => {
    if (window.location.pathname.includes(ROUTES.STEAM_WEB)) {
      loadAppId();
    }
  }, [loadAppId]);

  // Setup listeners and subscriptions
  useEffect(() => {
    mountedRef.current = true;

    window.addEventListener('focus', handleFocus);
    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('pushstate', handleRouteChange);
    window.addEventListener('replacestate', handleRouteChange);

    loadAppId();
    CACHE.subscribe('PlayerCount', loadAppId);
    handleRouteChange();

    return () => {
      mountedRef.current = false;
      CACHE.unsubscribe('PlayerCount');
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('pushstate', handleRouteChange);
      window.removeEventListener('replacestate', handleRouteChange);
    };
  }, [handleFocus, handleRouteChange, loadAppId]);

  // Handle click to open Steam Charts
  const handleClick = useCallback(() => {
    if (appId) {
      Navigation.NavigateToExternalWeb(`${API.STEAM_CHARTS_BASE}${appId}`);
    }
  }, [appId]);

  // Don't render without a count, if disabled, or outside the store
  if (playerCount.status !== 'ready' || !settings.showStoreCount) return null;
  if (!window.location.pathname.includes(ROUTES.STEAM_WEB)) return null;

  const iconColor = settings.badgeTheme === 'custom' ? settings.customIconColor : COLORS.ICON_DEFAULT;
  const iconSize = Math.floor(UI.ICON_BASE_SIZE * settings.storeTextSize);
  const iconData = getIconComponent(settings.storeIconType, iconColor, iconSize);

  return window.SP_REACT.createElement(
    'div',
    {
      className: staticClasses.PanelSectionTitle,
      onClick: handleClick,
      style: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        padding: '7px 12px',
        fontSize: `${UI.STORE_TEXT_BASE_SIZE * settings.storeTextSize}px`,
        zIndex: 7002,
        position: 'fixed',
        bottom: settings.storeTextBottom,
        left: `${settings.storeTextPosition}%`,
        transform: `translateX(-${settings.storeTextPosition}%)`,
        color: COLORS.TEXT_PRIMARY,
        cursor: 'pointer',
      },
    },
    window.SP_REACT.createElement(
      'span',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: `${UI.DEFAULT_GAP}px`,
          marginLeft: '1px',
        },
      },
      '|',
      window.SP_REACT.createElement(iconData.component, {
        ...iconData.props,
        style: {
          marginLeft: `${UI.DEFAULT_GAP}px`,
          filter: createIconShadow(iconColor),
        },
      }),
      window.SP_REACT.createElement(
        'span',
        { style: { textTransform: 'none' } },
        settings.hideStoreOnlineText ? playerCount.formatted : `${playerCount.formatted} Online`
      )
    )
  );
};

export default PlayerCount;
