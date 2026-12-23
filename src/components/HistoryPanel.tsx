import React, { useState } from 'react';
import { Copy, Check, Trash2, RotateCcw } from 'lucide-react';
import { PromptEntry } from '../types';

interface HistoryPanelProps {
  entries: PromptEntry[];
  onReuse: (text: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  entries,
  onReuse,
  onDelete,
  onClearAll,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (entry: PromptEntry) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(entry.text).catch(() => {});
    }
    setCopiedId(entry.id);
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  return (
    <div className="w-full max-w-[920px] mx-auto mt-10 space-y-6 animate-fade-up">
      <div className="flex items-baseline justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Session prompts
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Drafts you sent from the frozen lake composer.
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            Clear all
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No prompts sent yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Write a note on the pond and press Enter to trigger a celebratory swirl.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {entries.map((entry) => (
            <li key={entry.id} className="py-4 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-[14.5px] leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words">
                  {entry.text || '(Attachments only)'}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="tabular-nums">{formatTime(entry.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.moment}</span>
                  {entry.attachments.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.attachments.length}{' '}
                        {entry.attachments.length === 1 ? 'file' : 'files'}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onReuse(entry.text)}
                  title="Reuse prompt"
                  aria-label="Reuse prompt"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(entry)}
                  title="Copy text"
                  aria-label="Copy text"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {copiedId === entry.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry.id)}
                  title="Delete entry"
                  aria-label="Delete entry"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-red-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
