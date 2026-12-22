import { useLayoutEffect, useRef, useState, CSSProperties, ReactNode } from 'react';
import { Focusable, GamepadEvent, ModalRoot } from '@decky/ui';
import { getPopupScale, POPUP_SIZE } from './utils';

// Space kept free around the popup
const MARGIN = 8;

// Replaces the box and padding of Steam's own dialogs with the ones of the popup
const WINDOW_CSS = `
.playcount-popup-area { padding: ${MARGIN}px !important; }
.playcount-popup.DialogContent { padding: 0 !important; border: 0 !important; background: none !important; width: max-content !important; min-width: 0 !important; max-width: none !important; }
.playcount-popup .DialogContent_InnerWidth { width: auto !important; max-width: none !important; }
`;

interface PopupWindowProps {
  closeModal: () => void;
  onButtonDown?: (event: GamepadEvent) => void;
  style: CSSProperties;
  children: ReactNode;
}

/**
 * Window of every popup style. It has the same size on all screens and only shrinks, as a whole, when a screen is too
 * small for it.
 */
export const PopupWindow = ({ closeModal, onButtonDown, style, children }: PopupWindowProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const area = ref.current?.closest('.playcount-popup-area');
    // Steam shows the popup in another window than the one the plugin runs in
    const view = ref.current?.ownerDocument.defaultView;
    if (!area || !view) return;

    const fit = () => setScale(getPopupScale(area.clientWidth - 2 * MARGIN, area.clientHeight - 2 * MARGIN));
    fit();
    view.addEventListener('resize', fit);
    return () => view.removeEventListener('resize', fit);
  }, []);

  return (
    <ModalRoot
      onCancel={closeModal}
      bHideCloseIcon
      bAllowFullSize
      className="playcount-popup"
      modalClassName="playcount-popup-area"
    >
      <style>{WINDOW_CSS}</style>
      <Focusable
        ref={ref}
        onButtonDown={onButtonDown}
        style={{
          position: 'relative',
          boxSizing: 'border-box',
          width: `${POPUP_SIZE.width}px`,
          height: `${POPUP_SIZE.height}px`,
          zoom: scale,
          overflow: 'hidden',
          color: '#ffffff',
          textAlign: 'left',
          boxShadow: '0 16px 48px rgba(0, 0, 0, 0.6)',
          ...style
        }}
      >
        {children}
      </Focusable>
    </ModalRoot>
  );
};
