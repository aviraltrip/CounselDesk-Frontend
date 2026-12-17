export const OUTCOME_LABELS: Record<string, string> = {
  ALLOTTED: 'Allotted',
  UPGRADED: 'Upgraded',
  RETAINED: 'Retained',
  UNALLOCATED: 'Unallocated',
  SKIPPED: 'Skipped',
};

export const REASON_LABELS: Record<string, string> = {
  SEAT_ALLOTTED: 'A seat matching your preferences and rank was allotted.',
  BETTER_SEAT_FOUND: 'A higher-preference seat became available and was upgraded.',
  UPGRADE_NOT_REQUESTED: 'Existing seat retained because upgrade was not requested.',
  NO_BETTER_SEAT: 'No higher-preference seat had vacancy; existing seat retained.',
  PREFERENCES_NOT_LOCKED: 'Preferences were not locked before the deadline.',
  NO_PREFERENCES: 'No preferences were submitted for this round.',
  NO_ELIGIBLE_SEAT_CODE: 'No eligible seat pool matched your category/eligibility.',
  NO_SEAT_AVAILABLE: 'All preferred seat pools were filled by higher-ranked candidates.',
  WITHDRAWN: 'Withdrawn from counselling.',
  WITHDRAWN_WITH_HOLDING: 'Withdrawn while holding a previous seat.',
};

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return DATE_FORMATTER.format(d);
}

export function formatOutcome(code: string): string {
  return OUTCOME_LABELS[code] ?? code;
}

export function formatReason(code: string | undefined): string {
  if (!code) return '—';
  return REASON_LABELS[code] ?? code;
}
