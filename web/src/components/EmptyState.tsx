import React from 'react';
import { Inbox } from 'lucide-react';

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-rule-strong bg-paper px-6 py-10 text-center">
    <Inbox className="mb-3 h-8 w-8 text-ink-3" aria-hidden="true" />
    <h3 className="text-base font-semibold text-ink">{title}</h3>
    {description && <p className="mt-1 max-w-md text-sm text-ink-3">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
