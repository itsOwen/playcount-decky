import type { PlayerStats } from './types';
import { StatRow, StatRows } from './StatRow';
import { formatGrowth } from './utils';

export const AnalysisTab = ({ stats }: { stats: PlayerStats }) => {
  const times = [
    { label: 'Weekend Avg', name: 'Weekends', value: stats.weekendAvg },
    { label: 'Day Avg', name: 'Daytime', value: stats.dayAvg },
    { label: 'Night Avg', name: 'Nights', value: stats.nightAvg }
  ];
  // Needs at least two times of day to compare
  const known = times.filter(({ value }) => value !== null);
  const highest = Math.max(0, ...known.map(({ value }) => value ?? 0));
  const busiest = known.length > 1 && highest > 0 ? known.find(({ value }) => value === highest) : undefined;
  const month = formatGrowth(stats.monthOverMonthGrowth);

  return (
    <StatRows>
      {times.map(({ label, value }) => (
        <StatRow key={label} label={label} value={value === null ? 'N/A' : value.toLocaleString()} />
      ))}
      <StatRow label="Most Active" value={busiest?.name ?? 'N/A'} />
      <StatRow label="Month-over-Month" value={month.text} tone={month.tone} note="peaks" />
    </StatRows>
  );
};
