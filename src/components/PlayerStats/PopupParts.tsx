import { CSSProperties } from 'react';
import { Focusable, NavEntryPositionPreferences } from '@decky/ui';
import { ChartShape, TIMEFRAMES } from './chart';
import { ChoiceButton } from './ChoiceButton';
import type { Tone } from './types';

// Colors for figures on a dark background, and on the white of a focused option
export const TONES: Record<Tone, string> = { good: '#6cd66c', fair: '#f0b84a', bad: '#ff7468', none: '#ffffff' };
export const TONES_ON_WHITE: Record<Tone, string> = { good: '#1b7a2b', fair: '#8a5a00', bad: '#b3261e', none: '#171a21' };

interface LineProps {
  chart: ChartShape;
  color: string;
  width?: number;
  fill?: string;
  hasGrid?: boolean;
  style?: CSSProperties;
}

/**
 * Line chart that fills its container
 */
export const LineChart = ({ chart, color, width = 2.5, fill, hasGrid, style }: LineProps) => (
  <svg
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    aria-hidden="true"
    style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible', ...style }}
  >
    {fill && <path d={chart.area} fill={fill} />}
    {hasGrid && (
      <path
        d={chart.gridLines.map(({ y }) => `M0 ${y}H100`).join('')}
        stroke="#ffffff"
        strokeOpacity={0.14}
        vectorEffect="non-scaling-stroke"
      />
    )}
    <path d={chart.line} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const HighestDot = ({ chart }: { chart: ChartShape }) => (
  <div
    style={{
      position: 'absolute',
      left: `${chart.highest.x}%`,
      top: `${chart.highest.y}%`,
      width: '10px',
      height: '10px',
      margin: '-5px 0 0 -5px',
      borderRadius: '50%',
      background: '#ffffff'
    }}
  />
);

export const TimeLabels = ({ labels, style }: { labels: string[]; style: CSSProperties }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', lineHeight: '18px', whiteSpace: 'nowrap', ...style }}>
    {labels.map((label, i) => <span key={i}>{label}</span>)}
  </div>
);

interface HourBarsProps {
  averages: Array<number | null>;
  color: string;
  highlight: string;
  style: CSSProperties;
}

/**
 * Average players for each hour of the day, with the busiest hour highlighted
 */
export const HourBars = ({ averages, color, highlight, style }: HourBarsProps) => {
  const highest = Math.max(0, ...averages.map(value => value ?? 0));
  const busiest = highest > 0 ? averages.indexOf(highest) : -1;

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', ...style }}>
      {averages.map((value, hour) => (
        <div
          key={hour}
          style={{
            flex: '1 1 0',
            height: highest > 0 ? `${((value ?? 0) / highest) * 100}%` : 0,
            background: hour === busiest ? highlight : color
          }}
        />
      ))}
    </div>
  );
};

interface TimeframePickerProps {
  days: number;
  onChange: (days: number) => void;
  style: CSSProperties;
  getStyle: (isSelected: boolean, isFocused: boolean) => CSSProperties;
}

export const TimeframePicker = ({ days, onChange, style, getStyle }: TimeframePickerProps) => (
  <Focusable
    flow-children="row"
    role="radiogroup"
    aria-label="Time range"
    navEntryPreferPosition={NavEntryPositionPreferences.PREFERRED_CHILD}
    style={{ display: 'flex', ...style }}
  >
    {TIMEFRAMES.map(timeframe => (
      <ChoiceButton
        key={timeframe.days}
        role="radio"
        label={timeframe.name}
        isSelected={timeframe.days === days}
        onSelect={() => onChange(timeframe.days)}
        getStyle={(isSelected, isFocused) => ({
          textAlign: 'center',
          fontSize: '15px',
          fontWeight: 600,
          lineHeight: '40px',
          ...getStyle(isSelected, isFocused)
        })}
      >
        {timeframe.label}
      </ChoiceButton>
    ))}
  </Focusable>
);
