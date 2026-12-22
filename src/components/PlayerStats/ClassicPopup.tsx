import { useState, ReactNode } from 'react';
import { DialogButton, Tabs } from '@decky/ui';
import { ModalPage, PopupProps } from './types';
import { StatsTab } from './StatsTab';
import { TrendsTab } from './TrendsTab';
import { AnalysisTab } from './AnalysisTab';
import { InsightsTab } from './InsightsTab';
import { HISTORY_MESSAGES } from './usePlayerHistory';
import { PopupWindow } from './PopupWindow';

const TABS = [
  { id: ModalPage.STATS, title: 'Stats' },
  { id: ModalPage.CHARTS, title: 'Trends' },
  { id: ModalPage.ANALYSIS, title: 'Analysis' },
  { id: ModalPage.INSIGHTS, title: 'Insights' }
];

// The popup has its own margins, so only keep the space for the tab bar, which lies on top of the content
const TABS_CSS = `
.playcount-tabs [role="tabpanel"] { padding: 60px 0 0 !important; }
.playcount-tabs [role="tabpanel"] > div { padding: 0 !important; }
`;

export const ClassicPopup = ({ history, closeModal }: PopupProps) => {
  const [currentPage, setCurrentPage] = useState<ModalPage>(ModalPage.STATS);

  const renderTab = (page: ModalPage): ReactNode => {
    // Without data, say so in every tab instead of showing zeros as if they were real
    if (history.status !== 'ready') return <div style={{ fontSize: '14px' }}>{HISTORY_MESSAGES[history.status]}</div>;
    if (page === ModalPage.CHARTS) return <TrendsTab chartData={history.chartData} />;
    if (page === ModalPage.ANALYSIS) return <AnalysisTab stats={history.stats} />;
    if (page === ModalPage.INSIGHTS) return <InsightsTab stats={history.stats} />;
    return <StatsTab stats={history.stats} />;
  };

  return (
    <PopupWindow
      closeModal={closeModal}
      style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '20px 24px 24px', background: '#0e141b', border: '1px solid #23262e' }}
    >
      <style>{TABS_CSS}</style>
      <div style={{ fontSize: '20px', fontWeight: 700, lineHeight: '28px' }}>PlayCount Stats</div>
      <div className="playcount-tabs" style={{ position: 'relative', flex: '1 1 0', minHeight: 0 }}>
        <Tabs
          activeTab={currentPage}
          onShowTab={(tab: string) => setCurrentPage(tab as ModalPage)}
          tabs={TABS.map(({ id, title }) => ({ id, title, content: renderTab(id) }))}
        />
      </div>
      <DialogButton onClick={closeModal} style={{ flex: 'none', height: '40px', minHeight: 0, padding: 0 }}>Close</DialogButton>
    </PopupWindow>
  );
};
