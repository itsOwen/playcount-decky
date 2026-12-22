/**
 * PlayerBadge component - displays player count badge on library pages
 */

import type { ComponentType, MouseEvent } from 'react';
import { Navigation, showModal, Button } from '@decky/ui';
import { useSettingsValue } from '../hooks/useSettings';
import { BadgeFace } from './BadgeFace';
import { PlayerStatsModal } from './PlayerStats';
import { API } from '../constants';
import type { PlayerBadgeProps } from '../types/index';

const { useCallback } = window.SP_REACT;

const SteamButton = Button as ComponentType<Record<string, unknown>>;

// Shows clearly when the controller is on the badge, whatever its style
const FOCUS_CSS = `
.playerBadge button { outline: none !important; }
.playerBadge button.gpfocus > span { outline: 2px solid #ffffff; outline-offset: 2px; }
`;

export const PlayerBadge = ({ count, appId }: PlayerBadgeProps) => {
  const settings = useSettingsValue();

  const handleClick = useCallback(
    (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!appId) return;

      // Ctrl/Cmd + Click opens Steam Charts
      if (e.ctrlKey || e.metaKey) {
        Navigation.NavigateToExternalWeb(`${API.STEAM_CHARTS_BASE}${appId}`);
      } else {
        // Regular click opens stats modal
        showModal(<PlayerStatsModal appId={appId} closeModal={() => Navigation.CloseSideMenus()} />);
      }
    },
    [appId]
  );

  if (!settings.showLibraryCount) return null;

  return (
    <div
      className="playerBadge"
      style={{ position: 'absolute', top: '50px', [settings.badgePosition === 'top-left' ? 'left' : 'right']: '20px', zIndex: 1000 }}
    >
      <style>{FOCUS_CSS}</style>
      <SteamButton
        style={{ display: 'flex', minWidth: 'auto', padding: 0, border: 'none', background: 'none' }}
        onClick={handleClick}
      >
        <BadgeFace count={typeof count === 'string' && count ? count : 'Loading...'} settings={settings} />
      </SteamButton>
    </div>
  );
};

export default PlayerBadge;
