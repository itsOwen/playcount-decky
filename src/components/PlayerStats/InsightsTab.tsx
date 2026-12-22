import type { PlayerStats } from './types';
import { getMetrics } from './insights';
import { StatRow, StatRows } from './StatRow';

export const InsightsTab = ({ stats }: { stats: PlayerStats }) => (
  <StatRows>
    {getMetrics(stats).map(({ id, name, value, tone, summary }) => (
      <StatRow key={id} label={name} value={value} tone={tone} note={summary} />
    ))}
  </StatRows>
);
