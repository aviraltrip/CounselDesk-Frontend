import React, { useEffect, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GripVertical, Trash2 } from 'lucide-react';
import { ApiClientError } from '../../api/client';
import { PreferenceChoice, SeatPool } from '../../api/contracts/e1';
import { catalogueApi, studentApi } from '../../api/student';
import { useAuth } from '../../app/AuthContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';

function choiceKey(c: PreferenceChoice): string {
  return `${c.college}::${c.branch}`;
}

const SortableRow: React.FC<{
  choice: PreferenceChoice;
  index: number;
  disabled: boolean;
  onRemove: () => void;
}> = ({ choice, index, disabled, onRemove }) => {
  const id = choiceKey(choice);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id, disabled });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-3 rounded-[6px] border border-ink/15 bg-paper px-3.5 py-2.5"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={disabled}
          aria-label={`Reorder choice ${index + 1}`}
          className="cursor-grab text-ink-3 hover:text-ink disabled:opacity-30"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <span className="w-6 font-mono text-xs font-bold text-ink-3 tabular-nums">#{index + 1}</span>
        <span className="text-sm font-semibold text-ink">
          {choice.collegeName ?? choice.college} — {choice.branchName ?? choice.branch}
        </span>
      </div>
      <button
        type="button"
        disabled={disabled}
        aria-label={`Remove choice ${index + 1}`}
        onClick={onRemove}
        className="rounded p-1 text-ink-3 hover:bg-bad-50 hover:text-bad disabled:opacity-30"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
};

const PoolSelectorBar: React.FC<{
  pools: SeatPool[];
  selectedPool: string;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onAdd: () => void;
}> = ({ pools, selectedPool, canEdit, onSelect, onAdd }) => (
  <div className="flex flex-wrap gap-3 rounded-[8px] border border-ink/15 bg-paper p-4">
    <select
      aria-label="Select college and branch"
      disabled={!canEdit}
      value={selectedPool}
      onChange={(e) => onSelect(e.target.value)}
      className="flex-1 rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
    >
      <option value="">Select a college &amp; branch…</option>
      {pools.map((p) => {
        const cName = typeof p.college === 'object' ? p.college.name : p.college;
        const bName = typeof p.branch === 'object' ? p.branch.name : p.branch;
        return (
          <option key={p._id} value={p._id}>
            {cName} — {bName} ({p.category})
          </option>
        );
      })}
    </select>
    <button
      type="button"
      disabled={!canEdit || !selectedPool}
      onClick={onAdd}
      className="rounded-[6px] border border-ink/25 bg-paper px-4 py-2 text-sm font-semibold text-ink hover:bg-mist-50 disabled:opacity-40"
    >
      Add choice
    </button>
  </div>
);

const SortableChoiceList: React.FC<{
  choices: PreferenceChoice[];
  canEdit: boolean;
  onReorder: (choices: PreferenceChoice[]) => void;
  onRemove: (index: number) => void;
}> = ({ choices, canEdit, onReorder, onRemove }) => {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = choices.findIndex((i) => choiceKey(i) === active.id);
    const newIdx = choices.findIndex((i) => choiceKey(i) === over.id);
    onReorder(arrayMove(choices, oldIdx, newIdx));
  };

  if (choices.length === 0) {
    return (
      <EmptyState
        title="No preferences added"
        description="Select colleges and branches above and drag to order them by priority."
      />
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={choices.map(choiceKey)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          {choices.map((c, i) => (
            <SortableRow
              key={choiceKey(c)}
              choice={c}
              index={i}
              disabled={!canEdit}
              onRemove={() => onRemove(i)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
};

export const PreferenceBuilder: React.FC = () => {
  const { account } = useAuth();
  const qc = useQueryClient();
  const year = account?.academicYear ?? new Date().getFullYear();

  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', year],
    queryFn: () => catalogueApi.rounds(year),
  });
  const activeRound = roundsQ.data?.items.find((r) => r.status === 'OPEN') ?? roundsQ.data?.items[0];
  const roundId = activeRound?._id;

  const poolsQ = useQuery({
    queryKey: ['catalogue', 'seat-pools', year],
    queryFn: () => catalogueApi.seatPools({ academicYear: year, limit: 100 }),
  });

  const prefsQ = useQuery({
    queryKey: ['student', 'preferences', roundId],
    enabled: Boolean(roundId),
    queryFn: async () => {
      try {
        return await studentApi.getPreferences(roundId!);
      } catch (e) {
        if (e instanceof ApiClientError && e.status === 404) {
          return { __v: 0, locked: false, choices: [] };
        }
        throw e;
      }
    },
  });

  const [choices, setChoices] = useState<PreferenceChoice[]>([]);
  const [selectedPool, setSelectedPool] = useState('');
  const [conflictOpen, setConflictOpen] = useState(false);
  const [lockOpen, setLockOpen] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    if (prefsQ.data) setChoices(prefsQ.data.choices);
  }, [prefsQ.data]);

  const isVerified = account?.verificationStatus === 'VERIFIED';
  const now = Date.now();
  const inWindow =
    activeRound !== undefined &&
    activeRound.status === 'OPEN' &&
    now >= Date.parse(activeRound.startDate) &&
    now < Date.parse(activeRound.preferenceDeadline);
  const isLocked = Boolean(prefsQ.data?.locked);
  const canEdit = isVerified && inWindow && !isLocked;

  const saveMut = useMutation({
    mutationFn: () =>
      studentApi.savePreferences(roundId!, {
        choices: choices.map(({ college, branch }) => ({ college, branch })),
        expectedVersion: prefsQ.data?.__v,
      }),
    onSuccess: () => {
      setBannerError(null);
      qc.invalidateQueries({ queryKey: ['student', 'preferences', roundId] });
    },
    onError: (e) => {
      if (e instanceof ApiClientError && e.code === 'VERSION_CONFLICT') {
        setConflictOpen(true);
      } else {
        setBannerError(e instanceof Error ? e.message : 'Failed to save preferences');
      }
    },
  });

  const lockMut = useMutation({
    mutationFn: () => studentApi.lockPreferences(roundId!),
    onSuccess: () => {
      setLockOpen(false);
      qc.invalidateQueries({ queryKey: ['student', 'preferences', roundId] });
    },
    onError: (e) => {
      setLockOpen(false);
      setBannerError(e instanceof Error ? e.message : 'Failed to lock preferences');
    },
  });

  const addChoice = () => {
    const pool = poolsQ.data?.items.find((p) => p._id === selectedPool);
    if (!pool) return;
    const college = typeof pool.college === 'object' ? pool.college._id : pool.college;
    const branch = typeof pool.branch === 'object' ? pool.branch._id : pool.branch;
    const collegeName = typeof pool.college === 'object' ? pool.college.name : pool.college;
    const branchName = typeof pool.branch === 'object' ? pool.branch.name : pool.branch;
    if (choices.some((c) => c.college === college && c.branch === branch)) return;
    setChoices((prev) => [...prev, { college, branch, collegeName, branchName }]);
  };

  if (roundsQ.isLoading || prefsQ.isLoading) return <CardSkeleton lines={5} />;
  if (roundsQ.isError) return <ErrorState message={roundsQ.error.message} />;
  if (prefsQ.isError) return <ErrorState message={prefsQ.error.message} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Preference Builder</h1>
          <p className="mt-1 text-xs text-ink-3">
            Note: If you currently hold a seat from a prior round, you must retain that branch in your preference list.
          </p>
        </div>
        {isLocked && <StatusBadge status="LOCKED" />}
      </div>

      {!isVerified && (
        <ErrorState
          title="Verification required"
          message="Your candidate profile is not yet verified. Editing and locking are disabled."
        />
      )}
      {bannerError && <ErrorState message={bannerError} />}

      <PoolSelectorBar
        pools={poolsQ.data?.items ?? []}
        selectedPool={selectedPool}
        canEdit={canEdit}
        onSelect={setSelectedPool}
        onAdd={addChoice}
      />

      <SortableChoiceList
        choices={choices}
        canEdit={canEdit}
        onReorder={setChoices}
        onRemove={(idx) => setChoices((prev) => prev.filter((_, i) => i !== idx))}
      />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!canEdit || saveMut.isPending}
          onClick={() => saveMut.mutate()}
          className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-40"
        >
          {saveMut.isPending ? 'Saving…' : 'Save order'}
        </button>
        <button
          type="button"
          disabled={!canEdit || choices.length === 0}
          onClick={() => setLockOpen(true)}
          className="rounded-[6px] border border-bad bg-bad-50 px-4 py-2 text-sm font-semibold text-bad hover:opacity-90 disabled:opacity-40"
        >
          Lock preferences
        </button>
      </div>

      <ConfirmDialog
        open={lockOpen}
        danger
        busy={lockMut.isPending}
        title="Lock preferences irreversibly?"
        description="Once locked, you cannot add, remove, or reorder preferences for this round."
        confirmLabel="Lock now"
        onConfirm={() => lockMut.mutate()}
        onCancel={() => setLockOpen(false)}
      />

      <ConfirmDialog
        open={conflictOpen}
        title="Version conflict detected"
        description="Your preferences were modified elsewhere. Reload the latest saved list from the server?"
        confirmLabel="Reload latest"
        onConfirm={() => {
          setConflictOpen(false);
          qc.invalidateQueries({ queryKey: ['student', 'preferences', roundId] });
        }}
        onCancel={() => setConflictOpen(false)}
      />
    </div>
  );
};
