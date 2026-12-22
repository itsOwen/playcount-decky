import { useState } from 'react';
import { Dropdown } from '@decky/ui';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartData, CustomTooltipProps } from './types';

const timeframes = [
  { data: 1, label: '24 hours' },
  { data: 7, label: '7 days' },
  { data: 30, label: '30 days' },
  { data: 0, label: 'All time' }
];

const dayMs = 24 * 60 * 60 * 1000;

const getTickFormat = (span: number): Intl.DateTimeFormatOptions => {
  if (span <= dayMs) return { hour: '2-digit', minute: '2-digit' };
  if (span <= 7 * dayMs) return { weekday: 'short', hour: 'numeric' };
  if (span <= 180 * dayMs) return { month: 'short', day: 'numeric' };
  if (span <= 3 * 365 * dayMs) return { month: 'short', year: 'numeric' };
  return { year: 'numeric' };
};

interface TrendsTabProps {
  chartData: ChartData[];
  isLoading: boolean;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (!active || !payload?.[0] || label == null) return null;

  return (
    <div style={{ background: 'rgba(0, 0, 0, 0.9)', padding: '4px 8px', borderRadius: '4px', fontSize: '11px' }}>
      <div>{new Date(Number(label)).toLocaleString()}</div>
      <div style={{ color: '#4DFF4D' }}>{payload[0].value.toLocaleString()} players</div>
    </div>
  );
};

export const TrendsTab = ({ chartData, isLoading }: TrendsTabProps) => {
  const [days, setDays] = useState(30);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '12px' }}>
        Loading...
      </div>
    );
  }

  if (!chartData.length) return <div>No player count history available.</div>;

  const latest = chartData[chartData.length - 1].timestamp;
  const cutoff = latest - days * dayMs;
  const data = days === 0 ? chartData : chartData.filter(point => point.timestamp > cutoff);
  const ticks = new Intl.DateTimeFormat(undefined, getTickFormat(latest - data[0].timestamp));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '188px', padding: '0 4px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ whiteSpace: 'nowrap' }}>Player Count Trend</span>
        <div style={{ width: '140px' }}>
          <Dropdown
            menuLabel="Player Count Trend"
            focusable
            rgOptions={timeframes}
            selectedOption={days}
            onChange={option => setDays(option.data)}
          />
        </div>
      </div>
      {data.length === 1 ? (
        <div>{new Date(latest).toLocaleString()}: {data[0].players.toLocaleString()} players</div>
      ) : (
        <ResponsiveContainer width="100%" height="100%" minHeight={0} style={{ flex: 1 }}>
          <LineChart data={data}>
            <XAxis
              dataKey="timestamp"
              height={22}
              minTickGap={12}
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={value => ticks.format(value)}
              tick={{ fontSize: 10 }}
              stroke="#B4C7DC"
            />
            <YAxis
              tickFormatter={value => value.toLocaleString()}
              tick={{ fontSize: 10 }}
              stroke="#B4C7DC"
            />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="players" stroke="#4DFF4D" strokeWidth={1.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};