import React, { useEffect, useRef, useState } from 'react';
import {
  ACTIVITY_LABELS,
  ActivityCommand,
  AnimalId,
  ICE_PALETTES,
  IceAction,
  LakeSettings,
} from '../types';
import { AnimalPose, LakeAnimal } from './LakeAnimal';
import { iceAudio } from '../utils/skateAudio';

interface FrozenLakeLayerProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  settings: LakeSettings;
  isDark: boolean;
  isThawed: boolean;
  celebrateTick: number;
  activityCommand: ActivityCommand | null;
  onMoment?: (label: string) => void;
  pondClickSignal?: { id: number; x: number; y: number } | null;
}

interface TrailSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  maxAge: number;
  width: number;
  isPuck?: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  wobble: number;
}

interface UnderIceFish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  alpha: number;
  dartTimer: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'star' | 'puff' | 'spray' | 'ember' | 'drop';
  color: string;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

interface Callout {
  id: number;
  text: string;
  x: number;
  y: number;
}

interface CrackLine {
  points: { x: number; y: number }[];
  alpha: number;
  width: number;
}

interface AnimalEntity {
  id: AnimalId;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  targetAngle: number;
  turnRate: number;
  facing: 1 | -1;
  action: IceAction;
  actionTime: number;
  actionDuration: number;
  stridePhase: number;
  blinkTimer: number;
  blinking: boolean;
  baseSpeed: number;
  trailSway: number;
  stickSwing: number;
  goalCheerTimer: number;
  carryingBlock: boolean;
  carryingOrnament: boolean;
}

interface PuckState {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  hitCooldown: number;
}

interface KiteState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  gustTimer: number;
}

interface FishingState {
  phase: 'wait' | 'bite' | 'catch';
  timer: number;
  rodBend: number;
  fishProgress: number;
  fishCount: number;
}

interface IglooState {
  blocksPlaced: number;
  phase: 'fetch' | 'place' | 'admire';
  timer: number;
}

interface CampfireState {
  mallowToast: number; // 0 white -> 1 toasted golden
  emberTimer: number;
  toastDir: 1 | -1;
}

interface TreeState {
  decorations: number; // 0..TREE_ORNAMENTS.length (star lights at max!)
  timer: number;
}

const TOTAL_IGLOO_BLOCKS = 12;
const ANIMAL_ORDER: AnimalId[] = [
  'penguin',
  'bunny',
  'bear',
  'fox',
  'otter',
  'redpanda',
  'owl',
];

const IGLOO_BRICKS: { x: number; y: number; w: number; h: number }[] = [
  { x: -24, y: -7, w: 11, h: 7 },
  { x: -12, y: -7, w: 11, h: 7 },
  { x: 0, y: -7, w: 11, h: 7 },
  { x: 12, y: -7, w: 11, h: 7 },
  { x: -21, y: -14.5, w: 11, h: 7 },
  { x: -9.5, y: -14.5, w: 11, h: 7 },
  { x: 2, y: -14.5, w: 11, h: 7 },
  { x: 13.5, y: -14.5, w: 9, h: 7 },
  { x: -16, y: -22, w: 10.5, h: 7 },
  { x: -4.5, y: -22, w: 10.5, h: 7 },
  { x: 6.5, y: -22, w: 10, h: 7 },
  { x: -8, y: -28.5, w: 16, h: 6.5 },
];

// Ornaments & fairy light placements relative to tree base (0, 0)
const TREE_ORNAMENTS: { x: number; y: number; color: string }[] = [
  { x: -11, y: -12, color: '#EF4444' },
  { x: 4, y: -11, color: '#FACC15' },
  { x: 12, y: -14, color: '#38BDF8' },
  { x: -6, y: -22, color: '#F472B6' },
  { x: 6, y: -23, color: '#EF4444' },
  { x: -1, y: -31, color: '#FACC15' },
  { x: -8, y: -15, color: '#FEF08A' },
  { x: 9, y: -17, color: '#FEF08A' },
  { x: 2, y: -27, color: '#FEF08A' },
];

function generateIceCracks(w: number, h: number): CrackLine[] {
  const cracks: CrackLine[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const growCrack = (
    startX: number,
    startY: number,
    angle: number,
    segments: number,
    stepLen: number,
    width: number,
    alpha: number,
    depth: number
  ) => {
    const pts = [{ x: startX, y: startY }];
    let cx = startX;
    let cy = startY;
    let ca = angle;
    for (let i = 0; i < segments; i++) {
      ca += (rand() - 0.5) * 0.52;
      const len = stepLen * (0.65 + rand() * 0.65);
      cx += Math.cos(ca) * len;
      cy += Math.sin(ca) * len;
      pts.push({ x: cx, y: cy });
      if (depth > 0 && i > 0 && rand() < 0.48) {
        const branchAngle = ca + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.45);
        growCrack(
          cx,
          cy,
          branchAngle,
          Math.max(2, segments - i - 1),
          stepLen * 0.72,
          width * 0.62,
          alpha * 0.72,
          depth - 1
        );
      }
    }
    cracks.push({ points: pts, alpha, width });
  };

  growCrack(0, 18, 0.42, 6, 16, 1.35, 0.75, 2);
  growCrack(28, 0, 1.12, 5, 14, 1.15, 0.62, 1);
  growCrack(w, 24, Math.PI - 0.38, 6, 17, 1.3, 0.72, 2);
  growCrack(w - 36, 0, Math.PI - 1.18, 5, 14, 1.1, 0.58, 1);
  growCrack(0, h - 24, -0.35, 6, 18, 1.4, 0.76, 2);
  growCrack(w, h - 22, Math.PI + 0.32, 6, 18, 1.35, 0.74, 2);
  growCrack(w * 0.24, h, -Math.PI / 2 + 0.25, 4, 13, 0.95, 0.45, 1);
  growCrack(w * 0.74, 0, Math.PI / 2 - 0.18, 4, 13, 0.95, 0.45, 1);

  return cracks;
}

function createUnderIceFish(w: number, h: number): UnderIceFish[] {
  return [
    {
      x: w * 0.32,
      y: h * 0.62,
      vx: 16,
      vy: 1.5,
      size: 11,
      phase: 0,
      alpha: 0.24,
      dartTimer: 0,
    },
    {
      x: w * 0.58,
      y: h * 0.52,
      vx: -13,
      vy: -1.2,
      size: 8.5,
      phase: 2.1,
      alpha: 0.2,
      dartTimer: 0,
    },
    {
      x: w * 0.44,
      y: h * 0.74,
      vx: 10,
      vy: 0.8,
      size: 13,
      phase: 4.2,
      alpha: 0.18,
      dartTimer: 0,
    },
  ];
}

function createAnimal(id: AnimalId, w: number, h: number): AnimalEntity {
  const layout: Record<AnimalId, { x: number; y: number; speed: number; angle: number }> = {
    penguin: { x: w * 0.42, y: h * 0.6, speed: 56, angle: 0.08 },
    fox: { x: w * 0.58, y: h * 0.58, speed: 62, angle: Math.PI - 0.08 },
    bunny: { x: w * 0.5, y: h * 0.5, speed: 40, angle: 0.22 },
    bear: { x: w * 0.84, y: h * 0.64, speed: 32, angle: 0 },
    otter: { x: Math.max(54, w * 0.075), y: h * 0.61, speed: 26, angle: 0 },
    redpanda: { x: w * 0.22, y: h * 0.66, speed: 26, angle: 0 },
    owl: { x: w * 0.72, y: h * 0.54, speed: 36, angle: 0 },
  };
  const cfg = layout[id];
  return {
    id,
    x: cfg.x,
    y: cfg.y,
    prevX: cfg.x,
    prevY: cfg.y,
    vx: Math.cos(cfg.angle) * cfg.speed,
    vy: Math.sin(cfg.angle) * cfg.speed * 0.4,
    targetAngle: cfg.angle,
    turnRate: id === 'bear' ? -0.45 : 0.6,
    facing: id === 'otter' || id === 'redpanda' ? 1 : Math.cos(cfg.angle) >= 0 ? 1 : -1,
    action:
      id === 'penguin' || id === 'fox'
        ? 'hockey'
        : id === 'bunny'
          ? 'kite'
          : id === 'otter'
            ? 'fish'
            : id === 'redpanda'
              ? 'roast'
              : id === 'owl'
                ? 'decorate'
                : 'build',
    actionTime: 0,
    actionDuration: 4.5,
    stridePhase: Math.random() * 4,
    blinkTimer: 2 + Math.random() * 2.5,
    blinking: false,
    baseSpeed: cfg.speed,
    trailSway: 0.3,
    stickSwing: 0,
    goalCheerTimer: 0,
    carryingBlock: false,
    carryingOrnament: true,
  };
}

function createSnowflake(w: number, h: number, randomY = true): Snowflake {
  return {
    x: Math.random() * w,
    y: randomY ? Math.random() * h : -8,
    r: 0.9 + Math.random() * 1.9,
    vx: -10 - Math.random() * 16,
    vy: 14 + Math.random() * 22,
    alpha: 0.3 + Math.random() * 0.55,
    wobble: Math.random() * Math.PI * 2,
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.32;
    const a = (i * Math.PI) / 4;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export const FrozenLakeLayer: React.FC<FrozenLakeLayerProps> = ({
  containerRef,
  settings,
  isDark,
  isThawed,
  celebrateTick,
  activityCommand,
  onMoment,
  pondClickSignal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 900, height: 248 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const palette = ICE_PALETTES[settings.palette];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [containerRef]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const simRef = useRef({
    animals: [] as AnimalEntity[],
    underFish: [] as UnderIceFish[],
    puck: {
      x: 440,
      y: 146,
      prevX: 440,
      prevY: 146,
      vx: 72,
      vy: 14,
      hitCooldown: 0,
    } as PuckState,
    kite: {
      x: 460,
      y: 72,
      vx: 0,
      vy: 0,
      angle: 12,
      gustTimer: 0,
    } as KiteState,
    fishing: {
      phase: 'wait',
      timer: 2.0,
      rodBend: 0,
      fishProgress: 0,
      fishCount: 0,
    } as FishingState,
    igloo: {
      blocksPlaced: 8,
      phase: 'fetch',
      timer: 0,
    } as IglooState,
    campfire: {
      mallowToast: 0.2,
      emberTimer: 0,
      toastDir: 1,
    } as CampfireState,
    tree: {
      decorations: 5,
      timer: 0,
    } as TreeState,
    trails: [] as TrailSegment[],
    snow: [] as Snowflake[],
    sparkles: [] as Sparkle[],
    ripples: [] as Ripple[],
    cracks: [] as CrackLine[],
    cracksSize: { w: 0, h: 0 },
    callout: null as Callout | null,
    calloutTimer: 0,
    nextCalloutId: 1,
    totalTime: 0,
    flurryTimer: 0,
    lastCommandId: 0,
    lastCelebrate: 0,
    lastClickId: 0,
    initialized: false,
  });

  const [, setRenderTick] = useState(0);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const onMomentRef = useRef(onMoment);
  onMomentRef.current = onMoment;

  const getVisibleAnimalIds = (scene: LakeSettings['scene']): AnimalId[] => {
    if (scene === 'hockey') return ['penguin', 'fox'];
    if (scene === 'kiting') return ['bunny'];
    if (scene === 'fishing') return ['otter'];
    if (scene === 'igloo') return ['bear'];
    if (scene === 'campfire') return ['redpanda'];
    if (scene === 'tree') return ['owl'];
    return ANIMAL_ORDER;
  };

  // Balanced station coordinates across wide horizontal pond (all clear of text labels!)
  const getStations = (w: number, h: number) => {
    const midY = Math.max(122, Math.min(h - 60, h * 0.62));
    const singleMode = settingsRef.current.scene !== 'all';

    if (singleMode) {
      return {
        otterX: w * 0.44,
        otterY: midY + 4,
        holeX: w * 0.44 + 50,
        holeY: midY + 4,
        pandaX: w * 0.44,
        pandaY: midY + 6,
        fireX: w * 0.44 + 44,
        fireY: midY + 8,
        treeX: w * 0.5,
        treeY: midY + 10,
        iglooX: w * 0.56,
        iglooY: midY + 10,
        blockPileX: w * 0.56 - 72,
        blockPileY: midY + 12,
        midY,
      };
    }

    return {
      // Far left: Otter fishing
      otterX: Math.max(58, w * 0.072),
      otterY: midY + 4,
      holeX: Math.max(106, w * 0.072 + 48),
      holeY: midY + 4,
      // Mid-left: Red Panda campfire & marshmallow
      pandaX: Math.max(176, w * 0.215),
      pandaY: midY + 10,
      fireX: Math.max(218, w * 0.215 + 42),
      fireY: midY + 12,
      // Mid-right: Snowy Owl & Christmas tree
      treeX: Math.min(w - 196, w * 0.72),
      treeY: midY + 10,
      // Far right: Polar Bear igloo builder
      iglooX: Math.min(w - 58, w * 0.905),
      iglooY: midY + 10,
      blockPileX: Math.min(w - 122, w * 0.905 - 64),
      blockPileY: midY + 12,
      midY,
    };
  };

  const spawnSparkles = (
    x: number,
    y: number,
    kind: Sparkle['kind'],
    count = 5,
    dirX = 0,
    color?: string
  ) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      if (kind === 'spray' || kind === 'drop') {
        const angle = (dirX >= 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.4;
        const speed = 26 + Math.random() * 52;
        sim.sparkles.push({
          x,
          y: y - 1,
          vx: Math.cos(angle) * speed,
          vy: -16 - Math.random() * 32,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.24,
          size: kind === 'drop' ? 2.1 : 1.4 + Math.random() * 1.5,
          kind,
          color: color ?? (kind === 'drop' ? '#7DD3FC' : '#FFFFFF'),
        });
      } else if (kind === 'ember') {
        sim.sparkles.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y - 8,
          vx: (Math.random() - 0.5) * 14,
          vy: -22 - Math.random() * 24,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          size: 1.5 + Math.random() * 1.4,
          kind,
          color: Math.random() < 0.5 ? '#FBBF24' : '#FB923C',
        });
      } else if (kind === 'star') {
        const a = Math.random() * Math.PI * 2;
        const sp = 18 + Math.random() * 34;
        sim.sparkles.push({
          x,
          y: y - 10,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 12,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.32,
          size: 3.4 + Math.random() * 2.2,
          kind,
          color: color ?? (isDarkRef.current ? '#E0F2FE' : '#FFFFFF'),
        });
      } else {
        sim.sparkles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y - 2,
          vx: (Math.random() - 0.5) * 30,
          vy: -10 - Math.random() * 16,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.26,
          size: 2.8 + Math.random() * 3,
          kind,
          color: '#FFFFFF',
        });
      }
    }
    if (sim.sparkles.length > 110) {
      sim.sparkles.splice(0, sim.sparkles.length - 110);
    }
  };

  const spawnRipple = (x: number, y: number, maxRadius = 46) => {
    simRef.current.ripples.push({
      x,
      y,
      radius: 4,
      maxRadius,
      life: 0,
      maxLife: 0.85,
    });
  };

  const showCallout = (text: string, x: number, y: number) => {
    if (!settingsRef.current.showCallouts) return;
    simRef.current.callout = {
      id: simRef.current.nextCalloutId++,
      text,
      x,
      y,
    };
    simRef.current.calloutTimer = 1.05;
  };

  const triggerFishCatch = (manual = false) => {
    const sim = simRef.current;
    const st = getStations(sizeRef.current.width, sizeRef.current.height);
    sim.fishing.phase = 'catch';
    sim.fishing.timer = 0;
    sim.fishing.fishProgress = 0;
    sim.fishing.rodBend = 1.0;
    sim.fishing.fishCount += 1;
    spawnSparkles(st.holeX, st.holeY, 'drop', 10, -1, '#BAE6FD');
    spawnRipple(st.holeX, st.holeY, 26);
    if (settingsRef.current.soundEnabled) iceAudio.playSplash();
    if (manual) {
      showCallout('Nice catch!', st.holeX - 10, Math.max(66, st.holeY - 46));
      if (onMomentRef.current) onMomentRef.current('Catch fish');
    }
  };

  const placeIglooBlock = (manual = false) => {
    const sim = simRef.current;
    const st = getStations(sizeRef.current.width, sizeRef.current.height);
    sim.igloo.blocksPlaced =
      sim.igloo.blocksPlaced >= TOTAL_IGLOO_BLOCKS ? 2 : sim.igloo.blocksPlaced + 1;
    const done = sim.igloo.blocksPlaced === TOTAL_IGLOO_BLOCKS;
    spawnSparkles(st.iglooX, st.iglooY - 14, 'puff', 7);
    if (done) {
      spawnSparkles(st.iglooX, st.iglooY - 22, 'star', 6, 0, '#FDE68A');
      if (settingsRef.current.soundEnabled) iceAudio.playSparkle(1.05);
    } else if (settingsRef.current.soundEnabled) {
      iceAudio.playSnowBlock();
    }
    if (manual) {
      showCallout(
        done ? 'Igloo glowing!' : 'Block placed',
        st.iglooX - 10,
        Math.max(66, st.iglooY - 48)
      );
      if (onMomentRef.current) onMomentRef.current('Add snow block');
    }
  };

  const decorateTreeNext = (manual = false) => {
    const sim = simRef.current;
    const st = getStations(sizeRef.current.width, sizeRef.current.height);
    sim.tree.decorations =
      sim.tree.decorations >= TREE_ORNAMENTS.length ? 2 : sim.tree.decorations + 1;
    const litStar = sim.tree.decorations === TREE_ORNAMENTS.length;
    spawnSparkles(
      st.treeX,
      st.treeY - (litStar ? 42 : 22),
      'star',
      litStar ? 8 : 4,
      0,
      '#FDE047'
    );
    if (settingsRef.current.soundEnabled) iceAudio.playTreeChime();
    if (manual) {
      showCallout(
        litStar ? 'Star lit!' : 'Decorated!',
        st.treeX,
        Math.max(64, st.treeY - 58)
      );
      if (onMomentRef.current) onMomentRef.current('Decorate tree');
    }
  };

  const toastMarshmallow = (manual = false) => {
    const sim = simRef.current;
    const st = getStations(sizeRef.current.width, sizeRef.current.height);
    sim.campfire.mallowToast =
      sim.campfire.mallowToast >= 0.92 ? 0.1 : Math.min(1, sim.campfire.mallowToast + 0.35);
    spawnSparkles(st.fireX, st.fireY - 4, 'ember', 8);
    if (settingsRef.current.soundEnabled) iceAudio.playCrackle();
    if (manual) {
      showCallout(
        sim.campfire.mallowToast >= 0.9 ? 'Golden toasty!' : 'Toasting…',
        st.fireX,
        Math.max(66, st.fireY - 46)
      );
      if (onMomentRef.current) onMomentRef.current('Toast mallow');
    }
  };

  // Explicit activity triggers
  useEffect(() => {
    if (!activityCommand || activityCommand.id === simRef.current.lastCommandId) return;
    simRef.current.lastCommandId = activityCommand.id;
    const sim = simRef.current;
    const { width, height } = sizeRef.current;

    if (activityCommand.action === 'catchfish') {
      triggerFishCatch(true);
      return;
    }
    if (activityCommand.action === 'buildigloo') {
      placeIglooBlock(true);
      return;
    }
    if (activityCommand.action === 'toastmallow') {
      toastMarshmallow(true);
      return;
    }
    if (activityCommand.action === 'lighttree') {
      decorateTreeNext(true);
      return;
    }
    if (activityCommand.action === 'flurry') {
      sim.flurryTimer = 3.2;
      for (let i = 0; i < 28; i++) {
        const f = createSnowflake(width, height, false);
        f.y = Math.random() * height * 0.4;
        f.vx *= 2.2;
        f.vy *= 1.85;
        sim.snow.push(f);
      }
      showCallout('Snow flurry', width / 2, 70);
      if (settingsRef.current.soundEnabled) iceAudio.playSparkle(1.18);
      if (onMomentRef.current) onMomentRef.current('Snow flurry');
      return;
    }
    if (activityCommand.action === 'kitegust') {
      sim.kite.gustTimer = 2.6;
      sim.kite.vx += (Math.random() < 0.5 ? -1 : 1) * 65;
      sim.kite.vy -= 22;
      sim.flurryTimer = Math.max(sim.flurryTimer, 1.4);
      showCallout('Kite gust', sim.kite.x, Math.max(66, sim.kite.y - 8));
      if (settingsRef.current.soundEnabled) iceAudio.playWindGust();
      if (onMomentRef.current) onMomentRef.current('Kite gust');
      return;
    }
    if (activityCommand.action === 'slapshot') {
      const shooter = sim.animals.find((a) => a.id === 'penguin');
      if (shooter) {
        const shotDir = shooter.x < width / 2 ? 1 : -1;
        shooter.facing = shotDir;
        sim.puck.x = shooter.x + shotDir * 18;
        sim.puck.y = shooter.y - 1;
        sim.puck.vx = shotDir * 215;
        sim.puck.vy = (Math.random() - 0.5) * 34;
        sim.puck.hitCooldown = 0.28;
        shooter.stickSwing = 1.0;
        spawnSparkles(sim.puck.x, sim.puck.y, 'spray', 12, shotDir);
        showCallout('Slap shot!', shooter.x, Math.max(66, shooter.y - 44));
        if (settingsRef.current.soundEnabled) iceAudio.playStickClack(1.2);
        if (onMomentRef.current) onMomentRef.current('Slap shot');
      }
      return;
    }
    if (activityCommand.action === 'spin') {
      const bunny = sim.animals.find((a) => a.id === 'bunny');
      if (bunny) {
        bunny.action = 'spin';
        bunny.actionTime = 0;
        bunny.actionDuration = 1.15;
        spawnSparkles(bunny.x, bunny.y, 'spray', 10, bunny.facing);
        spawnSparkles(bunny.x, bunny.y, 'star', 5);
        showCallout(ACTIVITY_LABELS.spin, bunny.x, Math.max(66, bunny.y - 44));
        if (settingsRef.current.soundEnabled) iceAudio.playSparkle(1.0);
        if (onMomentRef.current) onMomentRef.current('Pirouette');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityCommand]);

  // Send celebration
  useEffect(() => {
    if (celebrateTick === 0 || celebrateTick === simRef.current.lastCelebrate) return;
    simRef.current.lastCelebrate = celebrateTick;
    const sim = simRef.current;
    const { width, height } = sizeRef.current;
    sim.flurryTimer = 2.6;
    sim.kite.gustTimer = 2.0;
    spawnRipple(width / 2, height * 0.58, Math.min(width * 0.34, 175));
    sim.animals.forEach((a) => {
      if (a.id === 'penguin' || a.id === 'fox') a.goalCheerTimer = 1.5;
    });
    triggerFishCatch(false);
    decorateTreeNext(false);
    toastMarshmallow(false);
    showCallout('Sent with cheer!', width / 2, 70);
    if (settingsRef.current.soundEnabled) iceAudio.playSendChime();
    if (onMomentRef.current) onMomentRef.current('Celebration');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrateTick]);

  // Interactive tap on pond stations & submerged fish!
  useEffect(() => {
    if (!pondClickSignal || pondClickSignal.id === simRef.current.lastClickId) return;
    simRef.current.lastClickId = pondClickSignal.id;
    const sim = simRef.current;
    const { x, y } = pondClickSignal;
    const st = getStations(sizeRef.current.width, sizeRef.current.height);
    const scene = settingsRef.current.scene;

    spawnRipple(x, y, 48);
    spawnSparkles(x, y + 4, 'star', 4);
    if (settingsRef.current.soundEnabled) iceAudio.playRipple();

    // Gently startle any submerged fish right beneath the click!
    for (const f of sim.underFish) {
      const dx = f.x - x;
      const dy = f.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 75 && dist > 1) {
        f.vx = (dx / dist) * 52;
        f.vy = (dy / dist) * 16;
        f.dartTimer = 1.2;
      }
    }

    if ((scene === 'all' || scene === 'fishing') && Math.hypot(x - st.holeX, y - st.holeY) < 40) {
      triggerFishCatch(true);
      return;
    }
    if ((scene === 'all' || scene === 'campfire') && Math.hypot(x - st.fireX, y - st.fireY) < 40) {
      toastMarshmallow(true);
      return;
    }
    if ((scene === 'all' || scene === 'tree') && Math.hypot(x - st.treeX, y - st.treeY + 18) < 44) {
      decorateTreeNext(true);
      return;
    }
    if ((scene === 'all' || scene === 'igloo') && Math.hypot(x - st.iglooX, y - st.iglooY + 12) < 46) {
      placeIglooBlock(true);
      return;
    }

    if (scene === 'all' || scene === 'hockey') {
      const dx = x - sim.puck.x;
      const dy = y - sim.puck.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        sim.puck.vx = (dx / dist) * 155;
        sim.puck.vy = (dy / dist) * 60;
        spawnSparkles(sim.puck.x, sim.puck.y, 'spray', 6, dx);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pondClickSignal]);

  // Main 60fps simulation & HiDPI canvas renderer
  useEffect(() => {
    const sim = simRef.current;
    if (!sim.initialized) {
      sim.animals = ANIMAL_ORDER.map((id) =>
        createAnimal(id, sizeRef.current.width, sizeRef.current.height)
      );
      sim.underFish = createUnderIceFish(sizeRef.current.width, sizeRef.current.height);
      sim.snow = Array.from({ length: 28 }, () =>
        createSnowflake(sizeRef.current.width, sizeRef.current.height, true)
      );
      sim.puck.x = sizeRef.current.width * 0.5;
      sim.puck.y = sizeRef.current.height * 0.62;
      sim.puck.prevX = sim.puck.x;
      sim.puck.prevY = sim.puck.y;
      sim.kite.x = sizeRef.current.width * 0.52;
      sim.kite.y = 74;
      sim.initialized = true;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const cfg = settingsRef.current;
      const { width, height } = sizeRef.current;
      const dark = isDarkRef.current;
      const pal = ICE_PALETTES[cfg.palette];
      const paused = cfg.paused || reducedMotionRef.current;

      if (
        Math.abs(sim.cracksSize.w - width) > 2 ||
        Math.abs(sim.cracksSize.h - height) > 2
      ) {
        sim.cracks = generateIceCracks(width, height);
        sim.cracksSize = { w: width, h: height };
      }

      const st = getStations(width, height);
      const visibleIds = getVisibleAnimalIds(cfg.scene);
      const hockeyActive = cfg.scene === 'all' || cfg.scene === 'hockey';
      const kitingActive = cfg.scene === 'all' || cfg.scene === 'kiting';
      const fishingActive = cfg.scene === 'all' || cfg.scene === 'fishing';
      const iglooActive = cfg.scene === 'all' || cfg.scene === 'igloo';
      const campfireActive = cfg.scene === 'all' || cfg.scene === 'campfire';
      const treeActive = cfg.scene === 'all' || cfg.scene === 'tree';

      // Center hockey/kiting ice lane cleanly framed between campfire & Christmas tree!
      const rinkLeft =
        cfg.scene === 'all'
          ? Math.max(st.fireX + 46, width * 0.31)
          : 54;
      const rinkRight =
        cfg.scene === 'all'
          ? Math.min(st.treeX - 48, width * 0.65)
          : width - 54;
      const padTop = 104;
      const padBottom = 56;
      const minY = Math.min(padTop, height * 0.44);
      const maxY = Math.max(minY + 26, height - padBottom);

      if (sim.calloutTimer > 0) {
        sim.calloutTimer -= dt;
        if (sim.calloutTimer <= 0) sim.callout = null;
      }

      if (!paused) {
        sim.totalTime += dt;
        if (sim.flurryTimer > 0) sim.flurryTimer -= dt;

        // Under-ice fish lazy swimming beneath the glass!
        for (const f of sim.underFish) {
          f.phase += dt * (f.dartTimer > 0 ? 14 : 4.2);
          if (f.dartTimer > 0) {
            f.dartTimer -= dt;
            f.vx *= Math.pow(0.45, dt);
            f.vy *= Math.pow(0.45, dt);
          } else {
            // Soft cruise pace
            const targetSp = 12 + (f.size % 5);
            const curSp = Math.hypot(f.vx, f.vy);
            if (curSp < 6) f.vx = f.vx >= 0 ? targetSp : -targetSp;
            f.vy += Math.sin(sim.totalTime * 0.7 + f.size) * 2.5 * dt;
            f.vy *= 0.96;
          }
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (f.x < 40) {
            f.x = 40;
            f.vx = Math.abs(f.vx);
          } else if (f.x > width - 40) {
            f.x = width - 40;
            f.vx = -Math.abs(f.vx);
          }
          if (f.y < 76) {
            f.y = 76;
            f.vy = Math.abs(f.vy);
          } else if (f.y > height - 48) {
            f.y = height - 48;
            f.vy = -Math.abs(f.vy);
          }
        }

        // Falling snow
        const targetSnow = Math.round(
          (sim.flurryTimer > 0 ? 58 : 24) * cfg.snowfall
        );
        while (sim.snow.length < targetSnow) {
          sim.snow.push(createSnowflake(width, height, false));
        }
        if (sim.snow.length > targetSnow + 14 && sim.flurryTimer <= 0) {
          sim.snow.length = targetSnow + 6;
        }
        const windBoost = sim.flurryTimer > 0 ? 2.15 : 1.0;
        for (const f of sim.snow) {
          f.wobble += dt * 1.9;
          f.x += (f.vx * windBoost + Math.sin(f.wobble) * 11) * dt;
          f.y += f.vy * windBoost * dt;
          if (f.y > height + 10 || f.x < -12) {
            f.x = Math.random() * (width + 44);
            f.y = -8;
          }
        }

        // Campfire embers & gently toasting marshmallow
        if (campfireActive) {
          sim.campfire.emberTimer -= dt;
          if (sim.campfire.emberTimer <= 0) {
            spawnSparkles(st.fireX, st.fireY, 'ember', 1);
            sim.campfire.emberTimer = 0.28 + Math.random() * 0.26;
          }
          sim.campfire.mallowToast += sim.campfire.toastDir * 0.045 * dt;
          if (sim.campfire.mallowToast >= 1) {
            sim.campfire.mallowToast = 1;
            sim.campfire.toastDir = -1;
          } else if (sim.campfire.mallowToast <= 0.1) {
            sim.campfire.mallowToast = 0.1;
            sim.campfire.toastDir = 1;
          }
        }

        // Snowy owl decorating tree autonomously
        if (treeActive) {
          sim.tree.timer += dt;
          if (sim.tree.timer > 4.2) {
            decorateTreeNext(false);
            sim.tree.timer = 0;
          }
        }

        // Ice fishing cycle
        if (fishingActive) {
          const fi = sim.fishing;
          fi.timer += dt;
          if (fi.phase === 'wait') {
            fi.rodBend += (0.05 + Math.sin(sim.totalTime * 2.2) * 0.04 - fi.rodBend) * dt * 4;
            if (fi.timer > 3.8) {
              fi.phase = 'bite';
              fi.timer = 0;
              spawnRipple(st.holeX, st.holeY, 20);
            }
          } else if (fi.phase === 'bite') {
            fi.rodBend = 0.55 + Math.sin(sim.totalTime * 22) * 0.25;
            if (fi.timer > 1.1) triggerFishCatch(false);
          } else if (fi.phase === 'catch') {
            fi.fishProgress = Math.min(1, fi.timer / 1.05);
            fi.rodBend = 0.95 * (1 - fi.fishProgress);
            if (fi.fishProgress >= 1) {
              fi.phase = 'wait';
              fi.timer = 0;
            }
          }
        }

        // Igloo builder cycle
        if (iglooActive) {
          const ig = sim.igloo;
          const bear = sim.animals.find((a) => a.id === 'bear');
          if (bear) {
            ig.timer += dt;
            if (bear.action === 'cocoa') {
              bear.actionTime += dt;
              if (bear.actionTime > bear.actionDuration) {
                bear.action = 'build';
                bear.actionTime = 0;
                ig.phase = 'fetch';
                ig.timer = 0;
              }
            } else {
              bear.action = 'build';
              if (ig.phase === 'fetch') {
                const dx = st.blockPileX - bear.x;
                const dy = st.blockPileY - bear.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 6) {
                  bear.facing = dx >= 0 ? 1 : -1;
                  bear.x += (dx / dist) * 30 * cfg.speed * dt;
                  bear.y += (dy / dist) * 18 * cfg.speed * dt;
                  bear.stridePhase += 3.5 * dt;
                } else {
                  bear.carryingBlock = true;
                  ig.phase = 'place';
                  ig.timer = 0;
                }
              } else if (ig.phase === 'place') {
                const targetX = st.iglooX - 28;
                const dx = targetX - bear.x;
                const dy = st.iglooY - bear.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 6) {
                  bear.facing = dx >= 0 ? 1 : -1;
                  bear.x += (dx / dist) * 28 * cfg.speed * dt;
                  bear.y += (dy / dist) * 18 * cfg.speed * dt;
                  bear.stridePhase += 3.2 * dt;
                } else {
                  bear.carryingBlock = false;
                  placeIglooBlock(false);
                  if (ig.blocksPlaced >= TOTAL_IGLOO_BLOCKS) {
                    ig.phase = 'admire';
                    ig.timer = 0;
                    bear.facing = 1;
                    bear.action = 'cocoa';
                    bear.actionTime = 0;
                    bear.actionDuration = 4.2;
                  } else {
                    ig.phase = 'fetch';
                    ig.timer = 0;
                  }
                }
              } else if (ig.phase === 'admire' && ig.timer > 5.0) {
                ig.phase = 'fetch';
                ig.timer = 0;
              }
            }
          }
        }

        // Hockey puck physics
        if (hockeyActive && rinkRight - rinkLeft > 60) {
          const p = sim.puck;
          p.prevX = p.x;
          p.prevY = p.y;
          if (p.hitCooldown > 0) p.hitCooldown -= dt;

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(0.76, dt);
          p.vy *= Math.pow(0.76, dt);

          if (p.x < rinkLeft) {
            p.x = rinkLeft;
            p.vx = Math.abs(p.vx) * 0.8 + 38;
            spawnSparkles(p.x, p.y, 'spray', 6, 1);
            const fox = sim.animals.find((a) => a.id === 'fox');
            if (fox && fox.goalCheerTimer <= 0) fox.goalCheerTimer = 1.25;
          } else if (p.x > rinkRight) {
            p.x = rinkRight;
            p.vx = -Math.abs(p.vx) * 0.8 - 38;
            spawnSparkles(p.x, p.y, 'spray', 6, -1);
            const pen = sim.animals.find((a) => a.id === 'penguin');
            if (pen && pen.goalCheerTimer <= 0) pen.goalCheerTimer = 1.25;
          }
          if (p.y < minY + 4) {
            p.y = minY + 4;
            p.vy = Math.abs(p.vy) * 0.8;
          } else if (p.y > maxY + 4) {
            p.y = maxY + 4;
            p.vy = -Math.abs(p.vy) * 0.8;
          }

          if (cfg.showTrails && Math.hypot(p.x - p.prevX, p.y - p.prevY) > 1.2) {
            sim.trails.push({
              x1: p.prevX,
              y1: p.prevY,
              x2: p.x,
              y2: p.y,
              age: 0,
              maxAge: 0.72,
              width: 2.1,
              isPuck: true,
            });
          }
        }

        // Update animals
        const activeList = sim.animals.filter((a) => visibleIds.includes(a.id));
        for (const a of activeList) {
          a.blinkTimer -= dt;
          if (a.blinkTimer <= 0) {
            a.blinking = !a.blinking;
            a.blinkTimer = a.blinking ? 0.14 : 2.6 + Math.random() * 2.4;
          }

          if (a.id === 'otter' && fishingActive) {
            a.x = st.otterX;
            a.y = st.otterY;
            a.facing = 1;
            a.action = 'fish';
            continue;
          }
          if (a.id === 'redpanda' && campfireActive) {
            a.x = st.pandaX;
            a.y = st.pandaY;
            a.facing = 1;
            a.action = 'roast';
            continue;
          }
          if (a.id === 'owl' && treeActive) {
            // Gently hover/flutter in a graceful oval beside the Christmas tree!
            a.x = st.treeX + Math.cos(sim.totalTime * 1.1) * 28;
            a.y = st.treeY - 8 + Math.sin(sim.totalTime * 1.8) * 10;
            a.facing = a.x > st.treeX ? -1 : 1;
            a.action = 'decorate';
            a.carryingOrnament = sim.tree.decorations < TREE_ORNAMENTS.length;
            continue;
          }
          if (a.id === 'bear' && iglooActive) {
            continue;
          }

          a.prevX = a.x;
          a.prevY = a.y;
          a.actionTime += dt;
          a.stickSwing *= Math.pow(0.03, dt);
          if (a.goalCheerTimer > 0) a.goalCheerTimer -= dt;

          const u = Math.min(1, a.actionTime / Math.max(0.01, a.actionDuration));
          let speed = a.baseSpeed * cfg.speed;
          const isHockeyPlayer = hockeyActive && (a.id === 'penguin' || a.id === 'fox');

          if (isHockeyPlayer) {
            a.action = 'hockey';
            const sideBias = a.id === 'penguin' ? -18 : 18;
            const tx = sim.puck.x + sideBias;
            const ty = sim.puck.y + (a.id === 'penguin' ? -2 : 2);
            const dx = tx - a.x;
            const dy = ty - a.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 6) {
              a.targetAngle = Math.atan2(dy, dx);
              speed = Math.min(a.baseSpeed * 1.45 * cfg.speed, dist * 2.3 + 22);
            } else {
              speed = 18;
            }

            const puckDist = Math.hypot(sim.puck.x - a.x, sim.puck.y - a.y);
            if (puckDist < 28 && sim.puck.hitCooldown <= 0) {
              const targetGoalX = a.id === 'penguin' ? rinkRight : rinkLeft;
              const shotDir = targetGoalX > a.x ? 1 : -1;
              a.facing = shotDir;
              a.stickSwing = 1.0;
              const power = 125 + Math.random() * 90;
              sim.puck.vx = shotDir * power;
              sim.puck.vy = (st.midY - sim.puck.y) * 0.75 + (Math.random() - 0.5) * 44;
              sim.puck.hitCooldown = 0.65;
              spawnSparkles(sim.puck.x, sim.puck.y, 'spray', 10, shotDir);
              if (cfg.soundEnabled) iceAudio.playStickClack(0.9);
            }
          } else if (a.id === 'bunny' && kitingActive && a.action !== 'spin') {
            a.action = 'kite';
            a.targetAngle = Math.sin(sim.totalTime * 0.55) > 0 ? 0.05 : Math.PI - 0.05;
            speed = 38 * cfg.speed;
          } else if (a.action === 'spin') {
            speed *= 0.2;
          }

          if (speed > 0) {
            const tvx = Math.cos(a.targetAngle) * speed;
            const tvy = Math.sin(a.targetAngle) * speed * 0.5;
            a.vx += (tvx - a.vx) * Math.min(1, dt * 4.2);
            a.vy += (tvy - a.vy) * Math.min(1, dt * 4.2);
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            if (Math.abs(a.vx) > 4) a.facing = a.vx > 0 ? 1 : -1;
            a.stridePhase += (speed / 10.5) * dt;
          }

          if (a.x < rinkLeft) {
            a.x = rinkLeft;
            a.vx = Math.abs(a.vx) * 0.6;
            a.targetAngle = 0;
          } else if (a.x > rinkRight) {
            a.x = rinkRight;
            a.vx = -Math.abs(a.vx) * 0.6;
            a.targetAngle = Math.PI;
          }
          if (a.y < minY) {
            a.y = minY;
            a.vy = Math.abs(a.vy) * 0.6;
          } else if (a.y > maxY) {
            a.y = maxY;
            a.vy = -Math.abs(a.vy) * 0.6;
          }

          if (cfg.showTrails && (a.action === 'hockey' || a.action === 'kite' || a.action === 'spin')) {
            const moved = Math.hypot(a.x - a.prevX, a.y - a.prevY);
            if (moved > 0.6 && moved < 28) {
              sim.trails.push({
                x1: a.prevX,
                y1: a.prevY,
                x2: a.x,
                y2: a.y,
                age: 0,
                maxAge: 6.0 * cfg.trailFade,
                width: 1.5,
              });
            }
          }

          if (a.action === 'spin' && u >= 1) {
            a.action = kitingActive && a.id === 'bunny' ? 'kite' : 'glide';
            a.actionTime = 0;
          }
        }

        // Soaring kite
        if (kitingActive) {
          const bunny = sim.animals.find((a) => a.id === 'bunny');
          if (bunny) {
            const k = sim.kite;
            if (k.gustTimer > 0) k.gustTimer -= dt;
            const gustLift = k.gustTimer > 0 ? 12 : 0;
            const windDir = bunny.facing * -1;
            const targetKX = Math.max(
              Math.max(rinkLeft + 10, width * 0.4),
              Math.min(Math.min(width - 60, rinkRight + 40), bunny.x + windDir * 36 + Math.sin(sim.totalTime * 1.9) * 14)
            );
            const targetKY = Math.max(
              62,
              Math.min(92, 76 - gustLift + Math.cos(sim.totalTime * 2.4) * 7)
            );
            k.vx += (targetKX - k.x) * 4.2 * dt;
            k.vy += (targetKY - k.y) * 4.2 * dt;
            k.vx *= 0.88;
            k.vy *= 0.88;
            k.x += k.vx * dt;
            k.y += k.vy * dt;
            k.angle = Math.max(-24, Math.min(24, k.vx * 0.42 + Math.sin(sim.totalTime * 3.1) * 7));
          }
        }

        // Age trails, sparkles & ripples
        for (let i = sim.trails.length - 1; i >= 0; i--) {
          sim.trails[i].age += dt;
          if (sim.trails[i].age >= sim.trails[i].maxAge) sim.trails.splice(i, 1);
        }
        if (sim.trails.length > 520) sim.trails.splice(0, sim.trails.length - 520);

        for (let i = sim.sparkles.length - 1; i >= 0; i--) {
          const sp = sim.sparkles[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sim.sparkles.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          if (sp.kind === 'spray' || sp.kind === 'drop') sp.vy += 120 * dt;
          else if (sp.kind === 'ember') sp.vx += Math.sin(sim.totalTime * 6 + i) * 18 * dt;
          else {
            sp.vx *= 0.94;
            sp.vy *= 0.94;
          }
        }

        for (let i = sim.ripples.length - 1; i >= 0; i--) {
          const rp = sim.ripples[i];
          rp.life += dt;
          if (rp.life >= rp.maxLife) {
            sim.ripples.splice(i, 1);
            continue;
          }
          const t = rp.life / rp.maxLife;
          rp.radius = 4 + (rp.maxRadius - 4) * (1 - Math.pow(1 - t, 3));
        }
      }

      // === RENDER HIDPI CANVAS ===
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const tw = Math.max(1, Math.round(width * dpr));
        const th = Math.max(1, Math.round(height * dpr));
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);

          // 1. TRANSLUCENT SUBMERGED FISH swimming silently below the thick frozen lake!
          ctx.save();
          for (const f of sim.underFish) {
            const dir = f.vx >= 0 ? 1 : -1;
            const wag = Math.sin(f.phase) * 0.25;
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.scale(dir, 1);
            ctx.rotate(wag * 0.2);
            ctx.globalAlpha = dark ? f.alpha : f.alpha * 0.85;
            ctx.fillStyle = dark ? '#7DD3FC' : '#38BDF8';
            // Soft silhouette fish body
            ctx.beginPath();
            ctx.ellipse(0, 0, f.size, f.size * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
            // Wiggling tail fin
            const tailY = Math.sin(f.phase) * f.size * 0.28;
            ctx.beginPath();
            ctx.moveTo(-f.size * 0.75, 0);
            ctx.lineTo(-f.size * 1.42, -f.size * 0.4 + tailY);
            ctx.lineTo(-f.size * 1.42, f.size * 0.4 + tailY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();

          // 2. Subsurface ice cloud mottling over fish
          const cloudColor = dark ? pal.cloudDark : pal.cloudLight;
          const patches = [
            { x: width * 0.2, y: height * 0.36, r: 105 },
            { x: width * 0.5, y: height * 0.68, r: 130 },
            { x: width * 0.8, y: height * 0.38, r: 105 },
          ];
          for (const patch of patches) {
            const g = ctx.createRadialGradient(patch.x, patch.y, 4, patch.x, patch.y, patch.r);
            g.addColorStop(0, cloudColor);
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(patch.x, patch.y, patch.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // 3. Subtle pond-hockey rink markings
          if (hockeyActive && rinkRight - rinkLeft > 80) {
            const midX = (rinkLeft + rinkRight) / 2;
            ctx.save();
            ctx.strokeStyle = dark
              ? 'rgba(186, 230, 253, 0.16)'
              : 'rgba(255, 255, 255, 0.52)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([5, 6]);
            ctx.beginPath();
            ctx.moveTo(midX, minY - 4);
            ctx.lineTo(midX, maxY + 10);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.ellipse(midX, st.midY, 26, 12, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // 4. Branching crystalline ice cracks
          if (cfg.showFrost) {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const crackColor = dark ? pal.crackDark : pal.crackLight;
            for (const c of sim.cracks) {
              if (c.points.length < 2) continue;
              ctx.globalAlpha = c.alpha;
              ctx.strokeStyle = crackColor;
              ctx.lineWidth = c.width;
              ctx.beginPath();
              ctx.moveTo(c.points[0].x, c.points[0].y);
              for (let i = 1; i < c.points.length; i++) {
                ctx.lineTo(c.points[i].x, c.points[i].y);
              }
              ctx.stroke();
            }
            ctx.restore();
          }

          // 5. Curved skate & puck trails
          if (cfg.showTrails) {
            ctx.lineCap = 'round';
            const trailBase = dark ? pal.trailDark : pal.trailLight;
            for (const seg of sim.trails) {
              const alpha = Math.max(0, 1 - seg.age / seg.maxAge);
              ctx.globalAlpha = alpha * (seg.isPuck ? 0.55 : 0.78);
              ctx.strokeStyle = trailBase;
              ctx.lineWidth = seg.width;
              ctx.beginPath();
              ctx.moveTo(seg.x1, seg.y1);
              ctx.lineTo(seg.x2, seg.y2);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }

          // 6. Click ripples
          for (const rp of sim.ripples) {
            const alpha = Math.max(0, 1 - rp.life / rp.maxLife);
            ctx.strokeStyle = dark
              ? `rgba(224, 242, 254, ${alpha * 0.65})`
              : `rgba(255, 255, 255, ${alpha * 0.9})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.42, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 7. Sparkles, spray, drops, embers & puffs
          for (const sp of sim.sparkles) {
            const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
            ctx.globalAlpha = alpha;
            if (sp.kind === 'star') {
              ctx.fillStyle = sp.color;
              drawFourPointStar(ctx, sp.x, sp.y, sp.size * (0.55 + alpha * 0.5));
            } else if (sp.kind === 'spray' || sp.kind === 'drop' || sp.kind === 'ember') {
              ctx.fillStyle = sp.color;
              ctx.beginPath();
              ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = '#FFFFFF';
              ctx.globalAlpha = alpha * 0.65;
              ctx.beginPath();
              ctx.arc(sp.x, sp.y, sp.size * (1.2 - alpha * 0.3), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;

          // 8. Snowflakes
          if (cfg.snowfall > 0) {
            ctx.fillStyle = dark ? '#F0F9FF' : '#FFFFFF';
            for (const f of sim.snow) {
              ctx.globalAlpha = f.alpha;
              ctx.beginPath();
              ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
        }
      }

      setRenderTick((t) => (t + 1) % 100000);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const sim = simRef.current;
  const st = getStations(size.width, size.height);
  const visibleIds = getVisibleAnimalIds(settings.scene);
  const hockeyActive = settings.scene === 'all' || settings.scene === 'hockey';
  const kitingActive = settings.scene === 'all' || settings.scene === 'kiting';
  const fishingActive = settings.scene === 'all' || settings.scene === 'fishing';
  const iglooActive = settings.scene === 'all' || settings.scene === 'igloo';
  const campfireActive = settings.scene === 'all' || settings.scene === 'campfire';
  const treeActive = settings.scene === 'all' || settings.scene === 'tree';

  const activeAnimals = sim.animals
    .filter((a) => visibleIds.includes(a.id))
    .sort((a, b) => a.y - b.y);

  const bunny = sim.animals.find((a) => a.id === 'bunny');
  const otter = sim.animals.find((a) => a.id === 'otter');

  const pondOpacity = isThawed
    ? settings.pondMode === 'always'
      ? 0.45
      : 0.1
    : 1;

  const animalOpacity = isThawed
    ? settings.pondMode === 'always'
      ? 0.56
      : 0.06
    : 1;

  const fp = sim.fishing.fishProgress;
  const fishX = st.holeX - fp * 44;
  const fishY = st.holeY - Math.sin(fp * Math.PI) * 34;

  const rodTipX = (otter?.x ?? st.otterX) + 8 + (27 - sim.fishing.rodBend * 4);
  const rodTipY = (otter?.y ?? st.otterY) - 13 + (-24 + sim.fishing.rodBend * 18);

  const flamePulse = 1 + Math.sin(sim.totalTime * 11) * 0.12;
  const starLit = sim.tree.decorations >= TREE_ORNAMENTS.length;

  return (
    <div
      className="pointer-events-none absolute inset-0 rounded-[23px] overflow-hidden select-none transition-opacity duration-500 ease-out"
      style={{ opacity: pondOpacity }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{ background: isDark ? palette.bgDark : palette.bgLight }}
      />

      {settings.showFrost && (
        <div
          className="absolute inset-0 rounded-[23px]"
          style={{
            boxShadow: isDark
              ? `inset 0 0 38px ${palette.rimDark}, inset 0 0 12px rgba(240, 249, 255, 0.48)`
              : `inset 0 0 34px ${palette.rimLight}, inset 0 0 10px rgba(255, 255, 255, 0.92)`,
          }}
        />
      )}

      <div
        className="absolute inset-0 animate-ice-sheen"
        style={{
          background: `linear-gradient(112deg, transparent 20%, ${
            isDark ? palette.sheenDark : palette.sheenLight
          } 40%, transparent 54%, ${
            isDark ? palette.sheenDark : palette.sheenLight
          } 68%, transparent 86%)`,
          opacity: 0.72,
        }}
      />

      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      <svg
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="absolute inset-0 block transition-opacity duration-500"
        style={{ opacity: animalOpacity }}
      >
        {/* === ICE FISHING HOLE & OTTER PROPS === */}
        {fishingActive && (
          <g>
            <ellipse cx={st.holeX} cy={st.holeY + 2} rx={15} ry={6} fill={isDark ? 'rgba(224,242,254,0.65)' : '#FFFFFF'} />
            <ellipse cx={st.holeX} cy={st.holeY + 2} rx={11.8} ry={4.4} fill="#0B2239" stroke={isDark ? '#7DD3FC' : '#38BDF8'} strokeWidth={1.1} />
            <ellipse
              cx={st.holeX}
              cy={st.holeY + 2}
              rx={3.5 + (Math.sin(sim.totalTime * 3) * 0.5 + 0.5) * 5.5}
              ry={1.3 + (Math.sin(sim.totalTime * 3) * 0.5 + 0.5) * 2}
              fill="none"
              stroke="rgba(186,230,253,0.55)"
              strokeWidth={0.9}
            />
            <g transform={`translate(${st.otterX}, ${st.otterY})`}>
              <line x1={-6} y1={-5} x2={-8} y2={2} stroke="#78350F" strokeWidth={2.2} strokeLinecap="round" />
              <line x1={6} y1={-5} x2={8} y2={2} stroke="#78350F" strokeWidth={2.2} strokeLinecap="round" />
              <rect x={-9} y={-7.5} width={18} height={3.5} rx={1.2} fill="#B45309" stroke="#451A03" strokeWidth={0.7} />
            </g>
            <g transform={`translate(${st.otterX - 22}, ${st.otterY + 2})`}>
              {sim.fishing.fishCount > 0 && (
                <path d="M -2 -8 Q -6 -15 -1 -16 Q 2 -12 3 -8 Z" fill="#93C5FD" stroke="#1E293B" strokeWidth={0.7} />
              )}
              <path d="M -5.2 -8.5 L 5.2 -8.5 L 4.3 1 L -4.3 1 Z" fill="#EF4444" stroke="#1E293B" strokeWidth={0.8} strokeLinejoin="round" />
              <ellipse cx={0} cy={-8.5} rx={5.2} ry={1.5} fill="#FCA5A5" stroke="#1E293B" strokeWidth={0.7} />
            </g>
            <line
              x1={rodTipX}
              y1={rodTipY}
              x2={st.holeX}
              y2={st.holeY + 2 + Math.sin(sim.totalTime * 4) * 1.1}
              stroke="rgba(241, 245, 249, 0.78)"
              strokeWidth={0.95}
            />
            <circle cx={st.holeX} cy={st.holeY + 1 + sim.fishing.rodBend * 2} r={2.3} fill="#EF4444" stroke="#FFFFFF" strokeWidth={0.8} />
            {sim.fishing.phase === 'catch' && (
              <g transform={`translate(${fishX}, ${fishY}) rotate(${-50 + fp * 120})`}>
                <path d="M -6 0 Q 0 -5 6 0 Q 0 5 -6 0 Z" fill="#BAE6FD" stroke="#0F172A" strokeWidth={0.85} />
                <polygon points="5,0 9.5,-3.5 9.5,3.5" fill="#7DD3FC" stroke="#0F172A" strokeWidth={0.7} />
                <circle cx={-2.5} cy={-1} r={0.8} fill="#0F172A" />
              </g>
            )}
          </g>
        )}

        {/* === COZY CAMPFIRE & WARM GLOW === */}
        {campfireActive && (
          <g transform={`translate(${st.fireX}, ${st.fireY})`}>
            {/* Warm flickering light pool cast on the frozen ice */}
            <ellipse
              cx={0}
              cy={1}
              rx={30 * flamePulse}
              ry={12 * flamePulse}
              fill="rgba(251, 146, 60, 0.25)"
            />
            <ellipse cx={0} cy={1} rx={15} ry={6} fill="rgba(253, 224, 71, 0.22)" />
            {/* Tiny log stool behind panda */}
            <ellipse cx={-42} cy={-3} rx={8} ry={3.2} fill="#78350F" opacity={0.85} />
            {/* Stone ring */}
            <circle cx={-10} cy={2} r={2.6} fill="#64748B" />
            <circle cx={-4} cy={4} r={2.8} fill="#475569" />
            <circle cx={3} cy={4} r={2.6} fill="#64748B" />
            <circle cx={9} cy={2} r={2.6} fill="#475569" />
            {/* Crossed firewood logs */}
            <line x1={-9} y1={1} x2={9} y2={-4} stroke="#78350F" strokeWidth={3.6} strokeLinecap="round" />
            <line x1={-9} y1={-4} x2={9} y2={1} stroke="#92400E" strokeWidth={3.6} strokeLinecap="round" />
            {/* Flickering campfire flames */}
            <g transform={`scale(${0.96 + Math.sin(sim.totalTime * 13) * 0.06}, ${flamePulse})`}>
              <path
                d="M -7 -1 C -9 -10 -3 -15 0 -22 C 3 -15 9 -10 7 -1 Z"
                fill="#EA580C"
              />
              <path
                d="M -4.5 -1 C -5.5 -8 -2 -12 0 -17 C 2 -12 5.5 -8 4.5 -1 Z"
                fill="#FACC15"
              />
              <path d="M -2 -1 C -2.5 -5 0 -9 0 -10 C 0 -9 2.5 -5 2 -1 Z" fill="#FEF9C3" />
            </g>
          </g>
        )}

        {/* === TWINKLING PINE CHRISTMAS TREE === */}
        {treeActive && (
          <g transform={`translate(${st.treeX}, ${st.treeY})`}>
            {/* Soft shadow under tree */}
            <ellipse cx={0} cy={2} rx={22} ry={5.5} fill={isDark ? 'rgba(0,0,0,0.36)' : 'rgba(15,23,42,0.14)'} />
            {/* Golden tree glow when star is lit */}
            {starLit && (
              <circle cx={0} cy={-44} r={16} fill="rgba(253, 224, 71, 0.28)" />
            )}
            {/* Trunk */}
            <rect x={-3.5} y={-8} width={7} height={9} rx={1.2} fill="#78350F" stroke="#451A03" strokeWidth={0.7} />
            {/* Layered snow-dusted pine boughs */}
            <polygon points="-21,-7 21,-7 0,-26" fill="#15803D" stroke="#052E16" strokeWidth={0.85} strokeLinejoin="round" />
            <polygon points="-16,-18 16,-18 0,-36" fill="#16A34A" stroke="#052E16" strokeWidth={0.85} strokeLinejoin="round" />
            <polygon points="-11,-28 11,-28 0,-43" fill="#22C55E" stroke="#052E16" strokeWidth={0.85} strokeLinejoin="round" />
            {/* Soft snow highlights on branch tips */}
            <path d="M -18 -7 L -10 -7 M 11 -7 L 18 -7 M -12 -18 L -6 -18 M 7 -18 L 13 -18" stroke="rgba(255,255,255,0.65)" strokeWidth={1.6} strokeLinecap="round" />
            {/* Progressive hanging ornaments & twinkling fairy lights */}
            {TREE_ORNAMENTS.slice(0, sim.tree.decorations).map((orn, idx) => {
              const isLight = orn.color === '#FEF08A';
              const twinkle = isLight ? 0.55 + Math.sin(sim.totalTime * 6 + idx) * 0.45 : 1;
              return (
                <circle
                  key={idx}
                  cx={orn.x}
                  cy={orn.y}
                  r={isLight ? 1.8 : 2.6}
                  fill={orn.color}
                  opacity={twinkle}
                  stroke={isLight ? 'none' : '#0F172A'}
                  strokeWidth={0.5}
                />
              );
            })}
            {/* Golden star topper */}
            <path
              d="M 0 -50 L 1.8 -45.5 L 6.5 -45 L 2.8 -42 L 3.8 -37.5 L 0 -40 L -3.8 -37.5 L -2.8 -42 L -6.5 -45 L -1.8 -45.5 Z"
              fill={starLit ? '#FACC15' : '#94A3B8'}
              stroke="#0F172A"
              strokeWidth={0.6}
              opacity={starLit ? 1 : 0.65}
            />
          </g>
        )}

        {/* === SNOW IGLOO & BLOCK PILE === */}
        {iglooActive && (
          <g>
            <g transform={`translate(${st.blockPileX}, ${st.blockPileY})`}>
              <rect x={-12} y={-7} width={11} height={6.5} rx={1.6} fill="#F0F9FF" stroke={isDark ? '#7DD3FC' : '#64748B'} strokeWidth={0.95} />
              <rect x={0} y={-7} width={11} height={6.5} rx={1.6} fill="#E0F2FE" stroke={isDark ? '#7DD3FC' : '#64748B'} strokeWidth={0.95} />
              <rect x={-6} y={-13.5} width={11} height={6.5} rx={1.6} fill="#FFFFFF" stroke={isDark ? '#7DD3FC' : '#64748B'} strokeWidth={0.95} />
            </g>
            <g transform={`translate(${st.iglooX}, ${st.iglooY})`}>
              <ellipse cx={0} cy={2} rx={29} ry={6.5} fill={isDark ? 'rgba(0,0,0,0.38)' : 'rgba(15,23,42,0.14)'} />
              {sim.igloo.blocksPlaced >= 8 && (
                <ellipse cx={0} cy={-6} rx={25} ry={11} fill="rgba(251, 191, 36, 0.24)" />
              )}
              {IGLOO_BRICKS.slice(0, sim.igloo.blocksPlaced).map((b, i) => (
                <rect
                  key={i}
                  x={b.x}
                  y={b.y}
                  width={b.w}
                  height={b.h}
                  rx={1.8}
                  fill={i % 2 === 0 ? '#F8FAFC' : '#E0F2FE'}
                  stroke={isDark ? '#7DD3FC' : '#64748B'}
                  strokeWidth={0.95}
                />
              ))}
              {sim.igloo.blocksPlaced >= 4 && (
                <g>
                  <path d="M -7 1 L -7 -9 C -7 -14 7 -14 7 -9 L 7 1 Z" fill="#E0F2FE" stroke={isDark ? '#7DD3FC' : '#64748B'} strokeWidth={1.0} />
                  <path d="M -4.5 1 L -4.5 -8 C -4.5 -11.5 4.5 -11.5 4.5 -8 L 4.5 1 Z" fill={sim.igloo.blocksPlaced >= 8 ? '#F59E0B' : '#1E293B'} opacity={sim.igloo.blocksPlaced >= 8 ? 0.92 : 0.72} />
                  {sim.igloo.blocksPlaced >= 8 && (
                    <circle cx={0} cy={-5} r={2.2} fill="#FEF08A" opacity={0.85} />
                  )}
                </g>
              )}
            </g>
          </g>
        )}

        {/* === SOARING DIAMOND KITE === */}
        {kitingActive && bunny && (
          <g>
            <path
              d={`M ${bunny.x + bunny.facing * 9} ${bunny.y - 18} Q ${
                (bunny.x + sim.kite.x) / 2 - bunny.facing * 12
              } ${(bunny.y + sim.kite.y) / 2 + 10} ${sim.kite.x} ${sim.kite.y + 4}`}
              fill="none"
              stroke={isDark ? 'rgba(241, 245, 249, 0.72)' : 'rgba(51, 65, 85, 0.45)'}
              strokeWidth={1.1}
            />
            <g transform={`translate(${sim.kite.x}, ${sim.kite.y}) rotate(${sim.kite.angle})`}>
              <path
                d={`M 0 12 Q ${Math.sin(sim.totalTime * 6) * 7} 19 ${-12 + Math.cos(sim.totalTime * 5) * 5} 26 Q ${-18 + Math.sin(sim.totalTime * 7) * 4} 31 -22 33`}
                fill="none"
                stroke={isDark ? '#F8FAFC' : '#334155'}
                strokeWidth={1.2}
                strokeLinecap="round"
              />
              <polygon points="-7,19 -3,16 -3,22" fill="#F472B6" />
              <polygon points="-14,25 -10,22 -10,28" fill="#FACC15" />
              <polygon points="0,-12 10,0 0,0" fill="#F43F5E" />
              <polygon points="0,-12 -10,0 0,0" fill="#FACC15" />
              <polygon points="0,12 10,0 0,0" fill="#38BDF8" />
              <polygon points="0,12 -10,0 0,0" fill="#FB923C" />
              <polygon points="0,-12 10,0 0,12 -10,0" fill="none" stroke={isDark ? '#0F172A' : '#1E293B'} strokeWidth={1.15} strokeLinejoin="round" />
            </g>
          </g>
        )}

        {/* === SLIDING HOCKEY PUCK === */}
        {hockeyActive && (
          <g transform={`translate(${sim.puck.x}, ${sim.puck.y})`}>
            <ellipse cx={0} cy={1.8} rx={5.8} ry={2.2} fill="rgba(0,0,0,0.28)" />
            <ellipse cx={0} cy={0} rx={5.2} ry={2.4} fill="#0F172A" stroke={isDark ? '#CBD5E1' : '#334155'} strokeWidth={0.9} />
            <ellipse cx={-0.8} cy={-0.6} rx={2.8} ry={0.9} fill="rgba(255,255,255,0.28)" />
          </g>
        )}

        {/* === ALL 7 CUTE WINTER ANIMALS === */}
        {activeAnimals.map((a) => {
          const u = Math.min(1, a.actionTime / Math.max(0.01, a.actionDuration));
          const airHeight = a.action === 'spin' ? Math.sin(u * Math.PI) * 6 : a.id === 'owl' ? 14 : 0;
          const shadowScale = Math.max(0.45, 1 - airHeight / 42);
          const pose: AnimalPose = {
            facing: a.facing,
            action: a.action,
            actionProgress: u,
            lean:
              a.action === 'hockey' || a.action === 'kite' || a.action === 'build'
                ? Math.max(-9, Math.min(9, a.vx * 0.14 * a.facing))
                : 0,
            airHeight,
            stridePhase: a.stridePhase,
            trailSway: a.trailSway,
            time: sim.totalTime,
            blinking: a.blinking,
            holdingStick: hockeyActive && (a.id === 'penguin' || a.id === 'fox'),
            stickSwing: a.stickSwing,
            holdingKite: kitingActive && a.id === 'bunny',
            holdingRod: fishingActive && a.id === 'otter',
            rodBend: sim.fishing.rodBend,
            carryingBlock: iglooActive && a.id === 'bear' && a.carryingBlock,
            holdingMallow: campfireActive && a.id === 'redpanda',
            mallowToast: sim.campfire.mallowToast,
            carryingOrnament: treeActive && a.id === 'owl' && a.carryingOrnament,
            goalCheer: a.goalCheerTimer > 0,
          };
          return (
            <g key={a.id} transform={`translate(${a.x}, ${a.y})`}>
              <ellipse
                cx={0}
                cy={1}
                rx={12 * shadowScale}
                ry={3.1 * shadowScale}
                fill={isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.18)'}
              />
              <LakeAnimal animal={a.id} pose={pose} isDark={isDark} />
            </g>
          );
        })}
      </svg>

      {sim.callout && settings.showCallouts && !isThawed && (
        <span
          key={sim.callout.id}
          className="animate-trick-callout absolute whitespace-nowrap text-xs font-medium tracking-tight text-slate-800 dark:text-sky-100 drop-shadow-xs"
          style={{
            left: `${Math.min(size.width - 54, Math.max(54, sim.callout.x))}px`,
            top: `${Math.min(size.height - 20, Math.max(46, sim.callout.y))}px`,
          }}
        >
          {sim.callout.text}
        </span>
      )}
    </div>
  );
};
