import type { ReactNode } from 'react';
import { TONES } from './PopupParts';
import type { Tone } from './types';

const MUTED = '#b4c7dc';

interface StatRowProps {
  label: string;
  value: string;
  tone?: Tone;
  note?: string;
  noteTone?: Tone;
}

/**
 * Rows of figures in the Classic popup
 */
export const StatRows = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>{children}</div>
);

export const StatRow = ({ label, value, tone = 'none', note, noteTone = 'none' }: StatRowProps) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '38px',
      padding: '0 12px',
      borderRadius: '4px',
      background: 'rgba(255, 255, 255, 0.05)',
      fontSize: '15px',
      whiteSpace: 'nowrap'
    }}
  >
    <span>{label}</span>
    <span style={{ display: 'flex', alignItems: 'baseline', gap: '10px', fontWeight: 600 }}>
      {note && <span style={{ fontSize: '13px', fontWeight: 500, color: noteTone === 'none' ? MUTED : TONES[noteTone] }}>{note}</span>}
      <span style={{ color: TONES[tone] }}>{value}</span>
    </span>
  </div>
);
