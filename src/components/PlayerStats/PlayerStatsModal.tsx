import { useSettingsValue } from '../../hooks/useSettings';
import { usePlayerHistory } from './usePlayerHistory';
import { ClassicPopup } from './ClassicPopup';
import { NativePopup } from './NativePopup';
import { SkylinePopup } from './SkylinePopup';
import type { PopupProps } from './types';

interface PlayerStatsModalProps {
  appId: string;
  closeModal: () => void;
}

const POPUPS: Record<string, (props: PopupProps) => JSX.Element> = {
  native: NativePopup,
  skyline: SkylinePopup,
  classic: ClassicPopup
};

/**
 * Player statistics popup in the style chosen in the settings
 */
export const PlayerStatsModal = ({ appId, closeModal }: PlayerStatsModalProps) => {
  const { popupStyle } = useSettingsValue();
  const history = usePlayerHistory(appId);
  const Popup = POPUPS[popupStyle] ?? NativePopup;

  return <Popup appId={appId} history={history} closeModal={closeModal} />;
};
