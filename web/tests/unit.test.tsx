// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ErrorState } from '../src/components/ErrorState';
import { StatusBadge } from '../src/components/StatusBadge';
import { mapErrorMessage } from '../src/lib/error-codes';
import { formatOutcome, formatReason } from '../src/lib/format';

describe('UI & helper unit tests', () => {
  it('renders StatusBadge with formatted label', () => {
    render(<StatusBadge status="NOT_STARTED" />);
    expect(screen.getByText('NOT STARTED')).toBeInTheDocument();
  });

  it('renders ErrorState with requestId', () => {
    render(<ErrorState message="Something failed" requestId="req-123" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Something failed');
    expect(screen.getByText(/req-123/)).toBeInTheDocument();
  });

  it('maps central error codes to plain-language UX copy', () => {
    expect(mapErrorMessage('VERSION_CONFLICT')).toContain('Reload and merge');
    expect(mapErrorMessage('ROUND_NOT_LOADED')).toContain('reloaded');
  });

  it('formats outcome and reason codes', () => {
    expect(formatOutcome('UPGRADED')).toBe('Upgraded');
    expect(formatReason('SEAT_ALLOTTED')).toContain('allotted');
  });

  it('maps round lifecycle error codes', () => {
    expect(mapErrorMessage('INVALID_TRANSITION')).toContain('transition');
    expect(mapErrorMessage('ROUND_INCOMPLETE')).toContain('non-withdrawn');
  });
});
