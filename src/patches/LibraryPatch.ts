/**
 * Library page patch - injects player count badge into game library
 */

import {
  afterPatch,
  findInReactTree,
  appDetailsClasses,
  createReactTreePatcher,
} from '@decky/ui';
import { routerHook } from '@decky/api';
import { PlayerBadge } from '../components/PlayerBadge';
import { usePlayerCount } from '../hooks/usePlayerCount';
import { useSettingsValue } from '../hooks/useSettings';

interface PlayerCountWrapperProps {
  appId: string;
}

/**
 * Wrapper component that fetches and displays player count
 */
const PlayerCountWrapper = ({ appId }: PlayerCountWrapperProps) => {
  const { showLibraryCount } = useSettingsValue();
  const playerCount = usePlayerCount(appId, showLibraryCount);

  // Nothing to show for non-Steam games and other apps without a player count
  if (playerCount.status === 'no-data') return null;

  return window.SP_REACT.createElement(PlayerBadge, {
    count:
      playerCount.status === 'ready' ? playerCount.formatted
      : playerCount.status === 'offline' ? 'Offline'
      : 'Loading...',
    appId,
  });
};

// Component name for filtering
PlayerCountWrapper.displayName = 'PlayerCountWrapper';

/**
 * Extract app ID from library URL
 */
const extractLibraryAppId = (): string | null => {
  const match = window.location.pathname.match(/\/library\/app\/([\d]+)/);
  return match ? match[1] : null;
};

/**
 * Patch the library page to inject player count badge
 * @returns Cleanup function
 */
export function patchLibrary(): () => void {
  let patchHandler: ReturnType<typeof createReactTreePatcher> | null = null;

  const patchFn = (tree: unknown) => {
    const routeProps = findInReactTree(
      tree,
      (x: any) => !!x?.renderFunc
    );

    if (routeProps) {
      patchHandler = createReactTreePatcher(
        [
          (tree: unknown) =>
            findInReactTree(
              tree,
              (x: any) =>
                !!(x?.props?.children?.props?.overview)
            )?.props?.children,
        ],
        (args: unknown[], ret?: unknown) => {
          try {
            const container = findInReactTree(
              ret,
              (x: Record<string, unknown>) =>
                Array.isArray((x?.props as Record<string, unknown>)?.children) &&
                ((x?.props as Record<string, unknown>)?.className as string)?.includes(
                  appDetailsClasses.InnerContainer
                )
            ) as { props: { children: Array<{ type?: { name?: string; displayName?: string } }> } } | null;

            if (typeof container !== 'object' || !container) {
              return ret;
            }

            // The address can still be the one of the previous page
            const overview = (args?.[0] as { overview?: { appid?: number } } | undefined)?.overview;
            const appId = overview?.appid ? String(overview.appid) : extractLibraryAppId();

            if (appId) {
              if (container.props.children) {
                // Remove any existing PlayerCountWrapper components first
                container.props.children = container.props.children.filter(
                  (child) =>
                    !child?.type?.name?.includes('PlayerCountWrapper') &&
                    !child?.type?.displayName?.includes('PlayerCountWrapper')
                );

                // Add the new PlayerCountWrapper
                container.props.children.splice(
                  1,
                  0,
                  window.SP_REACT.createElement(PlayerCountWrapper, {
                    key: 'player-count',
                    appId,
                  })
                );
              }
            }
          } catch (error) {
            console.error('[PlayCount] Error in library patch:', error);
          }
          return ret;
        }
      );

      afterPatch(routeProps, 'renderFunc', patchHandler);
    }
    return tree;
  };

  // Add the patch
  const unpatch = routerHook.addPatch('/library/app/:appid', patchFn);

  // Return cleanup function
  return () => {
    if (unpatch) {
      routerHook.removePatch('/library/app/:appid', unpatch);
    }
  };
}
