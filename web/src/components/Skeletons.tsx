import React from 'react';

export const CardSkeleton: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="animate-pulse rounded-[8px] border border-ink/15 bg-paper p-6">
    <div className="h-5 w-40 rounded bg-mist-50" />
    <div className="mt-4 space-y-2.5">
      {Array.from({ length: lines }).map((_, idx) => (
        <div key={idx} className="h-3.5 w-full rounded bg-mist-50" />
      ))}
    </div>
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="animate-pulse rounded-[8px] border border-ink/15 bg-paper p-4">
    <div className="mb-3 h-4 w-full rounded bg-mist" />
    <div className="space-y-2.5">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-8 w-full rounded bg-mist-50" />
      ))}
    </div>
  </div>
);
