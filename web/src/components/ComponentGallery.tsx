import React, { useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { CardSkeleton, TableSkeleton } from './Skeletons';
import { StatusBadge } from './StatusBadge';

export const ComponentGallery: React.FC = () => {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="space-y-10">
      <div>
        <span className="inline-block rounded-[4px] bg-cornflower px-2 py-0.5 text-[11px] font-bold uppercase text-ink">
          PHASE 2 GALLERY
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
          CounselDesk Design System
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          Reference tokens (#FBFBF8 canvas, #E1E5AC pear, #DBE3E9 mist, #6AA6DA cornflower) and shared primitives.
        </p>
      </div>

      <section className="rounded-[8px] border border-ink/15 bg-paper p-6">
        <h2 className="text-base font-bold text-ink">Status Badges</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {['DRAFT', 'OPEN', 'LOCKED', 'PROCESSING', 'COMPLETED', 'PUBLISHED', 'RUNNING', 'FAILED', 'CANCELLED', 'VERIFIED', 'REJECTED', 'ALLOTTED', 'UPGRADED', 'UNALLOCATED'].map(
            (s) => (
              <StatusBadge key={s} status={s} />
            ),
          )}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[8px] border border-ink/15 bg-mist p-5">
          <h2 className="text-base font-bold text-mist-ink">Mist Calendar / Info Card</h2>
          <p className="mt-1 text-sm text-ink-2">Secondary surface used for schedules and pre-flight summaries.</p>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="mt-4 rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2"
          >
            Open Confirm Dialog
          </button>
        </div>

        <ErrorState
          title="Sample ErrorState"
          message="Your preference list was modified in another session."
          requestId="req-demo-001"
          onRetry={() => {}}
        />
      </section>

      <EmptyState
        title="No choices added yet"
        description="Browse the college catalogue and add branches in your order of preference."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <CardSkeleton />
        <TableSkeleton rows={3} />
      </div>

      <ConfirmDialog
        open={dialogOpen}
        title="Lock preference list?"
        description="Locking is irreversible for the current round."
        confirmLabel="Lock preferences"
        onConfirm={() => setDialogOpen(false)}
        onCancel={() => setDialogOpen(false)}
      />
    </div>
  );
};
