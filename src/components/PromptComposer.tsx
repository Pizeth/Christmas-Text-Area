import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Paperclip,
  Pause,
  Play,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActivityCommand,
  ICE_PALETTES,
  IcePaletteId,
  LakeSettings,
  SceneMode,
} from '../types';
import { FrozenLakeLayer } from './FrozenLakeLayer';
import { iceAudio } from '../utils/skateAudio';

interface PromptComposerProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: (attachments: string[]) => void;
  settings: LakeSettings;
  onUpdateSettings: (partial: Partial<LakeSettings>) => void;
  isDark: boolean;
  onToggleDark: () => void;
  activityCommand: ActivityCommand | null;
  celebrateTick: number;
  onMoment?: (name: string) => void;
  compactControls?: boolean;
  placeholder?: string;
}

const SCENE_OPTIONS: { id: SceneMode; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hockey', label: 'Hockey' },
  { id: 'kiting', label: 'Kiting' },
  { id: 'fishing', label: 'Fishing' },
  { id: 'igloo', label: 'Igloo' },
  { id: 'campfire', label: 'Campfire' },
  { id: 'tree', label: 'Tree' },
];

const PALETTE_LIST: IcePaletteId[] = ['glacial', 'midnight', 'dusk', 'aurora', 'crimson'];

export const PromptComposer: React.FC<PromptComposerProps> = ({
  value,
  onChange,
  onSubmit,
  settings,
  onUpdateSettings,
  isDark,
  onToggleDark,
  activityCommand,
  celebrateTick,
  onMoment,
  compactControls = true,
  placeholder,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isFocused, setIsFocused] = useState(false);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [pondClick, setPondClick] = useState<{ id: number; x: number; y: number } | null>(
    null
  );

  // Generous horizontal frosted pond box proportion
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(360, Math.max(196, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
  }, [value]);

  const handleSend = () => {
    if (!value.trim() && attachments.length === 0) return;
    iceAudio.unlock();
    onSubmit(attachments);
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setAttachments((prev) => [
      ...prev,
      ...files.map((f) => f.name).filter((name) => !prev.includes(name)),
    ]);
    e.target.value = '';
  };

  const removeAttachment = (name: string) => {
    setAttachments((prev) => prev.filter((item) => item !== name));
  };

  const handleContainerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    iceAudio.unlock();
    setPondClick({
      id: Date.now() + Math.random(),
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const canSend = value.trim().length > 0 || attachments.length > 0;
  const activePalette = ICE_PALETTES[settings.palette];
  const isThawed = value.trim().length > 0;

  // Frosted luminous outer rim glow while pond is frozen
  const rimBorderColor = !isThawed
    ? isDark
      ? activePalette.borderDark
      : activePalette.borderLight
    : undefined;

  const rimGlowShadow = !isThawed
    ? settings.palette === 'crimson'
      ? isDark
        ? '0 0 0 1px rgba(254,202,202,0.24), 0 18px 46px -18px rgba(220,38,38,0.34)'
        : '0 0 0 1px rgba(255,255,255,0.85), 0 16px 38px -18px rgba(220,38,38,0.24)'
      : isDark
        ? '0 0 0 1px rgba(186,230,253,0.22), 0 18px 46px -18px rgba(56,189,248,0.28)'
        : '0 0 0 1px rgba(255,255,255,0.8), 0 16px 38px -18px rgba(14,165,233,0.26)'
    : undefined;

  return (
    <div className="w-full max-w-[920px] mx-auto">
      {/* Main prompt textarea container — full frosted ice pond with glowing edges */}
      <div
        ref={containerRef}
        onPointerDown={handleContainerPointerDown}
        className={`relative rounded-[24px] bg-white dark:bg-[#141A22] border transition-all duration-300 ${
          isFocused
            ? 'border-sky-300 dark:border-sky-400/70'
            : 'border-slate-200/90 dark:border-slate-700/80'
        }`}
        style={
          !isThawed
            ? {
                borderColor: rimBorderColor,
                boxShadow: rimGlowShadow,
              }
            : undefined
        }
      >
        <FrozenLakeLayer
          containerRef={containerRef}
          settings={settings}
          isDark={isDark}
          isThawed={isThawed}
          celebrateTick={celebrateTick}
          activityCommand={activityCommand}
          onMoment={onMoment}
          pondClickSignal={pondClick}
        />

        {/* Foreground composer input & actions */}
        <div className="relative z-10 flex flex-col">
          {attachments.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 pt-4 text-xs text-slate-800 dark:text-slate-100">
              {attachments.map((file) => (
                <span key={file} className="inline-flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-slate-500 dark:text-sky-200" />
                  <span className="truncate max-w-[180px]">{file}</span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(file)}
                    aria-label={`Remove ${file}`}
                    className="text-slate-500 hover:text-slate-900 dark:text-sky-200 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={
              placeholder ?? 'Ask anything, or tap the pond to slap the puck…'
            }
            rows={4}
            aria-label="Prompt text area"
            className="w-full resize-none bg-transparent px-5 pt-5 pb-2 text-[15px] leading-relaxed text-slate-900 dark:text-slate-50 placeholder:text-slate-600/80 dark:placeholder:text-sky-100/75 focus:outline-none"
          />

          <div className="flex items-center justify-between gap-4 px-4 pb-3.5 pt-1">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file"
                aria-label="Attach file"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-700 hover:text-slate-950 hover:bg-white/55 dark:text-sky-100/85 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Paperclip className="w-[17px] h-[17px]" />
              </button>

              <span className="hidden sm:inline text-xs text-slate-600/90 dark:text-sky-100/70 select-none">
                {isThawed
                  ? 'Clear text to refreeze'
                  : 'Tap hole, campfire, tree, igloo, or ice to play'}
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                Enter to send
              </span>
            </div>

            <div className="flex items-center gap-3">
              {value.length > 0 && (
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {value.length}
                </span>
              )}

              <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                aria-label="Send prompt"
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-all duration-150 ${
                  canSend
                    ? 'text-white shadow-sm hover:opacity-90 active:scale-95 cursor-pointer'
                    : 'bg-white/55 text-slate-500 dark:bg-white/10 dark:text-sky-100/45 cursor-not-allowed'
                }`}
                style={canSend ? { backgroundColor: activePalette.accent } : undefined}
              >
                <ArrowUp className="w-[17px] h-[17px]" strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Clean single-row dock right beneath the frosted pond */}
      {compactControls && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-y-3 gap-x-4 px-1">
          {/* Scene mode switch */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/75 overflow-x-auto no-scrollbar">
            {SCENE_OPTIONS.map((opt) => {
              const active = settings.scene === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ scene: opt.id })}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Pond thaw mode switch */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/75">
            <button
              type="button"
              onClick={() => onUpdateSettings({ pondMode: 'auto' })}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                settings.pondMode === 'auto'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Auto thaw
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ pondMode: 'always' })}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                settings.pondMode === 'always'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Keep pond
            </button>
          </div>

          {/* Ice color swatches + quick toggles */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="Ice tint">
              {PALETTE_LIST.map((pid) => {
                const pal = ICE_PALETTES[pid];
                const selected = settings.palette === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onUpdateSettings({ palette: pid })}
                    aria-label={`${pal.label} ice`}
                    title={pal.label}
                    className={`w-4.5 h-4.5 rounded-full transition-transform cursor-pointer border border-black/10 dark:border-white/20 ${
                      selected
                        ? 'scale-110 ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500 ring-offset-[#F4F7FA] dark:ring-offset-[#0F141B]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: pal.swatch }}
                  />
                );
              })}
            </div>

            <div className="h-4 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !settings.soundEnabled;
                  if (next) {
                    iceAudio.unlock();
                    iceAudio.playSparkle(1.0);
                  }
                  onUpdateSettings({ soundEnabled: next });
                }}
                aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
                title={settings.soundEnabled ? 'Sound on' : 'Sound off'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ paused: !settings.paused })}
                aria-label={settings.paused ? 'Resume skating' : 'Pause skating'}
                title={settings.paused ? 'Resume' : 'Pause'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {settings.paused ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Light mode' : 'Dark mode'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
