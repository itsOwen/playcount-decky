import { useState, ReactNode } from 'react';
import { Focusable, NavEntryPositionPreferences } from '@decky/ui';
import { ChartData, ModalPage, PlayerStats, PopupProps, Tone } from './types';
import { buildChart, formatCompact, formatHour, formatMoment, formatTimes, getTimeframe } from './chart';
import { getMetrics, MetricId } from './insights';
import { formatGrowth, formatLastDate, getHourlyAverages, isCountRecent } from './utils';
import { HISTORY_MESSAGES } from './usePlayerHistory';
import { PopupFrame } from './PopupFrame';
import { ChoiceButton } from './ChoiceButton';
import { HighestDot, HourBars, LineChart, TimeframePicker, TimeLabels, TONES_ON_WHITE } from './PopupParts';

const MINT = '#8dffa8';
const DARK = '#0e2a20';
const GROUND = '#1c4a40';
const ON_GROUND = '#b9d8cc';
const MUTED = '#c9d7dd';
const SKYLINE_TONES: Record<Tone, string> = { good: MINT, fair: '#ffd98a', bad: '#ffab9f', none: '#ffffff' };

// Everything above the ground belongs to the chart, everything on it to the figures
const GROUND_TOP = 304;

const getOptionStyle = (isSelected: boolean, isFocused: boolean) => ({
  borderRadius: '20px',
  color: isFocused || isSelected ? DARK : '#d5e0e5',
  background: isFocused ? '#ffffff' : isSelected ? MINT : 'transparent'
});

const Ground = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: `${GROUND_TOP}px`,
      bottom: 0,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      boxSizing: 'border-box',
      padding: '8px 24px 24px',
      background: GROUND
    }}
  >
    {children}
  </div>
);

// Area above the ground, starting `top` pixels from the top of the popup
const Sky = ({ top, children }: { top: number; children: ReactNode }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: `${top}px`, height: `${GROUND_TOP - top}px` }}>{children}</div>
);

const Figures = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '24px', marginTop: 'auto' }}>{children}</div>
);

interface FigureProps {
  label: string;
  value: string;
  tone?: Tone;
  note?: string;
  noteTone?: Tone;
  // Length of a bar under the value, from 0 to 1
  share?: number;
}

const Figure = ({ label, value, tone = 'none', note, noteTone = 'none', share }: FigureProps) => (
  <div style={{ whiteSpace: 'nowrap' }}>
    <div style={{ fontSize: '13px', lineHeight: '18px', color: ON_GROUND }}>{label}</div>
    <div style={{ fontSize: '24px', fontWeight: 700, lineHeight: '30px', color: SKYLINE_TONES[tone] }}>{value}</div>
    {note && <div style={{ fontSize: '13px', fontWeight: 600, lineHeight: '18px', color: noteTone === 'none' ? ON_GROUND : SKYLINE_TONES[noteTone] }}>{note}</div>}
    {share !== undefined && (
      <div style={{ height: '6px', margin: '6px 0', borderRadius: '3px', background: '#123229' }}>
        <div style={{ width: `${share * 100}%`, height: '100%', borderRadius: '3px', background: share === 1 ? MINT : '#5fc79c' }} />
      </div>
    )}
  </div>
);

const StatsPage = ({ stats, chartData }: { stats: PlayerStats; chartData: ChartData[] }) => {
  const isRecent = isCountRecent(stats);
  const week = formatGrowth(stats.weekOverWeekGrowth);
  const month = formatGrowth(stats.monthOverMonthGrowth);
  const lastDay = buildChart(getTimeframe(chartData, 1));
  const share = stats.peak24h > 0 ? `, ${Math.round((stats.currentPlayers / stats.peak24h) * 100)}% of the 24h peak` : '';

  return (
    <div>
      {lastDay && <Sky top={204}><LineChart chart={lastDay} color={MINT} width={3} fill={GROUND} /></Sky>}
      <div style={{ position: 'absolute', left: '24px', top: '72px' }}>
        <div style={{ fontSize: '92px', fontWeight: 800, lineHeight: '94px', letterSpacing: '-3px' }}>{stats.currentPlayers.toLocaleString()}</div>
        <div style={{ fontSize: '16px', lineHeight: '22px', color: MUTED }}>
          {isRecent ? `playing right now${share}` : `last count, ${formatLastDate(stats)}`}
        </div>
      </div>
      <Ground>
        <Figures>
          <Figure label="24h peak" value={stats.peak24h.toLocaleString()} />
          <Figure
            label="7-day average"
            value={stats.weekAverage.toLocaleString()}
            note={stats.weekOverWeekGrowth === null ? undefined : `${week.text} on last week`}
            noteTone={week.tone}
          />
          <Figure
            label="30-day average"
            value={stats.monthAverage.toLocaleString()}
            note={stats.monthOverMonthGrowth === null ? undefined : `Peaks ${month.text}`}
            noteTone={month.tone}
          />
          <Figure label="All-time peak" value={stats.allTimePeak.toLocaleString()} note={stats.allTimePeakDate} />
        </Figures>
      </Ground>
    </div>
  );
};

const TrendsPage = ({ chartData }: { chartData: ChartData[] }) => {
  const [days, setDays] = useState(30);
  const chart = buildChart(getTimeframe(chartData, days));

  return (
    <div>
      {chart && (
        <Sky top={152}>
          <LineChart chart={chart} color={MINT} fill={GROUND} hasGrid />
          <HighestDot chart={chart} />
          {chart.gridLines.map(({ value, y }) => (
            <span
              key={value}
              style={{ position: 'absolute', left: '24px', top: `calc(${y}% - 10px)`, padding: '0 8px', borderRadius: '10px', background: '#0f1920', fontSize: '13px', lineHeight: '20px' }}
            >
              {formatCompact(value)}
            </span>
          ))}
          <span
            style={{ position: 'absolute', left: `clamp(70px, ${chart.highest.x}%, calc(100% - 70px))`, top: '-30px', transform: 'translateX(-50%)', fontSize: '14px', fontWeight: 700, lineHeight: '20px' }}
          >
            {chart.highest.players.toLocaleString()}
          </span>
        </Sky>
      )}
      <div style={{ position: 'absolute', left: '24px', right: '24px', top: '72px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '20px', fontWeight: 700 }}>Players over time</span>
        <TimeframePicker
          days={days}
          onChange={setDays}
          style={{ borderRadius: '20px', background: '#0f1920' }}
          getStyle={(isSelected, isFocused) => ({ minWidth: '54px', ...getOptionStyle(isSelected, isFocused) })}
        />
      </div>
      <Ground>
        {chart ? (
          <>
            <TimeLabels labels={formatTimes(chart.times)} style={{ color: ON_GROUND }} />
            <Figures>
              <Figure label="Highest" value={chart.highest.players.toLocaleString()} />
              <Figure label="When" value={formatMoment(chart.highest.timestamp, chart.times[chart.times.length - 1] - chart.times[0])} />
            </Figures>
          </>
        ) : (
          <div style={{ fontSize: '16px' }}>Not enough history to draw a chart for this time range.</div>
        )}
      </Ground>
    </div>
  );
};

const AnalysisPage = ({ stats, chartData }: { stats: PlayerStats; chartData: ChartData[] }) => {
  const averages = getHourlyAverages(chartData);
  const busiest = Math.max(0, ...averages.map(value => value ?? 0));
  const month = formatGrowth(stats.monthOverMonthGrowth);
  const highest = Math.max(stats.weekendAvg ?? 0, stats.dayAvg ?? 0, stats.nightAvg ?? 0);
  const renderAverage = (label: string, value: number | null) => (
    <Figure
      label={label}
      value={value === null ? 'N/A' : value.toLocaleString()}
      share={value !== null && highest > 0 ? value / highest : undefined}
    />
  );

  return (
    <div>
      <Sky top={152}>
        <HourBars averages={averages} color="#2f7362" highlight={MINT} style={{ height: '100%', padding: '0 2px' }} />
      </Sky>
      <div style={{ position: 'absolute', left: '24px', top: '72px' }}>
        <div style={{ fontSize: '34px', fontWeight: 800, lineHeight: '40px' }}>
          {busiest > 0 ? `Busiest at ${formatHour(averages.indexOf(busiest))}` : 'No players lately'}
        </div>
        <div style={{ fontSize: '15px', lineHeight: '20px', color: MUTED }}>
          Average players by hour, {isCountRecent(stats) ? 'last 7 days' : 'last recorded week'}
        </div>
      </div>
      <Ground>
        <TimeLabels labels={[0, 6, 12, 18, 23].map(formatHour)} style={{ color: ON_GROUND }} />
        <Figures>
          {renderAverage('Weekend', stats.weekendAvg)}
          {renderAverage('Day', stats.dayAvg)}
          {renderAverage('Night', stats.nightAvg)}
          <Figure label="Month over month" value={month.text} tone={month.tone} note="In daily peaks" />
        </Figures>
      </Ground>
    </div>
  );
};

const InsightsPage = ({ stats, chartData }: { stats: PlayerStats; chartData: ChartData[] }) => {
  const [selected, setSelected] = useState<MetricId>('trendPrediction');
  const metrics = getMetrics(stats);
  const metric = metrics.find(({ id }) => id === selected) ?? metrics[0];
  const lastMonth = buildChart(getTimeframe(chartData, 30));

  return (
    <div>
      {lastMonth && <Sky top={208}><LineChart chart={lastMonth} color="#4f9c84" width={2} fill={GROUND} /></Sky>}
      <div style={{ position: 'absolute', left: '24px', right: '24px', top: '72px', display: 'flex', gap: '24px' }}>
        <div style={{ flex: '0 0 290px' }}>
          <div style={{ fontSize: '60px', fontWeight: 800, lineHeight: '66px', letterSpacing: '-2px', color: SKYLINE_TONES[metric.tone] }}>{metric.value}</div>
          <div style={{ marginTop: '4px', fontSize: '16px', fontWeight: 600, lineHeight: '22px' }}>{metric.summary}</div>
        </div>
        <div style={{ paddingTop: '10px', fontSize: '15px', lineHeight: '20px', color: MUTED }}>{metric.description}</div>
      </div>
      <Ground>
        <Focusable
          flow-children="row"
          role="radiogroup"
          aria-label="Insights"
          navEntryPreferPosition={NavEntryPositionPreferences.PREFERRED_CHILD}
          style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}
        >
          {metrics.map(({ id, name, value, tone }) => (
            <ChoiceButton
              key={id}
              role="radio"
              isSelected={id === metric.id}
              onSelect={() => setSelected(id)}
              selectOnFocus
              getStyle={(isSelected, isFocused) => ({
                flex: '1 1 0',
                minWidth: 0,
                padding: '12px 10px',
                whiteSpace: 'nowrap',
                ...getOptionStyle(isSelected, isFocused),
                borderRadius: '12px',
                ...(!isSelected && !isFocused && { color: '#eaf6f0', background: '#163c34' })
              })}
            >
              {isFocused => [
                <div key="name" style={{ fontSize: '13px', lineHeight: '18px' }}>{name}</div>,
                <div
                  key="value"
                  // The selected option is mint itself, so its value stays dark
                  style={{ fontSize: '22px', fontWeight: 700, lineHeight: '30px', color: isFocused ? TONES_ON_WHITE[tone] : id === metric.id ? DARK : SKYLINE_TONES[tone] }}
                >
                  {value}
                </div>
              ]}
            </ChoiceButton>
          ))}
        </Focusable>
      </Ground>
    </div>
  );
};

/**
 * Popup where the player chart is the scenery behind the figures
 */
export const SkylinePopup = ({ appId, history, closeModal }: PopupProps) => {
  const renderPage = (page: ModalPage): ReactNode => {
    if (history.status !== 'ready') return <div style={{ padding: '8px 24px', fontSize: '16px' }}>{HISTORY_MESSAGES[history.status]}</div>;
    if (page === ModalPage.CHARTS) return <TrendsPage chartData={history.chartData} />;
    if (page === ModalPage.ANALYSIS) return <AnalysisPage stats={history.stats} chartData={history.chartData} />;
    if (page === ModalPage.INSIGHTS) return <InsightsPage stats={history.stats} chartData={history.chartData} />;
    return <StatsPage stats={history.stats} chartData={history.chartData} />;
  };

  return (
    <PopupFrame
      appId={appId}
      closeModal={closeModal}
      style={{ borderRadius: '18px', background: '#17242e' }}
      mutedColor="#aebfc8"
      getTabStyle={getOptionStyle}
    >
      {renderPage}
    </PopupFrame>
  );
};
