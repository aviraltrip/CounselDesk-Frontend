export const ERROR_CODE_UX: Record<string, { title: string; message: string }> = {
  ROUND_BUSY: {
    title: 'Another round is running',
    message: 'Wait for the active allocation round to finish before starting another.',
  },
  ROUND_ORDER: {
    title: 'Round order violation',
    message: 'Previous round must be completed and published first.',
  },
  ROUND_DONE: {
    title: 'Round already completed',
    message: 'This round has already finished processing.',
  },
  INVALID_ROUND: {
    title: 'Invalid round',
    message: 'Round number must be 1, 2, or 3.',
  },
  VERSION_CONFLICT: {
    title: 'Preferences updated elsewhere',
    message: 'Your preference list was modified in another session. Reload and merge your changes.',
  },
  PREFERENCES_LOCKED: {
    title: 'Preferences locked',
    message: 'Your preference list is locked and can no longer be edited.',
  },
  PREFERENCE_WINDOW_CLOSED: {
    title: 'Preference window closed',
    message: 'The preference editing deadline for this round has passed.',
  },
  YEAR_FROZEN: {
    title: 'Academic year frozen',
    message: 'Catalogue capacities and ranks are frozen once counselling opens.',
  },
  INVALID_TRANSITION: {
    title: 'Invalid lifecycle transition',
    message: 'This round cannot transition directly to the requested status.',
  },
  ROUND_INCOMPLETE: {
    title: 'Round incomplete',
    message: 'Every non-withdrawn student must have a successful result before publishing.',
  },
  UNSUPPORTED_OPERATION: {
    title: 'Unsupported in live mode',
    message: 'Direct seat operations are disabled in live mode. Use student decisions instead.',
  },
  ROUND_NOT_LOADED: {
    title: 'Planner reloading',
    message: 'The DSA planner snapshot is being reloaded. Please wait a moment.',
  },
  STORE_UNAVAILABLE: {
    title: 'Service temporarily unavailable',
    message: 'An upstream engine is unreachable. Retrying shortly.',
  },
  UNAUTHORIZED: {
    title: 'Session required',
    message: 'Please sign in to continue.',
  },
  FORBIDDEN: {
    title: 'Access denied',
    message: 'You do not have permission to perform this action.',
  },
};

export function mapErrorMessage(code: string, fallback?: string): string {
  return ERROR_CODE_UX[code]?.message ?? fallback ?? 'An unexpected error occurred.';
}
