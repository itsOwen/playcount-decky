import { AnimatedCounter } from './AnimatedCounter';
import { getIconComponent } from '../utils/IconUtils';
import { createIconShadow } from '../utils/colors';
import { getBadgeLook } from '../utils/badge';
import type { Settings } from '../utils/Settings';
import { UI } from '../constants';

interface BadgeFaceProps {
  count: string;
  settings: Settings;
}

/**
 * The visible part of the library badge, also used for the preview in the settings
 */
export const BadgeFace = ({ count, settings }: BadgeFaceProps) => {
  const { badgeSize, libraryIconType, enableCountAnimation, hideLibraryOnlineText } = settings;
  const look = getBadgeLook(settings, count);
  const iconSize = UI.ICON_BASE_SIZE * badgeSize;
  const icon = getIconComponent(libraryIconType, look.iconColor, iconSize);

  const isLoading = count === 'Loading...';
  const isNumber = count !== 'Offline' && !isLoading;
  const isAnimated = enableCountAnimation && (isNumber || isLoading);

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${6 * badgeSize}px`,
        boxSizing: 'border-box',
        fontSize: `${UI.BADGE_BASE_SIZE * badgeSize}px`,
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        transition: 'background 0.2s ease, color 0.2s ease',
        ...look.box
      }}
    >
      <icon.component {...icon.props} style={{ flex: 'none', filter: createIconShadow(look.iconColor) }} />
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: `${4 * badgeSize}px` }}>
        {isAnimated ? <AnimatedCounter finalValue={count} isLoading={isLoading} /> : <span>{count}</span>}
        {(isNumber || isAnimated) && !hideLibraryOnlineText && <span style={{ color: look.labelColor }}>Online</span>}
      </span>
    </span>
  );
};
