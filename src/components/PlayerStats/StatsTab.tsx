import type { PlayerStats } from './types';
import { StatRow, StatRows } from './StatRow';
import { formatGrowth, formatLastDate, isCountRecent } from './utils';

export const StatsTab = ({ stats }: { stats: PlayerStats }) => {
  const isRecent = isCountRecent(stats);
  const lastDate = formatLastDate(stats);
  const week = formatGrowth(stats.weekOverWeekGrowth);
  const month = formatGrowth(stats.monthOverMonthGrowth);

  return (
    <StatRows>
      <StatRow label={isRecent ? 'Current' : `Last count (${lastDate})`} value={stats.currentPlayers.toLocaleString()} />
      <StatRow label={isRecent ? '24h Peak' : `24h Peak (until ${lastDate})`} value={stats.peak24h.toLocaleString()} />
      <StatRow
        label="7-Day Avg"
        value={stats.weekAverage.toLocaleString()}
        note={stats.weekOverWeekGrowth === null ? undefined : week.text}
        noteTone={week.tone}
      />
      <StatRow
        label="30-Day Avg"
        value={stats.monthAverage.toLocaleString()}
        note={stats.monthOverMonthGrowth === null ? undefined : `peaks ${month.text}`}
        noteTone={month.tone}
      />
      <StatRow label="All-Time Peak" value={stats.allTimePeak.toLocaleString()} note={stats.allTimePeakDate} />
    </StatRows>
  );
};
