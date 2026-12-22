import { useState, CSSProperties, ReactNode } from 'react';
import { Focusable } from '@decky/ui';
import { ChartData, ModalPage, PlayerStats, PopupProps, Tone } from './types';
import { buildChart, formatCompact, formatHour, formatMoment, formatTimes, getTimeframe } from './chart';
import { getMetrics, MetricId } from './insights';
import { formatGrowth, formatLastDate, getHourlyAverages, isCountRecent } from './utils';
import { HISTORY_MESSAGES } from './usePlayerHistory';
import { PopupFrame } from './PopupFrame';
import { ChoiceButton } from './ChoiceButton';
import { HighestDot, HourBars, LineChart, TimeframePicker, TimeLabels, TONES, TONES_ON_WHITE } from './PopupParts';

const BLUE = '#1a9fff';
const MUTED = '#b3bcc6';
const ROW = '#23282f';

const formatCount = (value: number | null) => (value === null ? 'N/A' : value.toLocaleString());

// Highlighted like the rest of Steam: white where the controller is
const getOptionStyle = (isSelected: boolean, isFocused: boolean) => ({
  borderRadius: '2px',
  color: isFocused ? '#171a21' : '#ffffff',
  background: isFocused ? '#ffffff' : isSelected ? '#3d4450' : 'transparent'
});

// Everything on a page is this far apart, or twice as far between different parts of it
const GAP = 8;

const Column = ({ gap = GAP, style, children }: { gap?: number; style?: CSSProperties; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: `${gap}px`, ...style }}>{children}</div>
);

interface RowProps {
  label: string;
  value: string;
  tone?: Tone;
  note?: string;
  noteTone?: Tone;
  height: number;
}

const Row = ({ label, value, tone = 'none', note, noteTone = 'none', height }: RowProps) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: `${height}px`,
      padding: '0 16px',
      borderRadius: '2px',
      background: ROW,
      fontSize: '16px',
      whiteSpace: 'nowrap'
    }}
  >
    <span>{label}</span>
    <span style={{ display: 'flex', alignItems: 'baseline', gap: '12px', fontSize: '18px', fontWeight: 600 }}>
      {note && <span style={{ fontSize: '14px', color: noteTone === 'none' ? MUTED : TONES[noteTone] }}>{note}</span>}
      <span style={{ color: TONES[tone] }}>{value}</span>
    </span>
  </div>
);

const StatsPage = ({ stats, chartData }: { stats: PlayerStats; chartData: ChartData[] }) => {
  const isRecent = isCountRecent(stats);
  const week = formatGrowth(stats.weekOverWeekGrowth);
  const month = formatGrowth(stats.monthOverMonthGrowth);
  const lastDay = buildChart(getTimeframe(chartData, 1));

  return (
    <Column gap={2 * GAP}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: '52px', fontWeight: 700, lineHeight: '56px' }}>{stats.currentPlayers.toLocaleString()}</div>
          <div style={{ fontSize: '14px', lineHeight: '20px', color: MUTED }}>
            {isRecent ? 'playing now' : `last count, ${formatLastDate(stats)}`}
          </div>
        </div>
        {lastDay && (
          <div style={{ width: '332px' }}>
            <div style={{ position: 'relative', height: '48px', marginBottom: '8px' }}>
              <LineChart chart={lastDay} color={BLUE} width={3} />
            </div>
            <div style={{ fontSize: '14px', lineHeight: '20px', textAlign: 'right', color: MUTED }}>
              {isRecent ? 'last 24 hours' : 'last recorded day'}
            </div>
          </div>
        )}
      </div>
      <Column>
        <Row height={54} label="24h peak" value={stats.peak24h.toLocaleString()} />
        <Row
          height={54}
          label="7-day average"
          value={stats.weekAverage.toLocaleString()}
          note={stats.weekOverWeekGrowth === null ? undefined : `${week.text} on last week`}
          noteTone={week.tone}
        />
        <Row
          height={54}
          label="30-day average"
          value={stats.monthAverage.toLocaleString()}
          note={stats.monthOverMonthGrowth === null ? undefined : `peaks ${month.text}`}
          noteTone={month.tone}
        />
        <Row height={54} label="All-time peak" value={stats.allTimePeak.toLocaleString()} note={stats.allTimePeakDate} />
      </Column>
    </Column>
  );
};

const TrendsPage = ({ chartData }: { chartData: ChartData[] }) => {
  const [days, setDays] = useState(30);
  const chart = buildChart(getTimeframe(chartData, days));

  return (
    <Column gap={2 * GAP}>
      <TimeframePicker
        days={days}
        onChange={setDays}
        style={{ gap: `${GAP}px` }}
        getStyle={(isSelected, isFocused) => ({
          flex: '1 1 0',
          ...getOptionStyle(isSelected, isFocused),
          ...(!isSelected && !isFocused && { background: ROW })
        })}
      />
      {chart ? (
        <Column gap={2 * GAP}>
          <Column style={{ marginLeft: '48px' }}>
            <div style={{ position: 'relative', height: '182px', marginTop: '6px' }}>
              <LineChart chart={chart} color={BLUE} hasGrid />
              <HighestDot chart={chart} />
              {chart.gridLines.map(({ value, y }) => (
                <span
                  key={value}
                  style={{ position: 'absolute', left: '-48px', top: `calc(${y}% - 10px)`, fontSize: '13px', lineHeight: '20px', color: MUTED }}
                >
                  {formatCompact(value)}
                </span>
              ))}
            </div>
            <TimeLabels labels={formatTimes(chart.times)} style={{ color: MUTED }} />
          </Column>
          <Row
            height={46}
            label="Highest"
            value={chart.highest.players.toLocaleString()}
            note={formatMoment(chart.highest.timestamp, chart.times[chart.times.length - 1] - chart.times[0])}
          />
        </Column>
      ) : (
        <div style={{ fontSize: '16px' }}>Not enough history to draw a chart for this time range.</div>
      )}
    </Column>
  );
};

const AnalysisPage = ({ stats, chartData }: { stats: PlayerStats; chartData: ChartData[] }) => {
  const month = formatGrowth(stats.monthOverMonthGrowth);

  return (
    <Column gap={2 * GAP}>
      <Column>
        <div style={{ fontSize: '16px', fontWeight: 600, lineHeight: '24px' }}>
          Average players by hour, {isCountRecent(stats) ? 'last 7 days' : 'last recorded week'}
        </div>
        <HourBars averages={getHourlyAverages(chartData)} color="#3a4655" highlight={BLUE} style={{ height: '142px' }} />
        <TimeLabels labels={[0, 6, 12, 18, 23].map(formatHour)} style={{ color: MUTED }} />
      </Column>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: `${GAP}px` }}>
        <Row height={54} label="Weekend" value={formatCount(stats.weekendAvg)} />
        <Row height={54} label="Day" value={formatCount(stats.dayAvg)} />
        <Row height={54} label="Night" value={formatCount(stats.nightAvg)} />
        <Row height={54} label="Month over month" value={month.text} tone={month.tone} note="peaks" />
      </div>
    </Column>
  );
};

const InsightsPage = ({ stats }: { stats: PlayerStats }) => {
  const [selected, setSelected] = useState<MetricId>('trendPrediction');
  const metrics = getMetrics(stats);
  const metric = metrics.find(({ id }) => id === selected) ?? metrics[0];

  return (
    <Column gap={2 * GAP}>
      <Focusable
        flow-children="column"
        role="radiogroup"
        aria-label="Insights"
        style={{ display: 'flex', flexDirection: 'column', gap: `${GAP}px` }}
      >
        {metrics.map(({ id, name, value, tone }) => (
          <ChoiceButton
            key={id}
            role="radio"
            isSelected={id === metric.id}
            onSelect={() => setSelected(id)}
            selectOnFocus
            getStyle={(isSelected, isFocused) => ({
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              height: '42px',
              padding: '0 16px',
              fontSize: '16px',
              ...getOptionStyle(isSelected, isFocused),
              ...(!isSelected && !isFocused && { background: ROW })
            })}
          >
            {isFocused => [
              <span key="name">{name}</span>,
              <span key="value" style={{ fontSize: '18px', fontWeight: 600, color: (isFocused ? TONES_ON_WHITE : TONES)[tone] }}>{value}</span>
            ]}
          </ChoiceButton>
        ))}
      </Focusable>
      <div>
        <div style={{ fontSize: '16px', fontWeight: 600, lineHeight: '24px' }}>{metric.summary}</div>
        <div style={{ marginTop: '4px', fontSize: '14px', lineHeight: '20px', color: MUTED }}>{metric.description}</div>
      </div>
    </Column>
  );
};

/**
 * Popup that looks like a part of Steam
 */
export const NativePopup = ({ appId, history, closeModal }: PopupProps) => {
  const renderPage = (page: ModalPage): ReactNode => {
    if (history.status !== 'ready') return <div style={{ fontSize: '16px' }}>{HISTORY_MESSAGES[history.status]}</div>;
    if (page === ModalPage.CHARTS) return <TrendsPage chartData={history.chartData} />;
    if (page === ModalPage.ANALYSIS) return <AnalysisPage stats={history.stats} chartData={history.chartData} />;
    if (page === ModalPage.INSIGHTS) return <InsightsPage stats={history.stats} />;
    return <StatsPage stats={history.stats} chartData={history.chartData} />;
  };

  return (
    <PopupFrame
      appId={appId}
      closeModal={closeModal}
      style={{ borderRadius: '4px', background: '#171a21' }}
      mutedColor={MUTED}
      getTabStyle={getOptionStyle}
    >
      {page => <div style={{ padding: '8px 24px 0' }}>{renderPage(page)}</div>}
    </PopupFrame>
  );
};
