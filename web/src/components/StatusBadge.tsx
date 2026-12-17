import React from 'react';

type Tone = 'neutral' | 'info' | 'ok' | 'warn' | 'bad';

const STATUS_TONE: Record<string, Tone> = {
  // E1 round lifecycle
  DRAFT: 'neutral',
  OPEN: 'info',
  LOCKED: 'warn',
  PROCESSING: 'info',
  COMPLETED: 'ok',
  PUBLISHED: 'ok',
  // E2 states
  NOT_STARTED: 'neutral',
  RUNNING: 'info',
  FAILED: 'bad',
  CANCELLED: 'warn',
  // Verification & outcomes
  PENDING: 'warn',
  VERIFIED: 'ok',
  REJECTED: 'bad',
  ALLOTTED: 'ok',
  UPGRADED: 'ok',
  RETAINED: 'info',
  UNALLOCATED: 'warn',
  SKIPPED: 'neutral',
};

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-mist-50 text-ink-2 border-rule',
  info: 'bg-cornflower-50 text-cornflower-ink border-cornflower/40',
  ok: 'bg-ok-50 text-ok border-ok/30',
  warn: 'bg-warn-50 text-warn border-warn/30',
  bad: 'bg-bad-50 text-bad border-bad/30',
};

export const StatusBadge: React.FC<{
  status: string;
  label?: string;
  className?: string;
}> = ({ status, label, className = '' }) => {
  const tone = STATUS_TONE[status] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {label ?? status.replaceAll('_', ' ')}
    </span>
  );
};
