import React, { useEffect, useRef, useState } from 'react';
import {
  ACTIVITY_LABELS,
  ActivityCommand,
  AnimalId,
  ICE_PALETTES,
  IceAction,
  LakeSettings,
} from '../types';
import { AnimalPose, LakeAnimal, getFishingRodTipOffset } from './LakeAnimal';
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
  kind: 'star' | 'puff' | 'spray' | 'ember' | 'drop' | 'heart';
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
  carryingPack: boolean;
  carryingBucket: boolean;
  carryingOrnament: boolean;
  // Independent roam/visit routine so animals don't sit glued in one spot all day!
  routine: 'work' | 'visit' | 'return';
  routineTimer: number;
  workDuration: number;
  visitTargetX: number;
  visitTargetY: number;
  visitTargetAnimal: AnimalId | null;
  visitSpotTimer: number;
  interactCooldown: number;
  greetingTimer: number;
  greetingFacing: 1 | -1;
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
  phase: 'wait' | 'bite' | 'reel' | 'land';
  timer: number;
  rodBend: number;
  rodLift: number;
  otterLean: number;
  fishX: number;
  fishY: number;
  fishWriggle: number;
  fishVisible: boolean;
  reelEndX: number;
  reelEndY: number;
  fishCount: number;
}

interface IglooState {
  blocksPlaced: number;
  phase: 'fetch' | 'pickup' | 'place' | 'pat' | 'admire';
  timer: number;
}

interface CampfireState {
  mallowToast: number; // 0 white -> 1 toasted golden
  emberTimer: number;
  toastDir: 1 | -1;
}

interface TreeState {
  decorations: number;
  timer: number;
}

interface CampState {
  side: 'left' | 'right';
  targetSide: 'left' | 'right';
  phase: 'stay' | 'pack' | 'travel' | 'setup';
  phaseTimer: number;
  stayDuration: number;
  propScale: number; // 0 packed away -> 1 fully pitched
  iglooScale: number;
  treeScale: number;
  fireScale: number;
  holeScale: number;
  sledX: number;
  sledY: number;
  travelStartX: number;
  travelStartY: number;
  travelDuration: number;
  sledFacing: 1 | -1;
  escortId: 'bunny' | 'penguin' | 'fox';
}

interface SantaState {
  active: boolean;
  dir: 1 | -1;
  progress: number;
  duration: number;
  nextCooldown: number;
  dropAt: number;
  giftDropped: boolean;
  sparkleTimer: number;
}

interface DroppedPresent {
  id: number;
  x: number;
  y: number;
  targetY: number;
  phase: 'falling' | 'landed' | 'opening';
  timer: number;
  swayOffset: number;
  boxColor: string;
  ribbonColor: string;
  openProgress: number;
}

const GIFT_PALETTES: { box: string; ribbon: string }[] = [
  { box: '#DC2626', ribbon: '#FDE047' },
  { box: '#16A34A', ribbon: '#FCA5A5' },
  { box: '#2563EB', ribbon: '#FDE68A' },
  { box: '#9333EA', ribbon: '#FEF3C7' },
  { box: '#D97706', ribbon: '#DC2626' },
];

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

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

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
      x: w * 0.34,
      y: h * 0.66,
      vx: 16,
      vy: 1.5,
      size: 11,
      phase: 0,
      alpha: 0.24,
      dartTimer: 0,
    },
    {
      x: w * 0.62,
      y: h * 0.54,
      vx: -13,
      vy: -1.2,
      size: 8.5,
      phase: 2.1,
      alpha: 0.2,
      dartTimer: 0,
    },
    {
      x: w * 0.48,
      y: h * 0.75,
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
    penguin: { x: w * 0.62, y: h * 0.64, speed: 56, angle: 0.08 },
    fox: { x: w * 0.78, y: h * 0.62, speed: 62, angle: Math.PI - 0.08 },
    bunny: { x: w * 0.7, y: h * 0.56, speed: 40, angle: 0.22 },
    bear: { x: 136, y: h * 0.58, speed: 36, angle: 0 },
    otter: { x: 306, y: h * 0.7, speed: 40, angle: 0 },
    redpanda: { x: 204, y: h * 0.7, speed: 38, angle: 0 },
    owl: { x: 196, y: h * 0.54, speed: 48, angle: 0 },
  };
  const cfg = layout[id];
  const workDurations: Record<AnimalId, number> = {
    penguin: 99,
    fox: 99,
    bunny: 99,
    otter: 24.0,
    redpanda: 20.0,
    bear: 26.0,
    owl: 18.5,
  };
  return {
    id,
    x: cfg.x,
    y: cfg.y,
    prevX: cfg.x,
    prevY: cfg.y,
    vx: Math.cos(cfg.angle) * cfg.speed,
    vy: Math.sin(cfg.angle) * cfg.speed * 0.4,
    targetAngle: cfg.angle,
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
    carryingPack: false,
    carryingBucket: false,
    carryingOrnament: true,
    routine: 'work',
    routineTimer: id === 'redpanda' ? 6.0 : id === 'owl' ? 12.0 : id === 'bear' ? 2.0 : 0,
    workDuration: workDurations[id],
    visitTargetX: cfg.x,
    visitTargetY: cfg.y,
    visitTargetAnimal: null,
    visitSpotTimer: 0,
    interactCooldown: 14 + Math.random() * 14,
    greetingTimer: 0,
    greetingFacing: 1,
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

function drawTinyHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.45);
  ctx.bezierCurveTo(-size, -size * 0.2, -size * 0.95, -size * 1.1, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.95, -size * 1.1, size, -size * 0.2, 0, size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

interface Stations {
  dir: 1 | -1; // +1 when village sits on left shore, -1 when mirrored on right shore
  iglooX: number;
  iglooY: number;
  blockPileX: number;
  blockPileY: number;
  treeX: number;
  treeY: number;
  pandaX: number;
  pandaY: number;
  fireX: number;
  fireY: number;
  otterX: number;
  otterY: number;
  bucketX: number;
  bucketY: number;
  holeX: number;
  holeY: number;
  campCenterX: number;
  campCenterY: number;
  rinkLeft: number;
  rinkRight: number;
  backY: number;
  frontY: number;
  midY: number;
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
  const [size, setSize] = useState({ width: 920, height: 260 });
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
      x: 560,
      y: 162,
      prevX: 560,
      prevY: 162,
      vx: 76,
      vy: 14,
      hitCooldown: 0,
    } as PuckState,
    kite: {
      x: 620,
      y: 74,
      vx: 0,
      vy: 0,
      angle: 12,
      gustTimer: 0,
    } as KiteState,
    fishing: {
      phase: 'wait',
      timer: 1.6,
      rodBend: 0.05,
      rodLift: 0,
      otterLean: 0,
      fishX: 350,
      fishY: 166,
      fishWriggle: 0,
      fishVisible: false,
      reelEndX: 330,
      reelEndY: 112,
      fishCount: 0,
    } as FishingState,
    igloo: {
      blocksPlaced: 8,
      phase: 'fetch',
      timer: 0,
    } as IglooState,
    campfire: {
      mallowToast: 0.25,
      emberTimer: 0,
      toastDir: 1,
    } as CampfireState,
    tree: {
      decorations: 5,
      timer: 0,
    } as TreeState,
    camp: {
      side: 'left',
      targetSide: 'right',
      phase: 'stay',
      phaseTimer: 0,
      stayDuration: 42,
      propScale: 1,
      iglooScale: 1,
      treeScale: 1,
      fireScale: 1,
      holeScale: 1,
      sledX: 160,
      sledY: 148,
      travelStartX: 160,
      travelStartY: 148,
      travelDuration: 11,
      sledFacing: 1,
      escortId: 'bunny',
    } as CampState,
    santa: {
      active: false,
      dir: 1,
      progress: 0,
      duration: 19.5,
      nextCooldown: 9.0,
      dropAt: 0.48,
      giftDropped: false,
      sparkleTimer: 0,
    } as SantaState,
    presents: [] as DroppedPresent[],
    nextPresentId: 1,
    socialCooldown: 9.0,
    visitGlobalCooldown: 5.5,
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

  // Cozy clustered winter village where igloo, Christmas tree, campfire & fishing hole sit right together!
  const getStations = (
    w: number,
    h: number,
    sideOverride?: 'left' | 'right'
  ): Stations => {
    const side = sideOverride ?? simRef.current.camp.side;
    const dir: 1 | -1 = side === 'left' ? 1 : -1;
    const backY = Math.max(106, Math.min(h - 92, h * 0.51));
    const frontY = Math.max(backY + 34, Math.min(h - 56, h * 0.72));
    const midY = (backY + frontY) * 0.5 + 4;
    const scene = settingsRef.current.scene;
    const s = Math.min(1, Math.max(0.62, w / 880));

    // Mirror X coordinate seamlessly when village relocates between left and right shore
    const m = (lx: number) => (side === 'left' ? lx : w - lx);

    if (scene !== 'all') {
      const base = side === 'left' ? Math.max(115, w * 0.34) : Math.min(w - 115, w * 0.66);
      const localX = (offset: number) => base + offset * dir;
      return {
        dir,
        iglooX: localX(0),
        iglooY: midY + 4,
        blockPileX: localX(58),
        blockPileY: midY + 12,
        treeX: base,
        treeY: midY + 8,
        pandaX: localX(-28),
        pandaY: midY + 6,
        fireX: localX(16),
        fireY: midY + 8,
        otterX: localX(-22),
        otterY: midY + 6,
        bucketX: localX(-46),
        bucketY: midY + 10,
        holeX: localX(28),
        holeY: midY + 6,
        campCenterX: base,
        campCenterY: midY + 4,
        rinkLeft: 52,
        rinkRight: w - 52,
        backY,
        frontY,
        midY,
      };
    }

    // Clustered lakeside village: Igloo + Tree tucked behind warm Campfire + Ice Fishing Hole!
    const iglooLocal = 86 * s;
    const blockPileLocal = 136 * s;
    const treeLocal = 190 * s;
    const pandaLocal = 200 * s;
    const fireLocal = 242 * s;
    const bucketLocal = 278 * s;
    const otterLocal = 304 * s;
    const holeLocal = 356 * s;
    const rinkEdge = 398 * s;

    return {
      dir,
      iglooX: m(iglooLocal),
      iglooY: backY + 4,
      blockPileX: m(blockPileLocal),
      blockPileY: backY + 16,
      treeX: m(treeLocal),
      treeY: backY + 6,
      pandaX: m(pandaLocal),
      pandaY: frontY,
      fireX: m(fireLocal),
      fireY: frontY + 2,
      bucketX: m(bucketLocal),
      bucketY: frontY + 6,
      otterX: m(otterLocal),
      otterY: frontY,
      holeX: m(holeLocal),
      holeY: frontY,
      campCenterX: m(215 * s),
      campCenterY: midY + 4,
      rinkLeft: side === 'left' ? Math.max(rinkEdge, w * 0.44) : 50,
      rinkRight: side === 'left' ? w - 50 : Math.min(w - rinkEdge, w * 0.56),
      backY,
      frontY,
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
      } else if (kind === 'heart') {
        sim.sparkles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y - 22,
          vx: (Math.random() - 0.5) * 8,
          vy: -15 - Math.random() * 10,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.35,
          size: 3.4 + Math.random() * 1.2,
          kind: 'heart',
          color: color ?? '#FDA4AF',
        });
      } else {
        sim.sparkles.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y - 2,
          vx: (Math.random() - 0.5) * 32,
          vy: -12 - Math.random() * 16,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.28,
          size: 2.8 + Math.random() * 3.2,
          kind,
          color: '#FFFFFF',
        });
      }
    }
    if (sim.sparkles.length > 120) {
      sim.sparkles.splice(0, sim.sparkles.length - 120);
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
    simRef.current.calloutTimer = 1.1;
  };

  const startCampMigration = (manual = false) => {
    const sim = simRef.current;
    if (sim.camp.phase !== 'stay') return;
    const { width, height } = sizeRef.current;
    const st = getStations(width, height);
    sim.camp.phase = 'pack';
    sim.camp.phaseTimer = 0;
    sim.camp.targetSide = sim.camp.side === 'left' ? 'right' : 'left';
    sim.camp.sledX = st.campCenterX;
    sim.camp.sledY = st.midY + 6;
    sim.camp.travelStartX = st.campCenterX;
    sim.camp.travelStartY = st.midY + 6;
    sim.camp.sledFacing = sim.camp.targetSide === 'right' ? 1 : -1;
    // Cancel active fishing line cleanly so nothing snaps mid-pack
    sim.fishing.phase = 'wait';
    sim.fishing.timer = 0;
    sim.fishing.fishVisible = false;
    sim.fishing.rodBend = 0;
    sim.fishing.rodLift = 0;
    sim.fishing.otterLean = 0;
    // Gently call visiting camp friends back to pack up together
    for (const a of sim.animals) {
      if (a.id === 'otter' || a.id === 'redpanda' || a.id === 'bear' || a.id === 'owl') {
        a.routine = 'work';
        a.routineTimer = 0;
        a.visitTargetAnimal = null;
      }
    }
    spawnSparkles(st.campCenterX, st.midY, 'puff', 7);
    if (manual || Math.random() < 0.85) {
      showCallout('Packing up camp…', st.campCenterX, Math.max(66, st.backY - 40));
    }
    if (settingsRef.current.soundEnabled) iceAudio.playSnowBlock();
    if (manual && onMomentRef.current) onMomentRef.current('Move camp');
  };

  const triggerFishCatch = (manual = false) => {
    const sim = simRef.current;
    const st = getStations(sizeRef.current.width, sizeRef.current.height);
    if (sim.camp.phase !== 'stay') return;

    const otter = sim.animals.find((a) => a.id === 'otter');
    if (otter && otter.routine !== 'work') {
      // Call otter right back to its fishing hole!
      otter.routine = 'work';
      otter.routineTimer = 0;
      otter.carryingPack = false;
      otter.carryingBucket = false;
      otter.x = st.otterX;
      otter.y = st.otterY;
      otter.facing = st.dir;
      otter.action = 'fish';
    }

    sim.fishing.phase = 'bite';
    sim.fishing.timer = 0;
    sim.fishing.fishVisible = false;
    sim.fishing.rodBend = 0.72;
    sim.fishing.rodLift = 0.05;
    sim.fishing.otterLean = -5;
    spawnRipple(st.holeX, st.holeY + 2, 22);
    spawnSparkles(st.holeX, st.holeY, 'drop', 6, -st.dir, '#BAE6FD');
    if (settingsRef.current.soundEnabled) iceAudio.playSplash();
    if (manual) {
      showCallout('Bite! Reeling in!', st.holeX - 18 * st.dir, Math.max(64, st.holeY - 52));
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
        st.iglooX,
        Math.max(66, st.iglooY - 46)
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

  const triggerSantaFlyby = (manual = false) => {
    const sim = simRef.current;
    const { width } = sizeRef.current;
    sim.santa.active = true;
    sim.santa.dir = Math.random() < 0.5 ? 1 : -1;
    sim.santa.progress = 0;
    sim.santa.duration = 18.5 + Math.random() * 4.0;
    sim.santa.dropAt = 0.34 + Math.random() * 0.32;
    sim.santa.giftDropped = false;
    sim.santa.sparkleTimer = 0;
    sim.santa.nextCooldown = 40 + Math.random() * 24;
    if (settingsRef.current.soundEnabled) iceAudio.playSleighBells();
    if (manual) {
      showCallout('Ho ho ho!', width / 2, 54);
      if (onMomentRef.current) onMomentRef.current('Santa flyby');
    }
  };

  // Explicit activity triggers
  useEffect(() => {
    if (!activityCommand || activityCommand.id === simRef.current.lastCommandId) return;
    simRef.current.lastCommandId = activityCommand.id;
    const sim = simRef.current;
    const { width, height } = sizeRef.current;

    if (activityCommand.action === 'santa') {
      triggerSantaFlyby(true);
      return;
    }
    if (activityCommand.action === 'movecamp') {
      startCampMigration(true);
      return;
    }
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
        const st = getStations(width, height);
        const shotDir = shooter.x < (st.rinkLeft + st.rinkRight) / 2 ? 1 : -1;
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
    if (sim.camp.phase === 'stay') {
      triggerFishCatch(false);
      decorateTreeNext(false);
      toastMarshmallow(false);
    }
    showCallout('Sent with cheer!', width / 2, 70);
    if (settingsRef.current.soundEnabled) iceAudio.playSendChime();
    if (onMomentRef.current) onMomentRef.current('Celebration');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrateTick]);

  // Interactive tap on pond stations & submerged fish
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

    // Gently startle any submerged fish right beneath the click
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

    // Open a landed Christmas present immediately when tapped!
    for (const pr of sim.presents) {
      if (pr.phase === 'landed' && Math.hypot(x - pr.x, y - pr.y) < 28) {
        pr.phase = 'opening';
        pr.timer = 0;
        spawnSparkles(pr.x, pr.y - 8, 'star', 10, 0, '#FDE047');
        spawnSparkles(pr.x, pr.y - 10, 'heart', 2, 0, '#FCA5A5');
        showCallout('Surprise gift!', pr.x, Math.max(60, pr.y - 34));
        if (settingsRef.current.soundEnabled) iceAudio.playTreeChime();
        return;
      }
    }

    if (sim.camp.phase === 'stay') {
      if ((scene === 'all' || scene === 'fishing') && Math.hypot(x - st.holeX, y - st.holeY) < 42) {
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
      const initSt = getStations(sizeRef.current.width, sizeRef.current.height);
      sim.puck.x = (initSt.rinkLeft + initSt.rinkRight) / 2;
      sim.puck.y = initSt.midY + 6;
      sim.puck.prevX = sim.puck.x;
      sim.puck.prevY = sim.puck.y;
      sim.kite.x = (initSt.rinkLeft + initSt.rinkRight) / 2 + 24;
      sim.kite.y = 74;
      sim.camp.sledX = initSt.campCenterX;
      sim.camp.sledY = initSt.midY + 6;
      sim.initialized = true;
    }

    let rafId = 0;
    let lastTime = performance.now();

    // Helper: pick a living friend or cozy village spot to go visit & interact with!
    const pickVisitSpot = (a: AnimalEntity, st: Stations, w: number) => {
      const scene = settingsRef.current.scene;
      if (scene === 'all') {
        const allSocial: { id: AnimalId; x: number; y: number }[] = [
          { id: 'redpanda', x: st.fireX - 24 * st.dir, y: st.fireY + 6 }, // warm up beside panda at fire
          { id: 'otter', x: st.otterX - 18 * st.dir, y: st.otterY + 14 }, // watch otter fish
          { id: 'bear', x: st.iglooX + 36 * st.dir, y: st.iglooY + 20 }, // check bear's igloo
          { id: 'owl', x: st.treeX + 26 * st.dir, y: st.treeY + 20 }, // admire Christmas tree
          { id: 'penguin', x: lerp(st.rinkLeft, st.rinkRight, 0.25), y: st.midY + 18 }, // cheer hockey!
          { id: 'bunny', x: lerp(st.rinkLeft, st.rinkRight, 0.56), y: st.backY + 18 }, // watch bunny kite!
        ];
        const socialOptions = allSocial.filter((opt) => opt.id !== a.id);

        const pick = socialOptions[Math.floor(Math.random() * socialOptions.length)];
        a.visitTargetAnimal = pick.id;
        a.visitTargetX = Math.max(50, Math.min(w - 50, pick.x));
        a.visitTargetY = pick.y;
        a.visitSpotTimer = 3.2 + Math.random() * 1.8;
        return;
      }

      a.visitTargetAnimal = null;
      const singleSpots = [
        { x: w * 0.28, y: st.frontY },
        { x: w * 0.5, y: st.backY + 16 },
        { x: w * 0.72, y: st.frontY },
      ];
      const pick = singleSpots[Math.floor(Math.random() * singleSpots.length)];
      a.visitTargetX = pick.x;
      a.visitTargetY = pick.y;
      a.visitSpotTimer = 3.0 + Math.random() * 1.5;
    };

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

      const padTop = 98;
      const padBottom = 52;
      const minY = Math.min(padTop, height * 0.43);
      const maxY = Math.max(minY + 26, height - padBottom);

      if (sim.calloutTimer > 0) {
        sim.calloutTimer -= dt;
        if (sim.calloutTimer <= 0) sim.callout = null;
      }

      if (!paused) {
        sim.totalTime += dt;
        if (sim.flurryTimer > 0) sim.flurryTimer -= dt;

        // === CAMP MIGRATION STATE MACHINE (pack up & relocate across the frozen pond!) ===
        const camp = sim.camp;
        const canMigrate =
          cfg.scene === 'all' ||
          cfg.scene === 'fishing' ||
          cfg.scene === 'campfire' ||
          cfg.scene === 'igloo' ||
          cfg.scene === 'tree';

        if (canMigrate) {
          camp.phaseTimer += dt * cfg.speed;
          if (camp.phase === 'stay') {
            camp.propScale += (1 - camp.propScale) * Math.min(1, dt * 4);
            camp.iglooScale += (1 - camp.iglooScale) * Math.min(1, dt * 4);
            camp.treeScale += (1 - camp.treeScale) * Math.min(1, dt * 4);
            camp.fireScale += (1 - camp.fireScale) * Math.min(1, dt * 4);
            camp.holeScale += (1 - camp.holeScale) * Math.min(1, dt * 4);
            camp.sledX = st.campCenterX;
            camp.sledY = st.midY + 6;
            const targetStay = cfg.scene === 'all' ? camp.stayDuration : 24;
            if (camp.phaseTimer >= targetStay) {
              startCampMigration(false);
            }
          } else if (camp.phase === 'pack') {
            // Calm, staggered pack-up over 3.2s: hole -> fire -> tree -> igloo!
            const p = Math.min(1, camp.phaseTimer / 3.2);
            const sub = (start: number, span: number) =>
              Math.max(0, 1 - easeInOutQuad(Math.min(1, Math.max(0, (p - start) / span))));
            camp.holeScale = sub(0.0, 0.42);
            camp.fireScale = sub(0.18, 0.42);
            camp.treeScale = sub(0.36, 0.42);
            camp.iglooScale = sub(0.54, 0.44);
            camp.propScale = Math.max(camp.holeScale, camp.fireScale, camp.treeScale, camp.iglooScale);
            if (p >= 1) {
              camp.phase = 'travel';
              camp.phaseTimer = 0;
              camp.travelStartX = st.campCenterX;
              camp.travelStartY = st.midY + 6;
              camp.sledX = st.campCenterX;
              camp.sledY = st.midY + 6;
              const dest = getStations(width, height, camp.targetSide);
              const totalDist = Math.hypot(dest.campCenterX - camp.travelStartX, dest.midY + 6 - camp.travelStartY);
              // Relaxed walking/pulling pace ~38-44 px/s (takes ~10-12s across the wide pond!)
              camp.travelDuration = Math.max(8.5, Math.min(14, totalDist / 42));
              camp.sledFacing = camp.targetSide === 'right' ? 1 : -1;
              const escortOrder: ('bunny' | 'penguin' | 'fox')[] = ['bunny', 'penguin', 'fox'];
              const curIdx = escortOrder.indexOf(camp.escortId);
              camp.escortId = escortOrder[(curIdx + 1) % escortOrder.length];
            }
          } else if (camp.phase === 'travel') {
            const dest = getStations(width, height, camp.targetSide);
            const rawT = Math.min(1, camp.phaseTimer / Math.max(1, camp.travelDuration));
            const easedT = easeInOutQuad(rawT);
            const prevSX = camp.sledX;
            const prevSY = camp.sledY;
            // Gentle curved meandering path across the frozen lake instead of a stiff straight line!
            const curveArc = Math.sin(rawT * Math.PI) * (camp.targetSide === 'right' ? -18 : 16);
            camp.sledX = lerp(camp.travelStartX, dest.campCenterX, easedT);
            camp.sledY = lerp(camp.travelStartY, dest.midY + 6, easedT) + curveArc;
            camp.sledFacing = camp.targetSide === 'right' ? 1 : -1;
            if (cfg.showTrails && Math.hypot(camp.sledX - prevSX, camp.sledY - prevSY) > 0.4) {
              sim.trails.push({
                x1: prevSX,
                y1: prevSY + 3,
                x2: camp.sledX,
                y2: camp.sledY + 3,
                age: 0,
                maxAge: 6.5 * cfg.trailFade,
                width: 1.35,
              });
            }
            if (rawT >= 1) {
              camp.side = camp.targetSide;
              camp.phase = 'setup';
              camp.phaseTimer = 0;
              camp.propScale = 0.05;
              camp.iglooScale = 0;
              camp.treeScale = 0;
              camp.fireScale = 0;
              camp.holeScale = 0;
              const newSt = getStations(width, height, camp.side);
              spawnSparkles(newSt.campCenterX, newSt.midY, 'puff', 8);
              spawnSparkles(newSt.campCenterX, newSt.backY - 6, 'heart', 1, 0, '#FDE68A');
              showCallout(
                cfg.scene === 'all' ? 'New camp!' : 'New spot!',
                newSt.campCenterX,
                Math.max(66, newSt.backY - 42)
              );
              if (cfg.soundEnabled) iceAudio.playSparkle(1.02);
              // Only the two camp leads briefly cheer so the pond stays relaxed & natural
              for (const a of sim.animals) {
                a.routine = 'work';
                a.routineTimer = 0;
                a.carryingPack = false;
                a.carryingBucket = false;
                a.visitTargetAnimal = null;
                if (a.id === 'bear' || a.id === 'otter') {
                  a.goalCheerTimer = 1.25;
                }
              }
            }
          } else if (camp.phase === 'setup') {
            // Cozy staggered setup over 3.0s: igloo -> tree -> campfire -> fishing hole!
            const p = Math.min(1, camp.phaseTimer / 3.0);
            const pop = (start: number, span: number) =>
              easeOutCubic(Math.min(1, Math.max(0, (p - start) / span)));
            const prevFire = camp.fireScale;
            const prevHole = camp.holeScale;
            camp.iglooScale = pop(0.0, 0.42);
            camp.treeScale = pop(0.2, 0.42);
            camp.fireScale = pop(0.4, 0.4);
            camp.holeScale = pop(0.58, 0.4);
            camp.propScale = Math.max(camp.iglooScale, camp.treeScale, camp.fireScale, camp.holeScale);
            if (prevFire === 0 && camp.fireScale > 0) {
              spawnSparkles(st.fireX, st.fireY - 4, 'ember', 6);
            }
            if (prevHole === 0 && camp.holeScale > 0) {
              spawnRipple(st.holeX, st.holeY + 2, 24);
            }
            if (p >= 1) {
              camp.phase = 'stay';
              camp.phaseTimer = 0;
              camp.propScale = 1;
              camp.iglooScale = 1;
              camp.treeScale = 1;
              camp.fireScale = 1;
              camp.holeScale = 1;
              camp.stayDuration = 38 + Math.random() * 12;
            }
          }
        }

        // Under-ice fish lazy swimming beneath the thick glass
        for (const f of sim.underFish) {
          f.phase += dt * (f.dartTimer > 0 ? 14 : 4.2);
          if (f.dartTimer > 0) {
            f.dartTimer -= dt;
            f.vx *= Math.pow(0.45, dt);
            f.vy *= Math.pow(0.45, dt);
          } else {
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

        // Campfire embers & toasting marshmallow (only while pitched!)
        if (campfireActive && camp.phase === 'stay') {
          sim.campfire.emberTimer -= dt;
          if (sim.campfire.emberTimer <= 0) {
            spawnSparkles(st.fireX, st.fireY, 'ember', 1);
            sim.campfire.emberTimer = 0.28 + Math.random() * 0.26;
          }
          sim.campfire.mallowToast += sim.campfire.toastDir * 0.048 * dt;
          if (sim.campfire.mallowToast >= 1) {
            sim.campfire.mallowToast = 1;
            sim.campfire.toastDir = -1;
          } else if (sim.campfire.mallowToast <= 0.1) {
            sim.campfire.mallowToast = 0.1;
            sim.campfire.toastDir = 1;
          }
        }

        // Snowy owl decorating tree autonomously when pitched
        if (treeActive && camp.phase === 'stay') {
          const owl = sim.animals.find((a) => a.id === 'owl');
          if (owl && owl.routine === 'work') {
            sim.tree.timer += dt;
            if (sim.tree.timer > 4.2) {
              decorateTreeNext(false);
              sim.tree.timer = 0;
            }
          }
        }

        // === CONNECTED OTTER REEL-IN FISHING SEQUENCE ===
        const otter = sim.animals.find((a) => a.id === 'otter');
        if (fishingActive && camp.phase === 'stay' && otter && otter.routine === 'work') {
          const fi = sim.fishing;
          fi.timer += dt;

          const rodTip = getFishingRodTipOffset(fi.rodBend, fi.rodLift, fi.otterLean, st.dir);
          const tipX = st.otterX + rodTip.dx;
          const tipY = st.otterY + rodTip.dy;

          if (fi.phase === 'wait') {
            fi.fishVisible = false;
            fi.rodLift += (0 - fi.rodLift) * Math.min(1, dt * 6);
            fi.otterLean += (0 - fi.otterLean) * Math.min(1, dt * 6);
            fi.rodBend += (0.06 + Math.sin(sim.totalTime * 2.2) * 0.04 - fi.rodBend) * dt * 5;
            if (fi.timer > 4.4) {
              fi.phase = 'bite';
              fi.timer = 0;
              spawnRipple(st.holeX, st.holeY + 2, 22);
              spawnSparkles(st.holeX, st.holeY, 'drop', 5, -st.dir, '#BAE6FD');
              if (cfg.soundEnabled) iceAudio.playRipple();
            }
          } else if (fi.phase === 'bite') {
            // Natural tugging struggle before lifting!
            fi.fishVisible = false;
            fi.rodBend = 0.65 + Math.sin(sim.totalTime * 22) * 0.2;
            fi.rodLift = 0.08 + Math.sin(sim.totalTime * 16) * 0.04;
            fi.otterLean = -5 + Math.sin(sim.totalTime * 18) * 1.1;
            if (fi.timer > 1.15) {
              fi.phase = 'reel';
              fi.timer = 0;
              fi.fishVisible = true;
              fi.fishX = st.holeX;
              fi.fishY = st.holeY + 2;
              spawnSparkles(st.holeX, st.holeY, 'drop', 10, -st.dir, '#BAE6FD');
              spawnRipple(st.holeX, st.holeY + 2, 26);
              if (cfg.soundEnabled) iceAudio.playSplash();
            }
          } else if (fi.phase === 'reel') {
            // Smooth unhurried hoist lifting the hooked wriggling fish out on the taut line!
            const p = Math.min(1, fi.timer / 1.2);
            const ep = easeOutCubic(p);
            fi.rodLift = lerp(0.08, 1.05, ep);
            fi.rodBend = lerp(0.84, 0.42, ep);
            fi.otterLean = lerp(-5, -13, ep);
            const liveTip = getFishingRodTipOffset(fi.rodBend, fi.rodLift, fi.otterLean, st.dir);
            const curTipX = st.otterX + liveTip.dx;
            const curTipY = st.otterY + liveTip.dy;
            fi.fishVisible = true;
            fi.fishX = lerp(st.holeX, curTipX, 0.25 + ep * 0.72);
            fi.fishY = lerp(st.holeY + 2, curTipY + 22, ep);
            fi.fishWriggle = Math.sin(sim.totalTime * 24) * 15;
            if (p >= 1) {
              fi.phase = 'land';
              fi.timer = 0;
              fi.reelEndX = fi.fishX;
              fi.reelEndY = fi.fishY;
            }
          } else if (fi.phase === 'land') {
            // Graceful overhead swing lowering the fish cleanly into the red bucket!
            const p = Math.min(1, fi.timer / 1.05);
            const ep = easeInOutQuad(p);
            fi.rodLift = lerp(1.05, 1.24, Math.sin(p * Math.PI * 0.65));
            fi.rodBend = lerp(0.42, 0.14, ep);
            fi.otterLean = lerp(-13, -15, Math.sin(p * Math.PI));
            fi.fishX = lerp(fi.reelEndX, st.bucketX, ep);
            fi.fishY = lerp(fi.reelEndY, st.bucketY - 9, ep * ep);
            fi.fishWriggle = Math.sin(sim.totalTime * 18) * 10 * (1 - p);
            fi.fishVisible = p < 0.9;
            if (p >= 1) {
              fi.fishCount += 1;
              fi.fishVisible = false;
              spawnSparkles(st.bucketX, st.bucketY - 8, 'drop', 6, 0, '#7DD3FC');
              spawnSparkles(st.bucketX, st.bucketY - 12, 'star', 3, 0, '#E0F2FE');
              // At most one nearby friend occasionally cheers the otter's catch
              if (sim.socialCooldown <= 2 && Math.random() < 0.55) {
                let closestFriend: AnimalEntity | null = null;
                let closestDist = 132;
                for (const friend of sim.animals) {
                  if (friend.id === 'otter') continue;
                  const d = Math.hypot(friend.x - st.otterX, friend.y - st.otterY);
                  if (d < closestDist) {
                    closestDist = d;
                    closestFriend = friend;
                  }
                }
                if (closestFriend) {
                  closestFriend.goalCheerTimer = Math.max(closestFriend.goalCheerTimer, 1.2);
                  closestFriend.greetingTimer = 1.1;
                  closestFriend.greetingFacing = st.otterX >= closestFriend.x ? 1 : -1;
                  spawnSparkles(closestFriend.x, closestFriend.y, 'heart', 1, 0, '#BAE6FD');
                  sim.socialCooldown = 14 + Math.random() * 8;
                }
              }
              if (cfg.soundEnabled) iceAudio.playSparkle(0.95);
              fi.phase = 'wait';
              fi.timer = 0;
            }
          }

          // Keep fish coordinates clamped neatly when not catching
          if (fi.phase === 'wait' || fi.phase === 'bite') {
            fi.fishX = tipX;
            fi.fishY = tipY;
          }
        } else if (camp.phase !== 'stay' || !otter || otter.routine !== 'work') {
          sim.fishing.fishVisible = false;
          sim.fishing.rodBend *= 0.85;
          sim.fishing.rodLift *= 0.85;
          sim.fishing.otterLean *= 0.85;
        }

        // Hockey puck physics inside the open rink!
        if (hockeyActive && st.rinkRight - st.rinkLeft > 60) {
          const p = sim.puck;
          p.prevX = p.x;
          p.prevY = p.y;
          if (p.hitCooldown > 0) p.hitCooldown -= dt;

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(0.76, dt);
          p.vy *= Math.pow(0.76, dt);

          const effectiveLeft = camp.phase === 'travel' ? 54 : st.rinkLeft;
          const effectiveRight = camp.phase === 'travel' ? width - 54 : st.rinkRight;

          if (p.x < effectiveLeft) {
            p.x = effectiveLeft;
            p.vx = Math.abs(p.vx) * 0.8 + 42;
            spawnSparkles(p.x, p.y, 'spray', 6, 1);
            const fox = sim.animals.find((a) => a.id === 'fox');
            if (fox && fox.goalCheerTimer <= 0) fox.goalCheerTimer = 1.25;
          } else if (p.x > effectiveRight) {
            p.x = effectiveRight;
            p.vx = -Math.abs(p.vx) * 0.8 - 42;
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

        // === UPDATE ALL 7 ANIMALS (gentle momentum, unhurried caravan, & warm social interactions!) ===
        const activeList = sim.animals.filter((a) => visibleIds.includes(a.id));
        const caravanOffsets: Record<string, { dx: number; dy: number }> = {
          bear: { dx: 26 * camp.sledFacing, dy: 4 },
          otter: { dx: -36 * camp.sledFacing, dy: 12 },
          redpanda: { dx: -68 * camp.sledFacing, dy: -2 },
          owl: { dx: -14 * camp.sledFacing, dy: -22 },
        };

        // Occasional, staggered social greetings — at most one pair every ~16–24s!
        if (sim.socialCooldown > 0) sim.socialCooldown -= dt;
        if (sim.visitGlobalCooldown > 0) sim.visitGlobalCooldown -= dt;
        for (let i = 0; i < activeList.length; i++) {
          const a = activeList[i];
          if (a.interactCooldown > 0) a.interactCooldown -= dt;
          if (a.greetingTimer > 0) a.greetingTimer -= dt;
        }
        if (camp.phase === 'stay' && sim.socialCooldown <= 0) {
          let greeted = false;
          for (let i = 0; i < activeList.length && !greeted; i++) {
            for (let j = i + 1; j < activeList.length; j++) {
              const a = activeList[i];
              const b = activeList[j];
              if (a.interactCooldown > 0 || b.interactCooldown > 0) continue;
              // Skip if otter is actively wrestling a hooked fish
              if (
                (a.id === 'otter' && a.routine === 'work' && sim.fishing.phase !== 'wait') ||
                (b.id === 'otter' && b.routine === 'work' && sim.fishing.phase !== 'wait')
              ) {
                continue;
              }
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              if (d < 44 && Math.random() < 0.45) {
                a.interactCooldown = 24 + Math.random() * 14;
                b.interactCooldown = 24 + Math.random() * 14;
                sim.socialCooldown = 16 + Math.random() * 8;
                a.greetingTimer = 1.25;
                b.greetingTimer = 1.25;
                a.greetingFacing = b.x >= a.x ? 1 : -1;
                b.greetingFacing = a.x >= b.x ? 1 : -1;
                a.goalCheerTimer = Math.max(a.goalCheerTimer, 1.0);
                b.goalCheerTimer = Math.max(b.goalCheerTimer, 1.0);
                spawnSparkles((a.x + b.x) / 2, (a.y + b.y) / 2, 'heart', 1, 0, Math.random() < 0.5 ? '#FDA4AF' : '#FDE68A');
                greeted = true;
                break;
              }
            }
          }
        }

        for (const a of activeList) {
          a.blinkTimer -= dt;
          if (a.blinkTimer <= 0) {
            a.blinking = !a.blinking;
            a.blinkTimer = a.blinking ? 0.14 : 2.6 + Math.random() * 2.4;
          }

          a.prevX = a.x;
          a.prevY = a.y;
          a.actionTime += dt;
          a.stickSwing *= Math.pow(0.03, dt);
          if (a.goalCheerTimer > 0) a.goalCheerTimer -= dt;

          const isCampAnimal =
            a.id === 'otter' || a.id === 'redpanda' || a.id === 'bear' || a.id === 'owl';

          // Helper for silky momentum-driven movement (no robotic linear snapping!)
          const steerToward = (tx: number, ty: number, maxSpd: number, accel = 3.2) => {
            const dx = tx - a.x;
            const dy = ty - a.y;
            const dist = Math.hypot(dx, dy);
            const desiredSpd = Math.min(maxSpd, dist * 1.45);
            const tvx = dist > 1 ? (dx / dist) * desiredSpd : 0;
            const tvy = dist > 1 ? (dy / dist) * desiredSpd : 0;
            a.vx += (tvx - a.vx) * Math.min(1, dt * accel);
            a.vy += (tvy - a.vy) * Math.min(1, dt * accel);
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            if (Math.abs(a.vx) > 6) a.facing = a.vx > 0 ? 1 : -1;
            a.stridePhase += (Math.hypot(a.vx, a.vy) / 9.2) * dt;
            return dist;
          };

          // 1. Whole-camp migration override for camp animals!
          if (isCampAnimal && camp.phase !== 'stay') {
            a.carryingPack = a.id !== 'owl';
            a.carryingBucket = a.id === 'otter';
            a.carryingBlock = false;
            a.carryingOrnament = false;
            a.action = a.id === 'owl' ? 'decorate' : 'move';

            if (camp.phase === 'pack') {
              const tx = camp.sledX + (caravanOffsets[a.id]?.dx ?? 0) * 0.72;
              const ty = camp.sledY + (caravanOffsets[a.id]?.dy ?? 0) * 0.6;
              steerToward(tx, ty, 28 * cfg.speed, 3.0);
              if (Math.hypot(tx - a.x, ty - a.y) < 10) a.facing = camp.sledFacing;
            } else if (camp.phase === 'travel') {
              const off = caravanOffsets[a.id] ?? { dx: 0, dy: 0 };
              const swayY = a.id === 'owl' ? Math.sin(sim.totalTime * 3.1) * 8 : Math.sin(sim.totalTime * 2.2 + a.x * 0.04) * 3;
              const tx = camp.sledX + off.dx;
              const ty = camp.sledY + off.dy + swayY;
              steerToward(tx, ty, 64 * cfg.speed, 3.8);
              a.facing = camp.sledFacing;
              if (cfg.showTrails && a.id !== 'owl') {
                const moved = Math.hypot(a.x - a.prevX, a.y - a.prevY);
                if (moved > 0.45 && moved < 22) {
                  sim.trails.push({
                    x1: a.prevX,
                    y1: a.prevY,
                    x2: a.x,
                    y2: a.y,
                    age: 0,
                    maxAge: 6.0 * cfg.trailFade,
                    width: 1.35,
                  });
                }
              }
            } else if (camp.phase === 'setup') {
              const homeX =
                a.id === 'otter'
                  ? st.otterX
                  : a.id === 'redpanda'
                    ? st.pandaX
                    : a.id === 'bear'
                      ? st.blockPileX
                      : st.treeX;
              const homeY =
                a.id === 'otter'
                  ? st.otterY
                  : a.id === 'redpanda'
                    ? st.pandaY
                    : a.id === 'bear'
                      ? st.blockPileY
                      : st.treeY - 8;
              const d = steerToward(homeX, homeY, 34 * cfg.speed, 3.2);
              if (d < 10) a.facing = st.dir;
            }
            continue;
          }

          // Clear migration pack when back home working
          if (isCampAnimal && a.routine === 'work') {
            a.carryingPack = false;
            a.carryingBucket = false;
          }

          // 2. Camp animal independent routines: Work -> Pack Up -> Visit a Friend -> Return!
          if (isCampAnimal && camp.phase === 'stay') {
            const homePos =
              a.id === 'otter'
                ? { x: st.otterX, y: st.otterY }
                : a.id === 'redpanda'
                  ? { x: st.pandaX, y: st.pandaY }
                  : a.id === 'bear'
                    ? { x: st.blockPileX, y: st.blockPileY }
                    : { x: st.treeX, y: st.treeY - 8 };

            if (a.routine === 'work') {
              a.routineTimer += dt;
              const activeVisitors = sim.animals.filter(
                (other) => other.routine === 'visit' || other.routine === 'return'
              ).length;
              const allowRoam =
                activeVisitors === 0 &&
                sim.visitGlobalCooldown <= 0 &&
                (a.id !== 'otter' || (sim.fishing.phase === 'wait' && a.routineTimer > a.workDuration));
              if (a.routineTimer >= a.workDuration && allowRoam) {
                a.routine = 'visit';
                a.routineTimer = 0;
                a.carryingBlock = false;
                a.carryingPack = a.id !== 'owl';
                a.carryingBucket = a.id === 'otter';
                a.carryingOrnament = false;
                pickVisitSpot(a, st, width);
                continue;
              }

              if (a.id === 'otter') {
                steerToward(st.otterX, st.otterY, 38 * cfg.speed, 4.5);
                a.facing = st.dir;
                a.action = 'fish';
              } else if (a.id === 'redpanda') {
                steerToward(st.pandaX, st.pandaY, 38 * cfg.speed, 4.5);
                a.facing = a.greetingTimer > 0 ? a.greetingFacing : st.dir;
                a.action = 'roast';
              } else if (a.id === 'owl') {
                // Graceful figure-8 fluttering orbit around the twinkling tree
                const tx = st.treeX + Math.sin(sim.totalTime * 0.9) * 26;
                const ty = st.treeY - 10 + Math.sin(sim.totalTime * 1.8) * 9;
                steerToward(tx, ty, 52 * cfg.speed, 3.4);
                a.facing = a.x > st.treeX + 2 ? -1 : a.x < st.treeX - 2 ? 1 : a.facing;
                a.action = 'decorate';
                a.carryingOrnament = sim.tree.decorations < TREE_ORNAMENTS.length;
              } else if (a.id === 'bear') {
                const ig = sim.igloo;
                ig.timer += dt;
                a.action = 'build';
                if (ig.phase === 'fetch') {
                  const d = steerToward(st.blockPileX, st.blockPileY, 24 * cfg.speed, 3.0);
                  if (d < 8) {
                    ig.phase = 'pickup';
                    ig.timer = 0;
                  }
                } else if (ig.phase === 'pickup') {
                  a.vx *= 0.8;
                  a.vy *= 0.8;
                  if (ig.timer > 0.55) {
                    a.carryingBlock = true;
                    ig.phase = 'place';
                    ig.timer = 0;
                  }
                } else if (ig.phase === 'place') {
                  const targetX = st.iglooX + 26 * st.dir;
                  const d = steerToward(targetX, st.iglooY + 2, 22 * cfg.speed, 3.0);
                  if (d < 8) {
                    a.carryingBlock = false;
                    placeIglooBlock(false);
                    ig.phase = 'pat';
                    ig.timer = 0;
                  }
                } else if (ig.phase === 'pat') {
                  a.vx *= 0.8;
                  a.vy *= 0.8;
                  a.facing = st.iglooX >= a.x ? 1 : -1;
                  if (ig.timer > 0.65) {
                    if (ig.blocksPlaced >= TOTAL_IGLOO_BLOCKS) {
                      ig.phase = 'admire';
                      ig.timer = 0;
                    } else {
                      ig.phase = 'fetch';
                      ig.timer = 0;
                    }
                  }
                } else if (ig.phase === 'admire') {
                  a.action = 'cocoa';
                  if (ig.timer > 4.2) {
                    ig.phase = 'fetch';
                    ig.timer = 0;
                  }
                }
              }
              continue;
            }

            // Live-follow moving friend if visiting an animal (so owl truly visits bunny/penguin/fox!)
            let tx = a.visitTargetX;
            let ty = a.visitTargetY;
            if (a.routine === 'visit' && a.visitTargetAnimal) {
              const targetFriend = sim.animals.find((f) => f.id === a.visitTargetAnimal);
              if (targetFriend) {
                const offsetX = a.id === 'owl' ? 0 : (targetFriend.x > a.x ? -24 : 24);
                const offsetY = a.id === 'owl' ? -18 : 6;
                tx = Math.max(46, Math.min(width - 46, targetFriend.x + offsetX));
                ty = Math.max(minY - 6, Math.min(maxY, targetFriend.y + offsetY));
              }
            }
            const dest = a.routine === 'visit' ? { x: tx, y: ty } : homePos;
            const moveSpeed = (a.id === 'owl' ? 54 : 36) * cfg.speed;
            const dist = Math.hypot(dest.x - a.x, dest.y - a.y);

            if (dist > 10) {
              a.action = a.id === 'owl' ? 'decorate' : 'move';
              steerToward(dest.x, dest.y, moveSpeed, 2.8);
              if (cfg.showTrails && a.id !== 'owl') {
                const moved = Math.hypot(a.x - a.prevX, a.y - a.prevY);
                if (moved > 0.5 && moved < 22) {
                  sim.trails.push({
                    x1: a.prevX,
                    y1: a.prevY,
                    x2: a.x,
                    y2: a.y,
                    age: 0,
                    maxAge: 6.0 * cfg.trailFade,
                    width: 1.35,
                  });
                }
              }
            } else if (a.routine === 'visit') {
              a.vx *= 0.82;
              a.vy *= 0.82;
              a.visitSpotTimer -= dt;
              a.action = a.id === 'owl' ? 'decorate' : 'wave';
              if (a.visitTargetAnimal) {
                const targetFriend = sim.animals.find((f) => f.id === a.visitTargetAnimal);
                if (targetFriend) {
                  a.facing = targetFriend.x >= a.x ? 1 : -1;
                  if (a.visitSpotTimer > 2.2 && targetFriend.greetingTimer <= 0 && sim.socialCooldown <= 0) {
                    targetFriend.greetingTimer = 1.4;
                    targetFriend.greetingFacing = a.x >= targetFriend.x ? 1 : -1;
                    targetFriend.goalCheerTimer = Math.max(targetFriend.goalCheerTimer, 1.2);
                    sim.socialCooldown = 14 + Math.random() * 8;
                    spawnSparkles(
                      (a.x + targetFriend.x) / 2,
                      (a.y + targetFriend.y) / 2,
                      'heart',
                      1,
                      0,
                      a.visitTargetAnimal === 'redpanda' ? '#FBBF24' : '#FDA4AF'
                    );
                  }
                }
              }
              if (a.visitSpotTimer <= 0) {
                a.routine = 'return';
                a.visitTargetAnimal = null;
              }
            } else {
              a.routine = 'work';
              a.routineTimer = 0;
              a.carryingPack = false;
              a.carryingBucket = false;
              a.workDuration = 20 + Math.random() * 12;
              sim.visitGlobalCooldown = 12 + Math.random() * 8;
              if (a.id === 'otter') {
                sim.fishing.phase = 'wait';
                sim.fishing.timer = 0;
              }
            }
            continue;
          }

          // 3. Hockey players & kite-flying bunny (escort & cheer the caravan during camp migration!)
          const u = Math.min(1, a.actionTime / Math.max(0.01, a.actionDuration));
          let speed = a.baseSpeed * cfg.speed;
          const isHockeyPlayer = hockeyActive && (a.id === 'penguin' || a.id === 'fox');
          const effLeft = camp.phase === 'travel' ? 54 : st.rinkLeft;
          const effRight = camp.phase === 'travel' ? width - 54 : st.rinkRight;

          // During camp migration, only one rotating rink friend escorts & waves at the sled
          if (camp.phase === 'travel' && settingsRef.current.scene === 'all' && a.id === camp.escortId) {
            const escortOffset =
              a.id === 'penguin'
                ? { x: 46 * camp.sledFacing, y: -22 }
                : a.id === 'fox'
                  ? { x: 56 * camp.sledFacing, y: 18 }
                  : { x: -46 * camp.sledFacing, y: -18 };
            const tx = Math.max(54, Math.min(width - 54, camp.sledX + escortOffset.x));
            const ty = Math.max(minY, Math.min(maxY, camp.sledY + escortOffset.y));
            steerToward(tx, ty, 52 * cfg.speed, 2.8);
            a.facing = camp.sledFacing;
            a.action = a.id === 'bunny' ? 'kite' : 'wave';
            if (cfg.showTrails) {
              const moved = Math.hypot(a.x - a.prevX, a.y - a.prevY);
              if (moved > 0.5 && moved < 22) {
                sim.trails.push({
                  x1: a.prevX,
                  y1: a.prevY,
                  x2: a.x,
                  y2: a.y,
                  age: 0,
                  maxAge: 5.5 * cfg.trailFade,
                  width: 1.4,
                });
              }
            }
            continue;
          }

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
              speed = Math.min(a.baseSpeed * 1.25 * cfg.speed, dist * 1.85 + 18);
            } else {
              speed = 14;
            }

            const puckDist = Math.hypot(sim.puck.x - a.x, sim.puck.y - a.y);
            if (puckDist < 28 && sim.puck.hitCooldown <= 0) {
              const targetGoalX = a.id === 'penguin' ? effRight : effLeft;
              const shotDir = targetGoalX > a.x ? 1 : -1;
              a.facing = shotDir;
              a.stickSwing = 1.0;
              const power = 108 + Math.random() * 68;
              sim.puck.vx = shotDir * power;
              sim.puck.vy = (st.midY - sim.puck.y) * 0.65 + (Math.random() - 0.5) * 38;
              sim.puck.hitCooldown = 0.85;
              spawnSparkles(sim.puck.x, sim.puck.y, 'spray', 9, shotDir);
              if (cfg.soundEnabled) iceAudio.playStickClack(0.9);
            }
          } else if (a.id === 'bunny' && kitingActive && a.action !== 'spin') {
            a.action = 'kite';
            a.targetAngle = Math.sin(sim.totalTime * 0.42) > 0 ? 0.06 : Math.PI - 0.06;
            speed = 34 * cfg.speed;
          } else if (a.action === 'spin') {
            speed *= 0.2;
          }

          if (speed > 0) {
            const tvx = Math.cos(a.targetAngle) * speed;
            const tvy = Math.sin(a.targetAngle) * speed * 0.48;
            a.vx += (tvx - a.vx) * Math.min(1, dt * 3.2);
            a.vy += (tvy - a.vy) * Math.min(1, dt * 3.2);
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            if (a.greetingTimer > 0 && a.action !== 'spin') {
              a.facing = a.greetingFacing;
            } else if (Math.abs(a.vx) > 6) {
              a.facing = a.vx > 0 ? 1 : -1;
            }
            a.stridePhase += (speed / 11) * dt;
          }

          if (a.x < effLeft) {
            a.x = effLeft;
            a.vx = Math.abs(a.vx) * 0.6;
            a.targetAngle = 0;
          } else if (a.x > effRight) {
            a.x = effRight;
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
            if (moved > 0.6 && moved < 26) {
              sim.trails.push({
                x1: a.prevX,
                y1: a.prevY,
                x2: a.x,
                y2: a.y,
                age: 0,
                maxAge: 6.2 * cfg.trailFade,
                width: 1.45,
              });
            }
          }

          if (a.action === 'spin' && u >= 1) {
            a.action = kitingActive && a.id === 'bunny' ? 'kite' : 'glide';
            a.actionTime = 0;
          }
        }

        // Soaring kite gracefully follows bunny inside the open rink!
        if (kitingActive) {
          const bunny = sim.animals.find((a) => a.id === 'bunny');
          if (bunny) {
            const k = sim.kite;
            if (k.gustTimer > 0) k.gustTimer -= dt;
            const gustLift = k.gustTimer > 0 ? 12 : 0;
            const windDir = bunny.facing * -1;
            const targetKX = Math.max(
              Math.max(st.rinkLeft + 10, 80),
              Math.min(
                Math.min(width - 60, st.rinkRight - 10),
                bunny.x + windDir * 38 + Math.sin(sim.totalTime * 1.9) * 14
              )
            );
            const targetKY = Math.max(
              62,
              Math.min(92, 74 - gustLift + Math.cos(sim.totalTime * 2.4) * 7)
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

        // Occasional slower, serene Santa & 3-reindeer flyby high across the winter pond sky
        const santa = sim.santa;
        if (!santa.active) {
          santa.nextCooldown -= dt;
          if (santa.nextCooldown <= 0) {
            triggerSantaFlyby(false);
          }
        } else {
          santa.progress += dt / Math.max(1, santa.duration);
          santa.sparkleTimer += dt;
          const sx =
            santa.dir === 1
              ? lerp(-148, width + 148, santa.progress)
              : lerp(width + 148, -148, santa.progress);
          const sy =
            47 - Math.sin(santa.progress * Math.PI) * 12 + Math.sin(sim.totalTime * 1.9) * 1.8;

          if (santa.sparkleTimer >= 0.12 && santa.progress > 0.04 && santa.progress < 0.96) {
            santa.sparkleTimer = 0;
            sim.sparkles.push({
              x: sx - santa.dir * 38 + (Math.random() - 0.5) * 6,
              y: sy + 9 + (Math.random() - 0.5) * 4,
              vx: -santa.dir * (6 + Math.random() * 10),
              vy: 6 + Math.random() * 10,
              life: 0,
              maxLife: 0.9 + Math.random() * 0.5,
              size: 1.4 + Math.random() * 1.3,
              color: Math.random() < 0.65 ? '#FDE68A' : '#FFFFFF',
              kind: 'star',
            });
          }

          if (!santa.giftDropped && santa.progress >= santa.dropAt) {
            santa.giftDropped = true;
            const dropX = Math.max(76, Math.min(width - 76, sx - santa.dir * 26));
            const targetY = Math.max(minY + 6, Math.min(maxY - 6, minY + 14 + Math.random() * (maxY - minY - 24)));
            const giftStyle = GIFT_PALETTES[Math.floor(Math.random() * GIFT_PALETTES.length)];
            if (sim.presents.length >= 2) sim.presents.shift();
            sim.presents.push({
              id: sim.nextPresentId++,
              x: dropX,
              y: sy + 12,
              targetY,
              phase: 'falling',
              timer: 0,
              swayOffset: Math.random() * Math.PI * 2,
              boxColor: giftStyle.box,
              ribbonColor: giftStyle.ribbon,
              openProgress: 0,
            });
            spawnSparkles(dropX, sy + 12, 'star', 7, 0, '#FDE047');
            const skyWatcher = sim.animals.find((f) => f.id === 'owl') ?? sim.animals[0];
            if (skyWatcher && skyWatcher.greetingTimer <= 0) {
              skyWatcher.goalCheerTimer = Math.max(skyWatcher.goalCheerTimer, 1.5);
              skyWatcher.greetingTimer = 1.4;
              skyWatcher.greetingFacing = dropX >= skyWatcher.x ? 1 : -1;
            }
          }

          if (santa.progress >= 1) {
            santa.active = false;
            santa.progress = 0;
            santa.nextCooldown = 42 + Math.random() * 24;
          }
        }

        // Update dropped Christmas present boxes (gentle parachute drop, sit on ice, pop open for the group!)
        for (let i = sim.presents.length - 1; i >= 0; i--) {
          const pr = sim.presents[i];
          pr.timer += dt;
          if (pr.phase === 'falling') {
            pr.y += 23 * dt;
            pr.x += Math.sin(pr.timer * 3.4 + pr.swayOffset) * 14 * dt;
            pr.x = Math.max(58, Math.min(width - 58, pr.x));
            if (Math.random() < dt * 4) {
              sim.sparkles.push({
                x: pr.x + (Math.random() - 0.5) * 8,
                y: pr.y - 6,
                vx: (Math.random() - 0.5) * 8,
                vy: -4,
                life: 0,
                maxLife: 0.65,
                size: 1.5,
                color: '#FDE68A',
                kind: 'star',
              });
            }
            if (pr.y >= pr.targetY) {
              pr.y = pr.targetY;
              pr.phase = 'landed';
              pr.timer = 0;
              spawnSparkles(pr.x, pr.y + 3, 'puff', 6);
              spawnSparkles(pr.x, pr.y - 5, 'star', 5, 0, '#FDE047');
              if (cfg.soundEnabled) iceAudio.playSparkle(1.12);
              // Let one closest friend happily notice the gift
              let closest: AnimalEntity | null = null;
              let bestDist = 180;
              for (const friend of sim.animals) {
                const d = Math.hypot(friend.x - pr.x, friend.y - pr.y);
                if (d < bestDist) {
                  bestDist = d;
                  closest = friend;
                }
              }
              if (closest) {
                closest.goalCheerTimer = Math.max(closest.goalCheerTimer, 1.5);
                closest.greetingTimer = 1.4;
                closest.greetingFacing = pr.x >= closest.x ? 1 : -1;
              }
            }
          } else if (pr.phase === 'landed') {
            if (pr.timer >= 12.5) {
              pr.phase = 'opening';
              pr.timer = 0;
              spawnSparkles(pr.x, pr.y - 8, 'star', 10, 0, '#FDE047');
              spawnSparkles(pr.x, pr.y - 11, 'heart', 1, 0, '#FCA5A5');
              if (cfg.soundEnabled) iceAudio.playTreeChime();
            }
          } else if (pr.phase === 'opening') {
            pr.openProgress = Math.min(1, pr.timer / 0.95);
            if (pr.openProgress >= 1) {
              sim.presents.splice(i, 1);
            }
          }
        }

        // Age trails, sparkles & ripples
        for (let i = sim.trails.length - 1; i >= 0; i--) {
          sim.trails[i].age += dt;
          if (sim.trails[i].age >= sim.trails[i].maxAge) sim.trails.splice(i, 1);
        }
        if (sim.trails.length > 540) sim.trails.splice(0, sim.trails.length - 540);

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

          // 1. Translucent submerged fish swimming silently beneath the thick frozen lake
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
            ctx.beginPath();
            ctx.ellipse(0, 0, f.size, f.size * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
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

          // 3. Subtle pond-hockey rink markings in the open skating half
          if (hockeyActive && st.rinkRight - st.rinkLeft > 80 && sim.camp.phase !== 'travel') {
            const midX = (st.rinkLeft + st.rinkRight) / 2;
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
            } else if (sp.kind === 'heart') {
              ctx.fillStyle = sp.color;
              ctx.globalAlpha = Math.min(1, alpha * 1.15);
              drawTinyHeart(ctx, sp.x, sp.y, sp.size * (0.75 + alpha * 0.35));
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
  const bear = sim.animals.find((a) => a.id === 'bear');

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

  const fi = sim.fishing;
  const otterIsFishing =
    fishingActive && sim.camp.phase === 'stay' && otter && otter.routine === 'work';

  // Exact pixel-locked rod tip computed with the exact same math as LakeAnimal!
  const rodTip = getFishingRodTipOffset(
    fi.rodBend,
    fi.rodLift,
    otterIsFishing ? fi.otterLean : 0,
    otter?.facing ?? st.dir
  );
  const rodTipX = (otter?.x ?? st.otterX) + rodTip.dx;
  const rodTipY = (otter?.y ?? st.otterY) + rodTip.dy;

  const lineEndX =
    fi.phase === 'reel' || fi.phase === 'land' ? fi.fishX : st.holeX;
  const lineEndY =
    fi.phase === 'reel' || fi.phase === 'land'
      ? fi.fishY
      : st.holeY + 2 + (fi.phase === 'bite' ? 3 : Math.sin(sim.totalTime * 4) * 1.1);

  // Red bobber sits right on the line! (40% up from hooked fish during catch, or floating in hole)
  const bobberX =
    fi.phase === 'reel' || fi.phase === 'land'
      ? lerp(lineEndX, rodTipX, 0.36)
      : st.holeX;
  const bobberY =
    fi.phase === 'reel' || fi.phase === 'land'
      ? lerp(lineEndY, rodTipY, 0.36)
      : st.holeY + 1 + (fi.phase === 'bite' ? 3.2 : Math.sin(sim.totalTime * 4) * 0.8);

  const flamePulse = 1 + Math.sin(sim.totalTime * 11) * 0.12;
  const starLit = sim.tree.decorations >= TREE_ORNAMENTS.length;
  const propScale = sim.camp.propScale;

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
        {/* === COZY CAMP VILLAGE PROPS (staggered pack/setup scale for each station!) === */}
        {propScale > 0.02 && (
          <g>
            {/* Snow Igloo & Block Pile */}
            {iglooActive && sim.camp.iglooScale > 0.02 && (
              <g>
                <g
                  transform={`translate(${st.blockPileX}, ${st.blockPileY}) scale(${sim.camp.iglooScale})`}
                >
                  <rect x={-12} y={-7} width={11} height={6.5} rx={1.6} fill="#F0F9FF" stroke={isDark ? '#7DD3FC' : '#64748B'} strokeWidth={0.95} />
                  <rect x={0} y={-7} width={11} height={6.5} rx={1.6} fill="#E0F2FE" stroke={isDark ? '#7DD3FC' : '#64748B'} strokeWidth={0.95} />
                  <rect x={-6} y={-13.5} width={11} height={6.5} rx={1.6} fill="#FFFFFF" stroke={isDark ? '#7DD3FC' : '#64748B'} strokeWidth={0.95} />
                </g>
                <g
                  transform={`translate(${st.iglooX}, ${st.iglooY}) scale(${st.dir * sim.camp.iglooScale}, ${sim.camp.iglooScale})`}
                >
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

            {/* Twinkling Pine Christmas Tree right beside the igloo & campfire! */}
            {treeActive && sim.camp.treeScale > 0.02 && (
              <g transform={`translate(${st.treeX}, ${st.treeY}) scale(${sim.camp.treeScale})`}>
                <ellipse cx={0} cy={2} rx={22} ry={5.5} fill={isDark ? 'rgba(0,0,0,0.36)' : 'rgba(15,23,42,0.14)'} />
                {starLit && (
                  <circle cx={0} cy={-44} r={16} fill="rgba(253, 224, 71, 0.28)" />
                )}
                <rect x={-3.5} y={-8} width={7} height={9} rx={1.2} fill="#78350F" stroke="#451A03" strokeWidth={0.7} />
                <polygon points="-21,-7 21,-7 0,-26" fill="#15803D" stroke="#052E16" strokeWidth={0.85} strokeLinejoin="round" />
                <polygon points="-16,-18 16,-18 0,-36" fill="#16A34A" stroke="#052E16" strokeWidth={0.85} strokeLinejoin="round" />
                <polygon points="-11,-28 11,-28 0,-43" fill="#22C55E" stroke="#052E16" strokeWidth={0.85} strokeLinejoin="round" />
                <path d="M -18 -7 L -10 -7 M 11 -7 L 18 -7 M -12 -18 L -6 -18 M 7 -18 L 13 -18" stroke="rgba(255,255,255,0.65)" strokeWidth={1.6} strokeLinecap="round" />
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
                <path
                  d="M 0 -50 L 1.8 -45.5 L 6.5 -45 L 2.8 -42 L 3.8 -37.5 L 0 -40 L -3.8 -37.5 L -2.8 -42 L -6.5 -45 L -1.8 -45.5 Z"
                  fill={starLit ? '#FACC15' : '#94A3B8'}
                  stroke="#0F172A"
                  strokeWidth={0.6}
                  opacity={starLit ? 1 : 0.65}
                />
              </g>
            )}

            {/* Cozy Campfire illuminating tree, panda, and otter */}
            {campfireActive && sim.camp.fireScale > 0.02 && (
              <g transform={`translate(${st.fireX}, ${st.fireY}) scale(${sim.camp.fireScale})`}>
                <ellipse
                  cx={0}
                  cy={1}
                  rx={32 * flamePulse}
                  ry={13 * flamePulse}
                  fill="rgba(251, 146, 60, 0.25)"
                />
                <ellipse cx={0} cy={1} rx={16} ry={6.5} fill="rgba(253, 224, 71, 0.22)" />
                {/* Little log seat tucked where panda sits */}
                <ellipse cx={-42 * st.dir} cy={-3} rx={8} ry={3.2} fill="#78350F" opacity={0.85} />
                <circle cx={-10} cy={2} r={2.6} fill="#64748B" />
                <circle cx={-4} cy={4} r={2.8} fill="#475569" />
                <circle cx={3} cy={4} r={2.6} fill="#64748B" />
                <circle cx={9} cy={2} r={2.6} fill="#475569" />
                <line x1={-9} y1={1} x2={9} y2={-4} stroke="#78350F" strokeWidth={3.6} strokeLinecap="round" />
                <line x1={-9} y1={-4} x2={9} y2={1} stroke="#92400E" strokeWidth={3.6} strokeLinecap="round" />
                <g transform={`scale(${0.96 + Math.sin(sim.totalTime * 13) * 0.06}, ${flamePulse})`}>
                  <path d="M -7 -1 C -9 -10 -3 -15 0 -22 C 3 -15 9 -10 7 -1 Z" fill="#EA580C" />
                  <path d="M -4.5 -1 C -5.5 -8 -2 -12 0 -17 C 2 -12 5.5 -8 4.5 -1 Z" fill="#FACC15" />
                  <path d="M -2 -1 C -2.5 -5 0 -9 0 -10 C 0 -9 2.5 -5 2 -1 Z" fill="#FEF9C3" />
                </g>
              </g>
            )}

            {/* Ice Fishing Hole, Stool & Red Bucket */}
            {fishingActive && sim.camp.holeScale > 0.02 && (
              <g>
                <g transform={`translate(${st.holeX}, ${st.holeY + 2}) scale(${sim.camp.holeScale})`}>
                  <ellipse cx={0} cy={0} rx={15} ry={6} fill={isDark ? 'rgba(224,242,254,0.65)' : '#FFFFFF'} />
                  <ellipse cx={0} cy={0} rx={11.8} ry={4.4} fill="#0B2239" stroke={isDark ? '#7DD3FC' : '#38BDF8'} strokeWidth={1.1} />
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={3.5 + (Math.sin(sim.totalTime * 3) * 0.5 + 0.5) * 5.5}
                    ry={1.3 + (Math.sin(sim.totalTime * 3) * 0.5 + 0.5) * 2}
                    fill="none"
                    stroke="rgba(186,230,253,0.55)"
                    strokeWidth={0.9}
                  />
                </g>
                <g transform={`translate(${st.otterX}, ${st.otterY}) scale(${sim.camp.holeScale})`}>
                  <line x1={-6} y1={-5} x2={-8} y2={2} stroke="#78350F" strokeWidth={2.2} strokeLinecap="round" />
                  <line x1={6} y1={-5} x2={8} y2={2} stroke="#78350F" strokeWidth={2.2} strokeLinecap="round" />
                  <rect x={-9} y={-7.5} width={18} height={3.5} rx={1.2} fill="#B45309" stroke="#451A03" strokeWidth={0.7} />
                </g>
                {otterIsFishing && (
                  <g transform={`translate(${st.bucketX}, ${st.bucketY}) scale(${sim.camp.holeScale})`}>
                    {fi.fishCount > 0 && (
                      <path d="M -2 -8 Q -6 -15 -1 -16 Q 2 -12 3 -8 Z" fill="#93C5FD" stroke="#1E293B" strokeWidth={0.7} />
                    )}
                    <path d="M -5.2 -8.5 L 5.2 -8.5 L 4.3 1 L -4.3 1 Z" fill="#EF4444" stroke="#1E293B" strokeWidth={0.8} strokeLinejoin="round" />
                    <ellipse cx={0} cy={-8.5} rx={5.2} ry={1.5} fill="#FCA5A5" stroke="#1E293B" strokeWidth={0.7} />
                  </g>
                )}
              </g>
            )}
          </g>
        )}

        {/* === PACKED WOODEN CAMP SLED pulled across the lake during migration! === */}
        {sim.camp.phase === 'travel' && (
          <g>
            {bear && (
              <line
                x1={bear.x - sim.camp.sledFacing * 8}
                y1={bear.y - 8}
                x2={sim.camp.sledX + sim.camp.sledFacing * 15}
                y2={sim.camp.sledY - 2}
                stroke={isDark ? 'rgba(226,232,240,0.68)' : 'rgba(51,65,85,0.55)'}
                strokeWidth={1.3}
              />
            )}
            <g transform={`translate(${sim.camp.sledX}, ${sim.camp.sledY}) scale(${sim.camp.sledFacing}, 1)`}>
              {/* Curved sled runners */}
              <path
                d="M -18 3 L 14 3 Q 20 3 21 -3"
                fill="none"
                stroke="#92400E"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
              {/* Wooden plank deck */}
              <rect x={-16} y={-2} width={30} height={4} rx={1} fill="#B45309" stroke="#451A03" strokeWidth={0.8} />
              {/* Packed rolled tent/igloo bundle, firewood & miniature wrapped tree crate */}
              <rect x={-13} y={-11} width={12} height={9} rx={2} fill="#E0F2FE" stroke="#475569" strokeWidth={0.85} />
              <rect x={0} y={-12} width={10} height={10} rx={3} fill="#15803D" stroke="#052E16" strokeWidth={0.8} />
              <circle cx={5} cy={-7} r={1.8} fill="#FACC15" />
              <rect x={-6} y={-15.5} width={11} height={4.5} rx={2.2} fill="#D97706" stroke="#451A03" strokeWidth={0.75} />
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
          const airHeight =
            a.action === 'spin'
              ? Math.sin(u * Math.PI) * 6
              : a.id === 'owl'
                ? 14
                : 0;
          const shadowScale = Math.max(0.45, 1 - airHeight / 42);
          const animalLean =
            a.id === 'otter' && otterIsFishing
              ? fi.otterLean
              : a.action === 'hockey' || a.action === 'kite' || a.action === 'build' || a.action === 'move'
                ? Math.max(-9, Math.min(9, a.vx * 0.14 * a.facing))
                : 0;

          const pose: AnimalPose = {
            facing: a.facing,
            action: a.action,
            actionProgress: u,
            lean: animalLean,
            airHeight,
            stridePhase: a.stridePhase,
            trailSway: a.trailSway,
            time: sim.totalTime,
            blinking: a.blinking,
            holdingStick: hockeyActive && (a.id === 'penguin' || a.id === 'fox'),
            stickSwing: a.stickSwing,
            holdingKite: kitingActive && a.id === 'bunny',
            holdingRod: Boolean(a.id === 'otter' && otterIsFishing),
            rodBend: fi.rodBend,
            rodLift: fi.rodLift,
            carryingBlock: iglooActive && a.id === 'bear' && a.carryingBlock,
            carryingPack: a.carryingPack,
            carryingBucket: a.carryingBucket,
            holdingMallow: campfireActive && a.id === 'redpanda' && (a.routine === 'work' || a.routine === 'visit'),
            mallowToast: sim.campfire.mallowToast,
            carryingOrnament: treeActive && a.id === 'owl' && a.carryingOrnament && a.routine === 'work',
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

        {/* === FISHING LINE, BOBBER & HOOKED FISH (drawn above otter so line connects cleanly!) === */}
        {otterIsFishing && (
          <g>
            <line
              x1={rodTipX}
              y1={rodTipY}
              x2={lineEndX}
              y2={lineEndY}
              stroke={
                fi.phase === 'bite' || fi.phase === 'reel'
                  ? 'rgba(255, 255, 255, 0.96)'
                  : 'rgba(241, 245, 249, 0.78)'
              }
              strokeWidth={fi.phase === 'reel' ? 1.2 : 0.95}
            />
            <circle
              cx={bobberX}
              cy={bobberY}
              r={2.3}
              fill="#EF4444"
              stroke="#FFFFFF"
              strokeWidth={0.8}
            />
            {fi.fishVisible && (
              <g
                transform={`translate(${fi.fishX}, ${fi.fishY + 4}) rotate(${
                  90 + fi.fishWriggle
                })`}
              >
                <path
                  d="M -6 0 Q 0 -4.8 6 0 Q 0 4.8 -6 0 Z"
                  fill="#BAE6FD"
                  stroke="#0F172A"
                  strokeWidth={0.85}
                />
                <polygon
                  points="5,0 9.5,-3.5 9.5,3.5"
                  fill="#7DD3FC"
                  stroke="#0F172A"
                  strokeWidth={0.7}
                />
                <circle cx={-2.5} cy={-1} r={0.8} fill="#0F172A" />
              </g>
            )}
          </g>
        )}

        {/* === DROPPED CHRISTMAS PRESENT BOXES (parachute down for the group!) === */}
        {sim.presents.map((pr) => {
          const isFalling = pr.phase === 'falling';
          const isOpening = pr.phase === 'opening';
          const swayDeg = isFalling ? Math.sin(pr.timer * 3.4 + pr.swayOffset) * 10 : 0;
          const fadeOut = isOpening ? Math.max(0, 1 - pr.openProgress) : 1;
          const lidLift = isOpening ? pr.openProgress * 11 : 0;
          const lidTilt = isOpening ? -pr.openProgress * 28 : 0;
          const landBounce =
            pr.phase === 'landed' && pr.timer < 0.35
              ? -Math.sin((pr.timer / 0.35) * Math.PI) * 3.8
              : 0;
          const idleGlow = pr.phase === 'landed' ? 0.22 + 0.14 * Math.sin(sim.totalTime * 4 + pr.id) : 0;

          return (
            <g
              key={pr.id}
              transform={`translate(${pr.x}, ${pr.y + landBounce}) rotate(${swayDeg})`}
              opacity={fadeOut}
            >
              {/* Subtle festive shadow & golden shimmer on ice */}
              {!isFalling && (
                <>
                  <ellipse cx={0} cy={6} rx={10} ry={3} fill="rgba(15, 23, 42, 0.28)" />
                  <ellipse cx={0} cy={1} rx={14} ry={9} fill="#FDE68A" opacity={idleGlow} />
                </>
              )}

              {/* Cute mini-parachute while drifting down */}
              {isFalling && (
                <g transform="translate(0, -16)">
                  <line x1={-9} y1={0} x2={-4} y2={11} stroke="#FEF3C7" strokeWidth={0.85} opacity={0.88} />
                  <line x1={9} y1={0} x2={4} y2={11} stroke="#FEF3C7" strokeWidth={0.85} opacity={0.88} />
                  <line x1={0} y1={0} x2={0} y2={11} stroke="#FEF3C7" strokeWidth={0.75} opacity={0.75} />
                  <path
                    d="M -10 1 Q 0 -11 10 1 Q 5 -1 0 1 Q -5 -1 -10 1 Z"
                    fill="#FFFBEB"
                    stroke="#DC2626"
                    strokeWidth={0.95}
                  />
                  <path d="M -3.5 -3.5 Q 0 -8.5 3.5 -3.5 L 2 0.2 L -2 0.2 Z" fill="#DC2626" opacity={0.88} />
                </g>
              )}

              {/* Present box body */}
              <rect
                x={-7}
                y={-5}
                width={14}
                height={11}
                rx={1.5}
                fill={pr.boxColor}
                stroke="rgba(15, 23, 42, 0.5)"
                strokeWidth={0.9}
              />
              <rect x={-1.6} y={-5} width={3.2} height={11} fill={pr.ribbonColor} />
              <rect x={-7} y={-0.6} width={14} height={2.4} fill={pr.ribbonColor} opacity={0.92} />

              {/* Inner golden glow when opening */}
              {isOpening && (
                <circle cx={0} cy={-5} r={5 + pr.openProgress * 6} fill="#FDE047" opacity={(1 - pr.openProgress) * 0.75} />
              )}

              {/* Lid + cute bow */}
              <g transform={`translate(0, ${-5 - lidLift}) rotate(${lidTilt})`}>
                <rect
                  x={-8.2}
                  y={-3.2}
                  width={16.4}
                  height={3.6}
                  rx={1.1}
                  fill={pr.boxColor}
                  stroke="rgba(15, 23, 42, 0.5)"
                  strokeWidth={0.85}
                />
                <rect x={-1.6} y={-3.2} width={3.2} height={3.6} fill={pr.ribbonColor} />
                {/* Bow loops */}
                <ellipse cx={-3.2} cy={-4.6} rx={3.1} ry={1.7} transform="rotate(-18 -3.2 -4.6)" fill={pr.ribbonColor} />
                <ellipse cx={3.2} cy={-4.6} rx={3.1} ry={1.7} transform="rotate(18 3.2 -4.6)" fill={pr.ribbonColor} />
                <circle cx={0} cy={-4.1} r={1.3} fill={pr.ribbonColor} stroke="rgba(15, 23, 42, 0.25)" strokeWidth={0.6} />
              </g>
            </g>
          );
        })}

        {/* === OCCASIONAL SANTA & 3-REINDEER FLYBY HIGH ACROSS THE SKY === */}
        {sim.santa.active && (() => {
          const sa = sim.santa;
          const sx =
            sa.dir === 1
              ? lerp(-148, size.width + 148, sa.progress)
              : lerp(size.width + 148, -148, sa.progress);
          const sy =
            47 - Math.sin(sa.progress * Math.PI) * 12 + Math.sin(sim.totalTime * 1.9) * 1.8;
          const tilt = (0.5 - sa.progress) * -6 + Math.sin(sim.totalTime * 1.7) * 1.1;
          const fade = Math.min(1, sa.progress / 0.09, (1 - sa.progress) / 0.09);
          const g1 = Math.sin(sim.totalTime * 8.2);
          const g2 = Math.sin(sim.totalTime * 8.2 + 1.25);
          const g3 = Math.sin(sim.totalTime * 8.2 + 2.5);
          const nosePulse = 0.55 + 0.45 * Math.sin(sim.totalTime * 7.5);

          const renderReindeer = (x: number, y: number, legSwing: number, isRudolph: boolean) => (
            <g transform={`translate(${x}, ${y})`}>
              {/* Back & front galloping legs */}
              <path
                d={`M -6 3 L ${-9 - legSwing * 4.5} 10 M -3 3 L ${-4 - legSwing * 3.5} 9.5`}
                stroke="#6B4423"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d={`M 5 2.5 L ${8 + legSwing * 4.5} 9 M 7 2 L ${10.5 + legSwing * 3.5} 7.5`}
                stroke="#6B4423"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Fluffy tail */}
              <circle cx="-9.5" cy="-1" r="1.4" fill="#F5E6D3" />
              {/* Body */}
              <ellipse cx="0" cy="0" rx="8.5" ry="4" fill="#8B5A2B" />
              {/* Tiny red festive saddle harness */}
              <rect x="-2.2" y="-3.8" width="4.4" height="5.2" rx="1.2" fill="#DC2626" />
              <line x1="-2.2" y1="-1" x2="2.2" y2="-1" stroke="#FBBF24" strokeWidth="0.9" />
              {/* Neck & head */}
              <path d="M 5 -1.5 L 10.5 -7.5 L 13 -6.5 L 8 0.5 Z" fill="#8B5A2B" />
              <ellipse cx="12.5" cy="-7" rx="4.2" ry="2.7" transform="rotate(-12 12.5 -7)" fill="#9A6633" />
              {/* Ear */}
              <ellipse cx="9.2" cy="-9.2" rx="1.8" ry="0.9" transform="rotate(-38 9.2 -9.2)" fill="#7A4C22" />
              {/* Branching antlers */}
              <path
                d="M 10.5 -9.5 L 9.5 -14.2 M 9.9 -12 L 12 -13.4 M 11.4 -9.5 L 12.8 -14 M 12.1 -11.9 L 14 -12.6"
                stroke="#D6C2A8"
                strokeWidth="1.05"
                strokeLinecap="round"
              />
              {/* Eye */}
              <circle cx="13.2" cy="-7.6" r="0.7" fill="#0F172A" />
              {/* Nose (Rudolph glows softly red!) */}
              {isRudolph && (
                <circle
                  cx="16.4"
                  cy="-6.7"
                  r={3.4 + nosePulse * 1.6}
                  fill="#EF4444"
                  opacity={0.34 + nosePulse * 0.28}
                />
              )}
              <circle
                cx="16.4"
                cy="-6.7"
                r={isRudolph ? 1.6 : 1.1}
                fill={isRudolph ? '#EF4444' : '#3B2314'}
              />
            </g>
          );

          return (
            <g
              transform={`translate(${sx}, ${sy}) scale(${sa.dir}, 1) rotate(${tilt})`}
              opacity={Math.max(0, fade)}
            >
              {/* Soft golden moonbeam halo behind sleigh */}
              <ellipse cx="-26" cy="2" rx="34" ry="12" fill="#FDE68A" opacity={isDark ? 0.12 : 0.18} />

              {/* Golden reins linking sleigh through all 3 reindeer */}
              <path
                d="M -14 0 Q 0 -3.5 12 -5 Q 23 -6.5 34 -6 Q 45 -6.5 56 -7"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="1.05"
                opacity="0.92"
              />
              <path
                d="M -14 2 Q -1 1 11 -1 Q 22 -2.5 33 -2.5 Q 44 -3 55 -3.5"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="0.9"
                opacity="0.78"
              />

              {/* Three galloping reindeer — lead Rudolph shines up front! */}
              {renderReindeer(12, -1.5 + g1 * 1.3, g1, false)}
              {renderReindeer(34, -2.5 + g2 * 1.4, g2, false)}
              {renderReindeer(56, -3.5 + g3 * 1.5, g3, true)}

              {/* Sleigh golden curled runners */}
              <path
                d="M -48 11 L -14 11 Q -7 11 -6.5 6.5 Q -6.5 4.2 -9 4.5"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <line x1="-40" y1="6" x2="-40" y2="11" stroke="#D97706" strokeWidth="1.5" />
              <line x1="-22" y1="6" x2="-22" y2="11" stroke="#D97706" strokeWidth="1.5" />

              {/* Cozy gift sack & tiny wrapped presents */}
              <circle cx="-41" cy="-2" r="6.2" fill="#B45309" />
              <rect x="-36.5" y="-5" width="5.8" height="5.5" rx="0.8" fill="#10B981" />
              <line x1="-33.6" y1="-5" x2="-33.6" y2="0.5" stroke="#FDE047" strokeWidth="0.9" />
              <rect x="-44.5" y="-7.5" width="4.8" height="4.4" rx="0.7" fill="#3B82F6" />
              <line x1="-42.1" y1="-7.5" x2="-42.1" y2="-3.1" stroke="#FDE68A" strokeWidth="0.8" />

              {/* Santa figure waving joyfully */}
              <g transform="translate(-26, -3)">
                {/* Red coat torso */}
                <path d="M -5.5 7 C -5.5 0, 5.5 0, 5.5 7 Z" fill="#DC2626" />
                <line x1="0" y1="1.5" x2="0" y2="6.5" stroke="#F8FAFC" strokeWidth="1.4" />
                {/* Waving arm */}
                <path
                  d={`M 3.5 2.5 L ${8.5} ${-3 + Math.sin(sim.totalTime * 7.5) * 1.8}`}
                  stroke="#DC2626"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle
                  cx={8.7}
                  cy={-3.2 + Math.sin(sim.totalTime * 7.5) * 1.8}
                  r="1.4"
                  fill="#F8FAFC"
                />
                {/* Head & rosy cheeks */}
                <circle cx="0" cy="-2.5" r="4" fill="#FDE2C8" />
                {/* Fluffy white beard */}
                <path d="M -3.8 -1.5 Q 0 4.2 3.8 -1.5 Q 1.5 -0.8 0 -1.2 Q -1.5 -0.8 -3.8 -1.5 Z" fill="#FFFFFF" />
                <circle cx="1.6" cy="-3" r="0.6" fill="#0F172A" />
                <circle cx="2.7" cy="-2" r="0.75" fill="#FCA5A5" opacity="0.85" />
                {/* Pointed red Santa hat with white trim & pom-pom */}
                <path d="M -4.2 -5 Q -1 -12 -6.8 -10.5 L -3.2 -4.8 Z" fill="#DC2626" />
                <path d="M -4.2 -5 Q 0 -10.5 4.2 -5 Z" fill="#DC2626" />
                <rect x="-4.6" y="-6.2" width="9.2" height="2" rx="1" fill="#FFFFFF" />
                <circle cx="-6.8" cy="-10.5" r="1.45" fill="#FFFFFF" />
              </g>

              {/* Crimson sleigh body */}
              <path
                d="M -47 -1 Q -45 7.5 -35 7.5 L -16 7.5 Q -10 7.5 -10 1.5 L -13 0.5 Q -19 2 -28 2 L -41 2 Q -44.5 2 -47 -1 Z"
                fill="#DC2626"
                stroke="#991B1B"
                strokeWidth="0.9"
              />
              <path
                d="M -46 0.2 L -13 1.4"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </g>
          );
        })()}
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
