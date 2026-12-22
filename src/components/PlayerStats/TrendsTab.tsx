import { useState } from 'react';
import { Focusable, NavEntryPositionPreferences } from '@decky/ui';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartData, CustomTooltipProps } from './types';
import { ChoiceButton } from './ChoiceButton';
import { TIMEFRAMES, formatCompact, getTimeframe, getTickFormat } from './chart';

// One label per year, instead of repeating a year wherever a label fits
const getYearTicks = (start: number, end: number): number[] => {
  const ticks: number[] = [];
  for (let year = new Date(start).getUTCFullYear() + 1; ; year++) {
    const tick = Date.UTC(year, 0, 1);
    if (tick > end) return ticks;
    ticks.push(tick);
  }
};

interface TimeframeSelectorProps {
  days: number;
  onChange: (days: number) => void;
}

const TimeframeSelector = ({ days, onChange }: TimeframeSelectorProps) => (
  <Focusable
    flow-children="row"
    role="radiogroup"
    aria-label="Time range"
    navEntryPreferPosition={NavEntryPositionPreferences.PREFERRED_CHILD}
    style={{ display: 'flex', gap: '4px', padding: '4px', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.06)' }}
  >
    {TIMEFRAMES.map(timeframe => (
      <ChoiceButton
        key={timeframe.days}
        role="radio"
        label={timeframe.name}
        isSelected={timeframe.days === days}
        onSelect={() => onChange(timeframe.days)}
        getStyle={(isSelected, isFocused) => ({
          minWidth: '32px',
          padding: '4px 10px',
          borderRadius: '4px',
          fontSize: '13px',
          lineHeight: '18px',
          textAlign: 'center',
          fontWeight: isSelected ? 'bold' : 'normal',
          color: isFocused ? (isSelected ? '#15803d' : '#0e141b') : isSelected ? '#6cd66c' : '#B4C7DC',
          background: isFocused ? '#ffffff' : isSelected ? 'rgba(108, 214, 108, 0.15)' : 'transparent'
        })}
      >
        {timeframe.label}
      </ChoiceButton>
    ))}
  </Focusable>
);

interface TrendsTabProps {
  chartData: ChartData[];
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (!active || !payload?.[0] || label == null) return null;

  return (
    <div style={{ background: 'rgba(0, 0, 0, 0.9)', padding: '6px 10px', borderRadius: '4px', fontSize: '13px' }}>
      <div>{new Date(Number(label)).toLocaleString()}</div>
      <div style={{ color: '#6cd66c' }}>{payload[0].value.toLocaleString()} players</div>
    </div>
  );
};

export const TrendsTab = ({ chartData }: TrendsTabProps) => {
  const [days, setDays] = useState(30);

  if (!chartData.length) return <div>No player count history available.</div>;

  const latest = chartData[chartData.length - 1].timestamp;
  const data = getTimeframe(chartData, days);
  const first = data[0].timestamp;
  const tickFormat = getTickFormat(latest - first);
  const tickFormatter = new Intl.DateTimeFormat(undefined, tickFormat);
  const showsYearsOnly = tickFormat.year !== undefined && tickFormat.month === undefined;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '222px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <span style={{ fontWeight: 600, fontSize: '14px', whiteSpace: 'nowrap' }}>Player Count Trend</span>
        <TimeframeSelector days={days} onChange={setDays} />
      </div>
      {data.length === 1 ? (
        <div>{new Date(latest).toLocaleString()}: {data[0].players.toLocaleString()} players</div>
      ) : (
        <ResponsiveContainer width="100%" height="100%" minHeight={0} style={{ flex: 1 }}>
          <LineChart data={data}>
            <XAxis
              dataKey="timestamp"
              height={24}
              minTickGap={12}
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              ticks={showsYearsOnly ? getYearTicks(first, latest) : undefined}
              tickFormatter={value => tickFormatter.format(value)}
              tick={{ fontSize: 12 }}
              stroke="#B4C7DC"
            />
            <YAxis
              width={48}
              tickFormatter={formatCompact}
              tick={{ fontSize: 12 }}
              stroke="#B4C7DC"
            />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="players" stroke="#6cd66c" strokeWidth={1.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};
