import React from 'react';
import {
  ACTIVITY_DESCRIPTIONS,
  ACTIVITY_LABELS,
  ActivityTriggerType,
  LakeSettings,
} from '../types';

interface TrickLabPanelProps {
  settings: LakeSettings;
  onUpdateSettings: (partial: Partial<LakeSettings>) => void;
  onTriggerActivity: (action: ActivityTriggerType) => void;
  lastMoment: string | null;
}

const ACTIVITIES: ActivityTriggerType[] = [
  'slapshot',
  'kitegust',
  'catchfish',
  'buildigloo',
  'toastmallow',
  'lighttree',
  'movecamp',
  'santa',
  'spin',
  'flurry',
];

export const TrickLabPanel: React.FC<TrickLabPanelProps> = ({
  settings,
  onUpdateSettings,
  onTriggerActivity,
  lastMoment,
}) => {
  return (
    <div className="w-full max-w-[920px] mx-auto mt-10 space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Pond activities
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Trigger Santa flybys, hooked fish catches, camp pack-ups, slap shots, kite gusts, marshmallow toasting, tree lights, spins, or snowflurry bursts live above.
          </p>
        </div>
        {lastMoment && (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Latest: <span className="text-slate-900 dark:text-slate-100 font-medium">{lastMoment}</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {ACTIVITIES.map((action) => (
          <button
            key={action}
            type="button"
            onClick={() => onTriggerActivity(action)}
            className="text-left p-3.5 rounded-2xl bg-white dark:bg-[#161920] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500/60 transition-colors cursor-pointer"
          >
            <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {ACTIVITY_LABELS[action]}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {ACTIVITY_DESCRIPTIONS[action]}
            </p>
          </button>
        ))}
      </div>

      <div className="pt-2 space-y-5 border-t border-slate-200 dark:border-slate-800">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Lake atmosphere
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <label className="space-y-2.5 block">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Glide speed</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {settings.speed.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={settings.speed}
              onChange={(e) =>
                onUpdateSettings({ speed: parseFloat(e.target.value) })
              }
              className="studio-slider w-full"
            />
          </label>

          <label className="space-y-2.5 block">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Snowfall</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {settings.snowfall === 0 ? 'Off' : `${settings.snowfall.toFixed(1)}×`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.1}
              value={settings.snowfall}
              onChange={(e) =>
                onUpdateSettings({ snowfall: parseFloat(e.target.value) })
              }
              className="studio-slider w-full"
            />
          </label>

          <label className="space-y-2.5 block">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Trail linger</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {settings.trailFade.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={settings.trailFade}
              onChange={(e) =>
                onUpdateSettings({ trailFade: parseFloat(e.target.value) })
              }
              className="studio-slider w-full"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
