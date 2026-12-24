import React from 'react';
import {
  DEFAULT_LAKE_SETTINGS,
  ICE_PALETTES,
  IcePaletteId,
  LakeSettings,
  PondMode,
  SceneMode,
} from '../types';
import { AnimalPose, LakeAnimal } from './LakeAnimal';

interface CustomizePanelProps {
  settings: LakeSettings;
  onUpdateSettings: (partial: Partial<LakeSettings>) => void;
  isDark: boolean;
  onToggleDark: () => void;
}

const SCENE_CARDS: { id: SceneMode; title: string; note: string }[] = [
  { id: 'all', title: 'Full pond', note: 'All 7 friends: hockey, kiting, fishing, igloo, campfire & tree' },
  { id: 'hockey', title: 'Ice hockey', note: 'Penguin vs Fox chasing and slapping the puck' },
  { id: 'kiting', title: 'Ice kiting', note: 'Snow bunny gliding beneath a fluttering kite' },
  { id: 'fishing', title: 'Ice fishing', note: 'Otter reeling up leaping silver fish' },
  { id: 'igloo', title: 'Igloo build', note: 'Polar bear stacking blocks on a warm igloo' },
  { id: 'campfire', title: 'Campfire', note: 'Red panda grilling marshmallows by warm embers' },
  { id: 'tree', title: 'Tree decor', note: 'Snowy owl hanging ornaments & lighting the star' },
];

const PALETTES: IcePaletteId[] = ['glacial', 'midnight', 'dusk', 'aurora', 'crimson'];

const HOCKEY_POSE: AnimalPose = {
  facing: 1,
  action: 'hockey',
  actionProgress: 0.3,
  lean: 6,
  airHeight: 0,
  stridePhase: 0.5,
  trailSway: 0.65,
  time: 0.6,
  blinking: false,
  holdingStick: true,
  stickSwing: 0.2,
};

const KITE_POSE: AnimalPose = {
  facing: 1,
  action: 'kite',
  actionProgress: 0.3,
  lean: 4,
  airHeight: 0,
  stridePhase: 0.3,
  trailSway: 0.55,
  time: 0.8,
  blinking: false,
  holdingKite: true,
};

const FISH_POSE: AnimalPose = {
  facing: 1,
  action: 'fish',
  actionProgress: 0.2,
  lean: 0,
  airHeight: 0,
  stridePhase: 0,
  trailSway: 0.2,
  time: 0.6,
  blinking: false,
  holdingRod: true,
  rodBend: 0.25,
};

const BUILD_POSE: AnimalPose = {
  facing: 1,
  action: 'build',
  actionProgress: 0.3,
  lean: 3,
  airHeight: 0,
  stridePhase: 0.4,
  trailSway: 0.3,
  time: 0.7,
  blinking: false,
  carryingBlock: true,
};

const ROAST_POSE: AnimalPose = {
  facing: 1,
  action: 'roast',
  actionProgress: 0.45,
  lean: 2,
  airHeight: 0,
  stridePhase: 0,
  trailSway: 0.3,
  time: 0.7,
  blinking: false,
  holdingMallow: true,
  mallowToast: 0.65,
};

const DECORATE_POSE: AnimalPose = {
  facing: -1,
  action: 'decorate',
  actionProgress: 0.5,
  lean: 4,
  airHeight: 8,
  stridePhase: 0.5,
  trailSway: 0.25,
  time: 0.6,
  blinking: false,
  carryingOrnament: true,
};

export const CustomizePanel: React.FC<CustomizePanelProps> = ({
  settings,
  onUpdateSettings,
  isDark,
  onToggleDark,
}) => {
  const renderToggle = (
    label: string,
    description: string,
    checked: boolean,
    onChange: (next: boolean) => void
  ) => (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-slate-200 dark:border-slate-800 last:border-b-0">
      <div>
        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
          {label}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-slate-900 dark:bg-slate-100' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white dark:bg-slate-900 transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="w-full max-w-[920px] mx-auto mt-10 space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Lake customization
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Switch winter scenes, frosted ice tints, cracks, trails, and sound.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onUpdateSettings(DEFAULT_LAKE_SETTINGS)}
          className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          Reset defaults
        </button>
      </div>

      {/* Scene selector cards (7 friends across all winter scenes) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SCENE_CARDS.map((card) => {
          const selected = settings.scene === card.id;
          const isWide = card.id === 'all';
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onUpdateSettings({ scene: card.id })}
              className={`flex flex-col items-center p-3.5 rounded-2xl border transition-all cursor-pointer text-center ${
                isWide ? 'col-span-2' : ''
              } ${
                selected
                  ? 'bg-white dark:bg-[#161920] border-sky-500 dark:border-sky-400 shadow-sm'
                  : 'bg-white/70 dark:bg-[#161920]/70 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <svg
                width={isWide ? 186 : 82}
                height={54}
                viewBox={isWide ? '-93 -46 186 54' : '-41 -46 82 54'}
                className="overflow-visible mb-2"
              >
                {card.id === 'all' && (
                  <>
                    <g transform="translate(-72, 0)">
                      <LakeAnimal animal="otter" pose={FISH_POSE} isDark={isDark} />
                    </g>
                    <g transform="translate(-39, 0)">
                      <LakeAnimal animal="redpanda" pose={ROAST_POSE} isDark={isDark} />
                    </g>
                    <g transform="translate(-6, 0)">
                      <LakeAnimal animal="penguin" pose={HOCKEY_POSE} isDark={isDark} />
                    </g>
                    <g transform="translate(24, 0)">
                      <LakeAnimal animal="bunny" pose={KITE_POSE} isDark={isDark} />
                    </g>
                    <g transform="translate(52, -2)">
                      <LakeAnimal animal="owl" pose={DECORATE_POSE} isDark={isDark} />
                    </g>
                    <g transform="translate(76, 0)">
                      <LakeAnimal animal="bear" pose={BUILD_POSE} isDark={isDark} />
                    </g>
                  </>
                )}
                {card.id === 'hockey' && (
                  <>
                    <g transform="translate(-17, 0)">
                      <LakeAnimal animal="penguin" pose={HOCKEY_POSE} isDark={isDark} />
                    </g>
                    <g transform="translate(17, 0)">
                      <LakeAnimal
                        animal="fox"
                        pose={{ ...HOCKEY_POSE, facing: -1 }}
                        isDark={isDark}
                      />
                    </g>
                  </>
                )}
                {card.id === 'kiting' && (
                  <g transform="translate(0, 0)">
                    <LakeAnimal animal="bunny" pose={KITE_POSE} isDark={isDark} />
                  </g>
                )}
                {card.id === 'fishing' && (
                  <g transform="translate(-6, 0)">
                    <LakeAnimal animal="otter" pose={FISH_POSE} isDark={isDark} />
                  </g>
                )}
                {card.id === 'igloo' && (
                  <g transform="translate(-4, 0)">
                    <LakeAnimal animal="bear" pose={BUILD_POSE} isDark={isDark} />
                  </g>
                )}
                {card.id === 'campfire' && (
                  <g transform="translate(-4, 0)">
                    <LakeAnimal animal="redpanda" pose={ROAST_POSE} isDark={isDark} />
                  </g>
                )}
                {card.id === 'tree' && (
                  <g transform="translate(2, 0)">
                    <LakeAnimal animal="owl" pose={DECORATE_POSE} isDark={isDark} />
                  </g>
                )}
              </svg>
              <div className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                {card.title}
              </div>
              <div className="text-[11px] leading-snug text-slate-500 dark:text-slate-400 mt-1">
                {card.note}
              </div>
            </button>
          );
        })}
      </div>

      {/* Ice tint & thaw mode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-1">
        <div className="space-y-3">
          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Ice tint
          </div>
          <div className="flex items-center gap-3.5">
            {PALETTES.map((pid) => {
              const pal = ICE_PALETTES[pid];
              const selected = settings.palette === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onUpdateSettings({ palette: pid })}
                  className="flex flex-col items-center gap-1.5 cursor-pointer group"
                >
                  <span
                    className={`w-8 h-8 rounded-full border border-black/10 dark:border-white/20 transition-transform ${
                      selected
                        ? 'scale-105 ring-2 ring-offset-2 ring-slate-900 dark:ring-slate-100 ring-offset-[#F4F7FA] dark:ring-offset-[#0F141B]'
                        : 'opacity-80 group-hover:opacity-100'
                    }`}
                    style={{ backgroundColor: pal.swatch }}
                  />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {pal.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
            While typing
          </div>
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'auto', label: 'Auto thaw' },
                { id: 'always', label: 'Keep pond subtle' },
              ] as { id: PondMode; label: string }[]
            ).map((opt) => {
              const active = settings.pondMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ pondMode: opt.id })}
                  className={`px-4 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400 dark:bg-[#161920] dark:text-slate-300 dark:border-slate-800 dark:hover:border-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Behavior toggles */}
      <div className="border-t border-slate-200 dark:border-slate-800">
        {renderToggle(
          'Frosted rim & ice cracks',
          'Shows the luminous frosted glass vignette and branching crystalline fracture lines.',
          settings.showFrost,
          (showFrost) => onUpdateSettings({ showFrost })
        )}
        {renderToggle(
          'Carved skate & puck trails',
          'Etches crisp white blade ribbons and puck slide streaks that gently fade away.',
          settings.showTrails,
          (showTrails) => onUpdateSettings({ showTrails })
        )}
        {renderToggle(
          'Activity callouts',
          'Briefly floats names like Golden toasty!, Star lit!, Nice catch!, or Slap shot! above the pond.',
          settings.showCallouts,
          (showCallouts) => onUpdateSettings({ showCallouts })
        )}
        {renderToggle(
          'Subtle winter sounds',
          'Soft synthesized stick clacks, water splashes, campfire crackles, tree chimes, snow blocks, and wind gusts.',
          settings.soundEnabled,
          (soundEnabled) => onUpdateSettings({ soundEnabled })
        )}
        {renderToggle(
          'Twilight dark mode',
          'Switches the lake between bright glacial daylight and deep moonlit ice.',
          isDark,
          () => onToggleDark()
        )}
      </div>
    </div>
  );
};
