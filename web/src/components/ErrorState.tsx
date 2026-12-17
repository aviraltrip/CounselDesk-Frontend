import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  requestId?: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to load data', message, requestId, onRetry }) => (
  <div
    role="alert"
    className="rounded-[8px] border border-bad/30 bg-bad-50 p-5 text-bad"
  >
    <div className="flex items-start gap-3">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="flex-1">
        <h3 className="text-sm font-bold">{title}</h3>
        <p className="mt-1 text-sm text-ink-2">{message}</p>
        {requestId && (
          <p className="mt-1 font-mono text-xs text-ink-3">Request ID: {requestId}</p>
        )}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-[6px] border border-ink/25 bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:bg-mist-50"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  </div>
);
