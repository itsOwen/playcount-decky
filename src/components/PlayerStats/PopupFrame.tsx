import { useEffect, useRef, useState, CSSProperties, ReactNode } from 'react';
import { Focusable, GamepadButton, NavEntryPositionPreferences } from '@decky/ui';
import { FaTimes } from 'react-icons/fa';
import { ModalPage } from './types';
import { ChoiceButton } from './ChoiceButton';
import { PopupWindow } from './PopupWindow';

const PAGES = [
  { id: ModalPage.STATS, title: 'Stats' },
  { id: ModalPage.CHARTS, title: 'Trends' },
  { id: ModalPage.ANALYSIS, title: 'Analysis' },
  { id: ModalPage.INSIGHTS, title: 'Insights' }
];

const getGameName = (appId: string): string => {
  try {
    return (window as any).appStore?.GetAppOverviewByAppID(Number(appId))?.display_name ?? '';
  } catch {
    return '';
  }
};

interface PopupFrameProps {
  appId: string;
  closeModal: () => void;
  style: CSSProperties;
  mutedColor: string;
  getTabStyle: (isSelected: boolean, isFocused: boolean) => CSSProperties;
  children: (page: ModalPage) => ReactNode;
}

/**
 * Frame shared by the popup styles: game name, tabs, close button and controller buttons
 */
export const PopupFrame = ({ appId, closeModal, style, mutedColor, getTabStyle, children }: PopupFrameProps) => {
  const [page, setPage] = useState(ModalPage.STATS);
  const tabListRef = useRef<HTMLDivElement>(null);

  // Take the controller's focus along when L1 or R1 changes the tab while a tab has it
  useEffect(() => {
    const tabList = tabListRef.current;
    if (tabList?.querySelector('.gpfocus')) tabList.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }, [page]);

  const showNextPage = (step: number) =>
    setPage(current => {
      const index = PAGES.findIndex(({ id }) => id === current);
      return PAGES[(index + step + PAGES.length) % PAGES.length].id;
    });

  const bumper = (label: string, name: string, step: number) => (
    <div
      aria-label={name}
      onClick={() => showNextPage(step)}
      style={{ padding: '12px 10px', fontSize: '13px', fontWeight: 700, lineHeight: '20px', color: mutedColor, cursor: 'pointer' }}
    >
      {label}
    </div>
  );

  return (
    <PopupWindow
      closeModal={closeModal}
      style={style}
      onButtonDown={event => {
        if (event.detail.button === GamepadButton.BUMPER_LEFT) showNextPage(-1);
        if (event.detail.button === GamepadButton.BUMPER_RIGHT) showNextPage(1);
      }}
    >
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', height: '64px', padding: '0 10px 0 24px' }}>
        <div style={{ flex: '1 1 0', minWidth: 0, marginRight: '16px', fontSize: '18px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {getGameName(appId)}
        </div>
        {bumper('L1', 'Previous tab', -1)}
        <Focusable
          ref={tabListRef}
          role="tablist"
          flow-children="row"
          navEntryPreferPosition={NavEntryPositionPreferences.PREFERRED_CHILD}
          style={{ display: 'flex', gap: '4px' }}
        >
          {PAGES.map(({ id, title }) => (
            <ChoiceButton
              key={id}
              role="tab"
              isSelected={id === page}
              onSelect={() => setPage(id)}
              getStyle={(isSelected, isFocused) => ({
                padding: '0 14px',
                fontSize: '15px',
                fontWeight: 600,
                lineHeight: '40px',
                ...getTabStyle(isSelected, isFocused)
              })}
            >
              {title}
            </ChoiceButton>
          ))}
        </Focusable>
        {bumper('R1', 'Next tab', 1)}
        <div
          role="button"
          aria-label="Close"
          onClick={closeModal}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', marginLeft: '8px', cursor: 'pointer' }}
        >
          <FaTimes size={16} />
        </div>
      </div>
      {children(page)}
    </PopupWindow>
  );
};
