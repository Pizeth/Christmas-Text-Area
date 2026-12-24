import React from 'react';
import { AnimalId, IceAction } from '../types';

export interface AnimalPose {
  facing: 1 | -1;
  action: IceAction;
  actionProgress: number; // 0 to 1
  lean: number; // degrees
  airHeight: number; // px above ice
  stridePhase: number;
  trailSway: number; // -1 to 1
  time: number;
  blinking: boolean;
  holdingStick?: boolean;
  stickSwing?: number; // -1 windup to +1 follow-through
  holdingKite?: boolean;
  holdingRod?: boolean;
  rodBend?: number; // 0 relaxed to 1 fish bite bend
  rodLift?: number; // 0 resting to 1.15 raised high to hoist caught fish
  carryingBlock?: boolean;
  carryingPack?: boolean;
  carryingBucket?: boolean;
  holdingMallow?: boolean;
  mallowToast?: number; // 0 white to 1 golden-toasted
  carryingOrnament?: boolean;
  goalCheer?: boolean;
}

/** Exact offset from animal feet (0,0) to the fishing rod tip, accounting for bend, lift, lean, and facing. */
export function getFishingRodTipOffset(
  rodBend: number,
  rodLift: number,
  lean: number,
  facing: 1 | -1
): { dx: number; dy: number } {
  const localTipX = 27 - rodBend * 4;
  const localTipY = -24 + rodBend * 18;
  const liftRad = (-rodLift * 68 * Math.PI) / 180;
  const lx = 8 + localTipX * Math.cos(liftRad) - localTipY * Math.sin(liftRad);
  const ly = -13 + localTipX * Math.sin(liftRad) + localTipY * Math.cos(liftRad);

  // Rotate around body pivot (0, -10) by lean degrees
  const leanRad = (lean * Math.PI) / 180;
  const rx = lx * Math.cos(leanRad) - (ly + 10) * Math.sin(leanRad);
  const ry = lx * Math.sin(leanRad) + (ly + 10) * Math.cos(leanRad) - 10;

  return { dx: rx * facing, dy: ry };
}

interface LakeAnimalProps {
  animal: AnimalId;
  pose: AnimalPose;
  isDark: boolean;
}

export const LakeAnimal: React.FC<LakeAnimalProps> = ({
  animal,
  pose,
  isDark,
}) => {
  const {
    facing,
    action,
    actionProgress,
    lean,
    airHeight,
    stridePhase,
    trailSway,
    time,
    blinking,
    holdingStick = false,
    stickSwing = 0,
    holdingKite = false,
    holdingRod = false,
    rodBend = 0,
    rodLift = 0,
    carryingBlock = false,
    carryingPack = false,
    carryingBucket = false,
    holdingMallow = false,
    mallowToast = 0,
    carryingOrnament = false,
    goalCheer = false,
  } = pose;
  const stroke = isDark ? '#0B121E' : '#1E293B';

  // Twirl scaleX during spin
  const spinScaleX =
    action === 'spin'
      ? Math.max(0.28, Math.abs(Math.cos(actionProgress * Math.PI * 4))) *
        (Math.cos(actionProgress * Math.PI * 4) >= 0 ? 1 : -1)
      : 1;

  // Gentle stride bounce
  const bob =
    action === 'glide' ||
    action === 'hockey' ||
    action === 'kite' ||
    action === 'build' ||
    action === 'move' ||
    action === 'decorate'
      ? Math.abs(Math.sin(stridePhase)) * 1.9
      : action === 'nap'
        ? Math.sin(time * 2.1) * 0.8
        : 0;

  const isSliding = action === 'slide';
  const isTumbling = action === 'tumble';
  const isNapping = action === 'nap';
  const isWaving = action === 'wave' || goalCheer;
  const isCocoa = action === 'cocoa';
  const isHappy =
    action === 'spin' ||
    action === 'jump' ||
    action === 'wave' ||
    action === 'slide' ||
    action === 'slapshot' ||
    goalCheer;

  const sway = trailSway * 10;
  const flutter =
    Math.sin(time * 7.8 + (animal === 'fox' ? 1.5 : 0)) *
    (1.8 + Math.abs(trailSway) * 1.8);

  const waveAngle = isWaving
    ? -48 + Math.sin(time * 12) * 20
    : holdingKite
      ? -32
      : action === 'jump'
        ? -38
        : 0;

  const drawEyes = (lx: number, rx: number, y: number, r = 1.65) => {
    if (isTumbling) {
      return (
        <g stroke={stroke} strokeWidth={1.35} strokeLinecap="round" fill="none">
          <path d={`M ${lx - 1.5} ${y - 1.5} L ${lx + 1.5} ${y + 1.5} M ${lx + 1.5} ${y - 1.5} L ${lx - 1.5} ${y + 1.5}`} />
          <path d={`M ${rx - 1.5} ${y - 1.5} L ${rx + 1.5} ${y + 1.5} M ${rx + 1.5} ${y - 1.5} L ${rx - 1.5} ${y + 1.5}`} />
        </g>
      );
    }
    if (isNapping) {
      return (
        <g stroke={stroke} strokeWidth={1.4} strokeLinecap="round" fill="none">
          <path d={`M ${lx - 2} ${y} Q ${lx} ${y + 2} ${lx + 2} ${y}`} />
          <path d={`M ${rx - 2} ${y} Q ${rx} ${y + 2} ${rx + 2} ${y}`} />
        </g>
      );
    }
    if (isHappy) {
      return (
        <g stroke={stroke} strokeWidth={1.55} strokeLinecap="round" fill="none">
          <path d={`M ${lx - 2} ${y + 1} Q ${lx} ${y - 2} ${lx + 2} ${y + 1}`} />
          <path d={`M ${rx - 2} ${y + 1} Q ${rx} ${y - 2} ${rx + 2} ${y + 1}`} />
        </g>
      );
    }
    if (blinking) {
      return (
        <g stroke={stroke} strokeWidth={1.45} strokeLinecap="round" fill="none">
          <line x1={lx - 1.8} y1={y} x2={lx + 1.8} y2={y} />
          <line x1={rx - 1.8} y1={y} x2={rx + 1.8} y2={y} />
        </g>
      );
    }
    return (
      <g>
        <circle cx={lx} cy={y} r={r} fill={stroke} />
        <circle cx={rx} cy={y} r={r} fill={stroke} />
        <circle cx={lx - 0.5} cy={y - 0.55} r={0.55} fill="#FFFFFF" />
        <circle cx={rx - 0.5} cy={y - 0.55} r={0.55} fill="#FFFFFF" />
      </g>
    );
  };

  // Gleaming tiny silver ice skate blade
  const drawSkate = (x: number, y: number, angle = 0) => (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`}>
      <path
        d="M -3.2 -2 L 3.2 -2 L 3.6 0 L -3.2 0 Z"
        fill="#334155"
        stroke={stroke}
        strokeWidth={0.85}
        strokeLinejoin="round"
      />
      <path
        d="M -4 1.3 L 4.6 1.3 Q 5.8 1.3 6.1 -0.3"
        fill="none"
        stroke="#F1F5F9"
        strokeWidth={1.55}
        strokeLinecap="round"
      />
    </g>
  );

  // Curved miniature wooden hockey stick with team tape
  const drawHockeyStick = (tapeColor: string) => {
    const swingAngle = goalCheer
      ? -62 + Math.sin(time * 12) * 14
      : stickSwing * 38;
    return (
      <g transform={`translate(7.5, -13) rotate(${swingAngle})`}>
        {/* Wooden shaft */}
        <line
          x1={-1}
          y1={-2}
          x2={12}
          y2={12.5}
          stroke="#B45309"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <line
          x1={-1}
          y1={-2}
          x2={12}
          y2={12.5}
          stroke="#FDE68A"
          strokeWidth={0.8}
          strokeLinecap="round"
          opacity={0.45}
        />
        {/* Handle grip tape */}
        <line
          x1={-1.5}
          y1={-2.5}
          x2={2.2}
          y2={1.6}
          stroke={tapeColor}
          strokeWidth={2.9}
          strokeLinecap="round"
        />
        {/* Curved stick blade hugging ice */}
        <path
          d="M 11.4 11.8 L 19.2 12.2 Q 21.4 12.2 21.6 9.8"
          fill="none"
          stroke="#1E293B"
          strokeWidth={2.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 13.8 12.0 L 18.8 12.1"
          fill="none"
          stroke={tapeColor}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </g>
    );
  };

  // Cute steaming mug of hot cocoa
  const drawCocoaMug = (x: number, y: number) => (
    <g transform={`translate(${x}, ${y})`}>
      <path
        d={`M -1.5 -5.5 Q ${-3 + Math.sin(time * 4) * 1.4} -9 -1 -12`}
        fill="none"
        stroke={isDark ? '#E2E8F0' : '#94A3B8'}
        strokeWidth={1.15}
        strokeLinecap="round"
        opacity={0.8}
      />
      <path
        d={`M 2 -5 Q ${3.5 - Math.sin(time * 4) * 1.2} -8.5 1.5 -11.5`}
        fill="none"
        stroke={isDark ? '#E2E8F0' : '#94A3B8'}
        strokeWidth={1}
        strokeLinecap="round"
        opacity={0.58}
      />
      <rect
        x={-3.8}
        y={-3.5}
        width={7.2}
        height={6.6}
        rx={1.6}
        fill="#E05A47"
        stroke={stroke}
        strokeWidth={1.05}
      />
      <path
        d="M 3.4 -1.8 Q 5.8 -1.8 5.8 0 Q 5.8 1.8 3.4 1.8"
        fill="none"
        stroke="#E05A47"
        strokeWidth={1.25}
      />
      <ellipse cx={-0.2} cy={-3.4} rx={3.3} ry={1.0} fill="#78350F" />
    </g>
  );

  // Cute curved fishing rod that actually lifts up and back when reeling in a fish!
  const drawFishingRod = () => {
    const bendY = -28 + rodBend * 13;
    const tipX = 27 - rodBend * 4;
    const tipY = -24 + rodBend * 18;
    const liftAngle = -rodLift * 68;
    return (
      <g transform={`translate(8, -13) rotate(${liftAngle})`}>
        <path
          d={`M 0 0 Q 14 ${bendY} ${tipX} ${tipY}`}
          fill="none"
          stroke="#92400E"
          strokeWidth={2.0}
          strokeLinecap="round"
        />
        <line x1={-1} y1={1} x2={3} y2={-3} stroke="#F59E0B" strokeWidth={2.8} strokeLinecap="round" />
        {/* Tiny brass reel */}
        <circle cx={4.2} cy={-2} r={2.1} fill="#FACC15" stroke={stroke} strokeWidth={0.8} />
      </g>
    );
  };

  // Tiny canvas hiking backpack + rolled blanket worn while packing up and relocating!
  const drawBackpack = () => (
    <g transform="translate(-10.5, -14.5)">
      <rect
        x={-5.6}
        y={-6}
        width={6.8}
        height={10.5}
        rx={2.2}
        fill="#D97706"
        stroke={stroke}
        strokeWidth={1.0}
      />
      <rect
        x={-5.8}
        y={-8.4}
        width={7.2}
        height={3.6}
        rx={1.8}
        fill="#10B981"
        stroke={stroke}
        strokeWidth={0.9}
      />
      <line x1={-4.6} y1={-0.8} x2={0.2} y2={-0.8} stroke="#78350F" strokeWidth={1.1} />
    </g>
  );

  // Portable red fish bucket carried by otter while relocating between fishing holes
  const drawCarriedBucket = () => (
    <g transform="translate(11.5, -7)">
      <path d="M -3.5 -6.5 Q 0 -10.5 3.5 -6.5" fill="none" stroke="#CBD5E1" strokeWidth={1.0} />
      <path
        d="M -4 -6 L 4 -6 L 3.3 1.5 L -3.3 1.5 Z"
        fill="#EF4444"
        stroke={stroke}
        strokeWidth={0.85}
        strokeLinejoin="round"
      />
      <ellipse cx={0} cy={-6} rx={4} ry={1.1} fill="#FCA5A5" stroke={stroke} strokeWidth={0.65} />
    </g>
  );

  // Frosted snow block carried while building the igloo
  const drawSnowBlock = () => (
    <g transform="translate(11, -15)">
      <rect
        x={-6}
        y={-5}
        width={13}
        height={9}
        rx={2.2}
        fill="#F0F9FF"
        stroke={isDark ? '#7DD3FC' : '#64748B'}
        strokeWidth={1.15}
      />
      <line x1={-4} y1={-2.5} x2={5} y2={-2.5} stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );

  // Thin roasting stick holding a marshmallow that toasts from white -> golden
  const drawMarshmallowStick = () => {
    const r = Math.round(255 - mallowToast * 40);
    const g = Math.round(253 - mallowToast * 86);
    const b = Math.round(248 - mallowToast * 155);
    const fill = `rgb(${r}, ${g}, ${b})`;
    return (
      <g transform={`translate(8, -12) rotate(${-10 + Math.sin(time * 3.5) * 4})`}>
        <line
          x1={0}
          y1={2}
          x2={20}
          y2={-7}
          stroke="#78350F"
          strokeWidth={1.7}
          strokeLinecap="round"
        />
        <rect
          x={17.5}
          y={-11.2}
          width={6.6}
          height={6.6}
          rx={2.1}
          fill={fill}
          stroke={stroke}
          strokeWidth={0.9}
        />
        {mallowToast > 0.45 && (
          <circle cx={21.5} cy={-8} r={1.6} fill="#92400E" opacity={(mallowToast - 0.45) * 0.7} />
        )}
      </g>
    );
  };

  // Subtle crisp outline halo on dark frozen lakes so characters pop brilliantly
  const bodyRot = isSliding
    ? 68
    : isTumbling
      ? -18 + Math.sin(time * 14) * 8
      : lean;

  const yOffset = isSliding
    ? -6
    : isNapping
      ? 3
      : isTumbling
        ? 2
        : -airHeight - bob;

  const backLegSwing = Math.sin(stridePhase) * 3.8;
  const frontLegSwing = -Math.sin(stridePhase) * 3.8;

  return (
    <g transform={`translate(0, ${yOffset}) scale(${facing * spinScaleX}, 1)`}>
      {/* Spinning delicate aura ring */}
      {action === 'spin' && (
        <ellipse
          cx={0}
          cy={-2}
          rx={19}
          ry={5.5}
          fill="none"
          stroke={isDark ? '#E0F2FE' : '#FFFFFF'}
          strokeWidth={1.7}
          strokeDasharray="6 5"
          opacity={0.9}
        />
      )}

      {/* Tumble dizzy floating stars */}
      {isTumbling && (
        <g transform={`translate(${Math.sin(time * 7) * 8}, -36)`}>
          <circle cx={0} cy={0} r={2.3} fill="#FBBF24" />
          <circle cx={9} cy={3} r={1.7} fill="#FDE68A" />
        </g>
      )}

      <g
        transform={`rotate(${bodyRot} 0 -10) scale(${isNapping ? 1.08 : 1}, ${isNapping ? 0.78 : 1})`}
      >
        {/* === PENGUIN (Red Team Hockey / Belly Slide) === */}
        {animal === 'penguin' && (
          <g>
            {!isNapping && (
              <>
                {drawSkate(-4.5 + backLegSwing, -1.2, isSliding ? -35 : 0)}
                {drawSkate(4.8 + frontLegSwing, -1.2, isSliding ? -35 : 0)}
              </>
            )}

            {/* Scarf tail */}
            <path
              d={`M -7 -15.5 Q ${-14 - sway * 0.6} ${-14 + flutter * 0.75} ${-19 - sway * 0.95} ${-12 + flutter}`}
              fill="none"
              stroke="#EF4444"
              strokeWidth={4.4}
              strokeLinecap="round"
            />

            {/* Plump dark slate body */}
            <ellipse
              cx={0}
              cy={-16}
              rx={11.5}
              ry={13.5}
              fill="#1E293B"
              stroke={isDark ? '#94A3B8' : stroke}
              strokeWidth={1.3}
            />
            <ellipse cx={1.8} cy={-14} rx={7.8} ry={10} fill="#FFFFFF" />

            {/* Red knit beanie / helmet stripe */}
            <path
              d="M -9.2 -23.5 C -8.5 -31.8 8.5 -31.8 9.2 -23.5 Z"
              fill="#EF4444"
              stroke={stroke}
              strokeWidth={1.2}
            />
            <rect
              x={-10}
              y={-25.2}
              width={20}
              height={3.6}
              rx={1.8}
              fill="#FFFFFF"
              stroke={stroke}
              strokeWidth={1.1}
            />
            <circle cx={-0.6 - sway * 0.08} cy={-31.2} r={2.6} fill="#FFFFFF" stroke={stroke} strokeWidth={1.05} />

            {/* Scarf wrap */}
            <path
              d="M -9.2 -16.5 Q 0 -13.2 9.4 -16.5"
              fill="none"
              stroke="#EF4444"
              strokeWidth={4.2}
              strokeLinecap="round"
            />

            {/* Flippers */}
            <ellipse
              cx={-11.2}
              cy={-14.5}
              rx={3}
              ry={6.5}
              fill="#1E293B"
              stroke={isDark ? '#94A3B8' : stroke}
              strokeWidth={1.1}
              transform={`rotate(${isSliding ? 25 : 18 - airHeight * 0.8} -11.2 -14.5)`}
            />
            <g transform={`translate(10.5, -14.5) rotate(${waveAngle - 16})`}>
              <ellipse
                cx={0}
                cy={0}
                rx={3}
                ry={6.4}
                fill="#1E293B"
                stroke={isDark ? '#94A3B8' : stroke}
                strokeWidth={1.1}
              />
            </g>

            {/* Cheeks */}
            <ellipse cx={-3.5} cy={-19.5} rx={2.1} ry={1.1} fill="#FDA4AF" opacity={0.78} />
            <ellipse cx={7.6} cy={-19.5} rx={2.1} ry={1.1} fill="#FDA4AF" opacity={0.78} />

            {drawEyes(-1.8, 6.2, -21.2, 1.65)}

            <path
              d="M 0.2 -19.8 L 4.4 -19.8 L 2.3 -16.8 Z"
              fill="#F59E0B"
              stroke={stroke}
              strokeWidth={0.95}
              strokeLinejoin="round"
            />

            {holdingStick && !isSliding && !isTumbling && drawHockeyStick('#EF4444')}
            {isCocoa && drawCocoaMug(12.5, -13)}
          </g>
        )}

        {/* === SNOW BUNNY (Kite Flyer!) === */}
        {animal === 'bunny' && (
          <g>
            {!isNapping && (
              <>
                {drawSkate(-4.2 + backLegSwing, -1.2)}
                {drawSkate(4.5 + frontLegSwing, -1.2)}
              </>
            )}

            <circle
              cx={-11.2}
              cy={-10}
              r={4.2}
              fill="#FFFFFF"
              stroke={stroke}
              strokeWidth={1.2}
            />

            {/* Floppy bunny ears */}
            <g transform={`rotate(${-14 - sway * 1.1 + flutter * 0.8} -4 -26)`}>
              <ellipse cx={-4.5} cy={-35} rx={3.4} ry={9.2} fill="#FFFFFF" stroke={stroke} strokeWidth={1.25} />
              <ellipse cx={-4.5} cy={-35} rx={1.6} ry={5.8} fill="#FBCFE8" />
            </g>
            <g transform={`rotate(${10 - sway * 0.8 - flutter * 0.6} 4 -26)`}>
              <ellipse cx={4.8} cy={-35.5} rx={3.4} ry={9.2} fill="#FFFFFF" stroke={stroke} strokeWidth={1.25} />
              <ellipse cx={4.8} cy={-35.5} rx={1.6} ry={5.8} fill="#FBCFE8" />
            </g>

            {/* Body */}
            <ellipse cx={0} cy={-15.5} rx={11.2} ry={12} fill="#FFFFFF" stroke={stroke} strokeWidth={1.3} />

            {/* Cozy sky-blue winter earmuffs */}
            <path d="M -10 -22 Q 0 -29.5 10 -22" fill="none" stroke="#38BDF8" strokeWidth={2.3} strokeLinecap="round" />
            <circle cx={-10.2} cy={-21} r={3.6} fill="#7DD3FC" stroke={stroke} strokeWidth={1.1} />
            <circle cx={10.2} cy={-21} r={3.6} fill="#7DD3FC" stroke={stroke} strokeWidth={1.1} />

            {/* Pink knit scarf fluttering */}
            <path
              d={`M -7 -15 Q ${-14 - sway * 0.6} ${-13.5 + flutter * 0.7} ${-18 - sway * 0.9} ${-11 + flutter}`}
              fill="none"
              stroke="#EC4899"
              strokeWidth={3.6}
              strokeLinecap="round"
            />
            <path d="M -8.6 -14.8 Q 0 -12 8.6 -14.8" fill="none" stroke="#EC4899" strokeWidth={3.6} strokeLinecap="round" />

            <ellipse cx={-4.2} cy={-18.8} rx={2.1} ry={1.15} fill="#FDA4AF" opacity={0.75} />
            <ellipse cx={7.2} cy={-18.8} rx={2.1} ry={1.15} fill="#FDA4AF" opacity={0.75} />

            {drawEyes(-2.2, 5.4, -20.5, 1.55)}
            <circle cx={1.8} cy={-18.6} r={1.15} fill="#EC4899" />

            {/* Paw holding kite spool or waving */}
            <g transform={`translate(9.6, -13.5) rotate(${waveAngle})`}>
              <ellipse cx={0} cy={0} rx={2.7} ry={4.2} fill="#FFFFFF" stroke={stroke} strokeWidth={1.15} />
              {holdingKite && (
                <rect x={-1.5} y={-5.2} width={3.2} height={4.4} rx={1} fill="#F59E0B" stroke={stroke} strokeWidth={0.8} />
              )}
            </g>

            {isCocoa && drawCocoaMug(12.2, -12.5)}
          </g>
        )}

        {/* === POLAR BEAR CUB (Graceful Figure Skater & Cocoa Lover) === */}
        {animal === 'bear' && (
          <g>
            {!isNapping && (
              <>
                {drawSkate(-5.5 + backLegSwing * 0.8, -1.2)}
                {drawSkate(5.5 + frontLegSwing * 0.8, -1.2)}
              </>
            )}

            <circle cx={-8.2} cy={-27.8} r={4.2} fill="#F8FAFC" stroke={stroke} strokeWidth={1.25} />
            <circle cx={-8.2} cy={-27.8} r={1.9} fill="#CBD5E1" />
            <circle cx={8.2} cy={-27.8} r={4.2} fill="#F8FAFC" stroke={stroke} strokeWidth={1.25} />
            <circle cx={8.2} cy={-27.8} r={1.9} fill="#CBD5E1" />

            <path
              d={`M -9 -15.5 Q ${-16 - sway * 0.5} ${-14.5 + flutter * 0.6} ${-20 - sway * 0.8} ${-13 + flutter}`}
              fill="none"
              stroke="#0EA5E9"
              strokeWidth={4.6}
              strokeLinecap="round"
            />

            <path
              d="M -13 -15.5 C -13 -29.5 13 -29.5 13 -15.5 C 13 -6.5 9.5 -4.5 0 -4.5 C -9.5 -4.5 -13 -6.5 -13 -15.5 Z"
              fill="#F8FAFC"
              stroke={stroke}
              strokeWidth={1.35}
            />

            <path d="M -11 -15 Q 0 -11.5 11 -15" fill="none" stroke="#0EA5E9" strokeWidth={4.5} strokeLinecap="round" />

            <ellipse cx={1.8} cy={-18.8} rx={4.2} ry={3} fill="#E2E8F0" opacity={0.65} />
            <ellipse cx={-5} cy={-19.2} rx={2.1} ry={1.15} fill="#FDA4AF" opacity={0.7} />
            <ellipse cx={8.2} cy={-19.2} rx={2.1} ry={1.15} fill="#FDA4AF" opacity={0.7} />

            {drawEyes(-2.6, 6.2, -21.5, 1.65)}
            <ellipse cx={2} cy={-19.6} rx={1.9} ry={1.35} fill="#334155" />

            <g transform={`translate(11.4, -13.2) rotate(${waveAngle})`}>
              <ellipse cx={0} cy={0} rx={3.1} ry={4.8} fill="#F8FAFC" stroke={stroke} strokeWidth={1.2} />
            </g>

            {carryingPack && drawBackpack()}
            {carryingBlock && drawSnowBlock()}
            {isCocoa && drawCocoaMug(13.5, -12.5)}
          </g>
        )}

        {/* === SEA OTTER (Ice Fisherman!) === */}
        {animal === 'otter' && (
          <g>
            {/* Rounded thick otter tail trailing gently */}
            <path
              d={`M -9 -8 Q ${-18 - sway * 0.4} -6 ${-21 - sway * 0.6} ${-11 + flutter * 0.4}`}
              fill="none"
              stroke="#78350F"
              strokeWidth={5.2}
              strokeLinecap="round"
            />

            {!isNapping && !holdingRod && (
              <>
                {drawSkate(-4.2 + backLegSwing, -1.2)}
                {drawSkate(4.4 + frontLegSwing, -1.2)}
              </>
            )}

            {/* Warm boots when sitting to fish */}
            {holdingRod && (
              <>
                <ellipse cx={-3.5} cy={-1.5} rx={3.6} ry={2.2} fill="#451A03" stroke={stroke} strokeWidth={0.9} />
                <ellipse cx={4.2} cy={-1.5} rx={3.6} ry={2.2} fill="#451A03" stroke={stroke} strokeWidth={0.9} />
              </>
            )}

            {/* Little round ears */}
            <circle cx={-8.4} cy={-24.5} r={3.2} fill="#92400E" stroke={stroke} strokeWidth={1.2} />
            <circle cx={8.2} cy={-24.5} r={3.2} fill="#92400E" stroke={stroke} strokeWidth={1.2} />

            {/* Warm cinnamon otter body */}
            <ellipse
              cx={0}
              cy={-14.5}
              rx={10.8}
              ry={12.4}
              fill="#92400E"
              stroke={stroke}
              strokeWidth={1.3}
            />
            {/* Cream otter face & chest belly */}
            <ellipse cx={1.4} cy={-19.2} rx={7.2} ry={5.4} fill="#FEF3C7" />
            <ellipse cx={1.2} cy={-11.2} rx={6.4} ry={5.8} fill="#FDE68A" opacity={0.85} />

            {/* Cozy mustard-gold knitted scarf */}
            <path
              d={`M -7.5 -14.2 Q ${-14 - sway * 0.45} ${-13 + flutter * 0.55} ${-17 - sway * 0.75} ${-11 + flutter * 0.75}`}
              fill="none"
              stroke="#EAB308"
              strokeWidth={3.8}
              strokeLinecap="round"
            />
            <path
              d="M -8.8 -14.0 Q 0 -11.4 8.8 -14.0"
              fill="none"
              stroke="#EAB308"
              strokeWidth={3.8}
              strokeLinecap="round"
            />

            {/* Cheeks */}
            <ellipse cx={-3.8} cy={-18.0} rx={1.9} ry={1.05} fill="#FDA4AF" opacity={0.7} />
            <ellipse cx={6.8} cy={-18.0} rx={1.9} ry={1.05} fill="#FDA4AF" opacity={0.7} />

            {/* Whiskers */}
            <g stroke={stroke} strokeWidth={0.85} strokeLinecap="round" opacity={0.65}>
              <line x1={-6.5} y1={-18.8} x2={-10.2} y2={-19.4} />
              <line x1={-6.5} y1={-17.2} x2={-10.0} y2={-16.6} />
              <line x1={8.8} y1={-18.8} x2={12.4} y2={-19.4} />
              <line x1={8.6} y1={-17.2} x2={12.0} y2={-16.6} />
            </g>

            {drawEyes(-2.2, 5.2, -20.5, 1.5)}
            <ellipse cx={1.8} cy={-18.2} rx={1.7} ry={1.2} fill="#451A03" />

            {/* Front paw */}
            <g transform={`translate(9.2, -13) rotate(${waveAngle})`}>
              <ellipse cx={0} cy={0} rx={2.5} ry={4.0} fill="#92400E" stroke={stroke} strokeWidth={1.1} />
            </g>

            {carryingPack && drawBackpack()}
            {holdingRod && drawFishingRod()}
            {carryingBucket && drawCarriedBucket()}
            {isCocoa && drawCocoaMug(12.2, -12.5)}
          </g>
        )}

        {/* === FOX (Teal Team Hockey Challenger!) === */}
        {animal === 'fox' && (
          <g>
            {!isNapping && (
              <>
                {drawSkate(-4.6 + backLegSwing, -1.2)}
                {drawSkate(4.6 + frontLegSwing, -1.2)}
              </>
            )}

            {/* Fluffy tail */}
            <path
              d={`M -9 -10 Q ${-20 - sway * 0.6} ${-15 + flutter} ${-19 - sway * 0.9} ${-24 + flutter * 0.7}`}
              fill="none"
              stroke="#F97316"
              strokeWidth={7.8}
              strokeLinecap="round"
            />
            <path
              d={`M ${-18 - sway * 0.85} ${-21 + flutter * 0.8} L ${-19.5 - sway * 0.92} ${-24.5 + flutter * 0.7}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={6.4}
              strokeLinecap="round"
            />

            {/* Ears */}
            <path d="M -9.2 -23 L -11 -34.5 L -2.2 -27 Z" fill="#F97316" stroke={stroke} strokeWidth={1.25} strokeLinejoin="round" />
            <path d="M -8.4 -26.5 L -9.2 -31.8 L -4.5 -27.5 Z" fill="#FFFFFF" />
            <path d="M 2.2 -27 L 10.2 -34.5 L 9.8 -23 Z" fill="#F97316" stroke={stroke} strokeWidth={1.25} strokeLinejoin="round" />
            <path d="M 4.5 -27.5 L 8.8 -31.8 L 8.2 -26.5 Z" fill="#FFFFFF" />

            {/* Body */}
            <ellipse cx={0} cy={-15.5} rx={11.4} ry={12.2} fill="#F97316" stroke={stroke} strokeWidth={1.3} />
            <path
              d="M -9.8 -16.8 C -6.5 -19.8 -1.5 -18.5 1.8 -17.2 C 5 -18.5 8 -19.8 10.4 -16.8 C 9 -8 5 -5.2 0 -5.2 C -5 -5.2 -9 -8 -9.8 -16.8 Z"
              fill="#FFF7ED"
            />

            {/* Teal hockey scarf */}
            <path d="M -9.4 -14.2 Q 0 -11.4 9.4 -14.2" fill="none" stroke="#14B8A6" strokeWidth={3.8} strokeLinecap="round" />

            {drawEyes(-2.6, 5.6, -21, 1.6)}
            <circle cx={1.8} cy={-18.8} r={1.45} fill={stroke} />

            <g transform={`translate(9.6, -12.5) rotate(${waveAngle})`}>
              <ellipse cx={0} cy={0} rx={2.6} ry={4.2} fill="#F97316" stroke={stroke} strokeWidth={1.15} />
            </g>

            {holdingStick && !isSliding && !isTumbling && drawHockeyStick('#14B8A6')}
            {isCocoa && drawCocoaMug(12.2, -12.2)}
          </g>
        )}

        {/* === RED PANDA (Campfire Marshmallow Griller!) === */}
        {animal === 'redpanda' && (
          <g>
            {/* Fluffy ringed red-panda tail */}
            <path
              d={`M -9 -8 Q ${-19 - sway * 0.4} -6 ${-23 - sway * 0.5} -15`}
              fill="none"
              stroke="#C2410C"
              strokeWidth={7.4}
              strokeLinecap="round"
            />
            <path
              d="M -14 -8 L -16 -9 M -19 -10 L -21 -12"
              stroke="#451A03"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <circle cx={-23 - sway * 0.5} cy={-15} r={3.4} fill="#451A03" />

            {/* Cozy boots when sitting by fire, silver skates while traveling across ice! */}
            {action === 'roast' ? (
              <>
                <ellipse cx={-3.5} cy={-1.5} rx={3.6} ry={2.2} fill="#451A03" stroke={stroke} strokeWidth={0.9} />
                <ellipse cx={4.2} cy={-1.5} rx={3.6} ry={2.2} fill="#451A03" stroke={stroke} strokeWidth={0.9} />
              </>
            ) : (
              <>
                {drawSkate(-4.2 + backLegSwing, -1.2)}
                {drawSkate(4.4 + frontLegSwing, -1.2)}
              </>
            )}

            {/* Rounded cream-trimmed ears */}
            <circle cx={-8.8} cy={-24.8} r={4.0} fill="#FFFFFF" stroke={stroke} strokeWidth={1.15} />
            <circle cx={-8.8} cy={-24.8} r={2.4} fill="#C2410C" />
            <circle cx={8.8} cy={-24.8} r={4.0} fill="#FFFFFF" stroke={stroke} strokeWidth={1.15} />
            <circle cx={8.8} cy={-24.8} r={2.4} fill="#C2410C" />

            {/* Rust-fur round body */}
            <ellipse cx={0} cy={-14.5} rx={11.2} ry={12.4} fill="#C2410C" stroke={stroke} strokeWidth={1.3} />
            {/* Dark warm belly */}
            <ellipse cx={0.6} cy={-9.5} rx={6.4} ry={4.8} fill="#451A03" />
            {/* Bright cream cheek mask */}
            <ellipse cx={-4.6} cy={-18.8} rx={3.8} ry={3.0} fill="#FFF7ED" />
            <ellipse cx={6.8} cy={-18.8} rx={3.8} ry={3.0} fill="#FFF7ED" />
            <ellipse cx={1.2} cy={-17.2} rx={3.6} ry={2.2} fill="#FFF7ED" />

            {/* Cozy sage-green winter scarf */}
            <path
              d={`M -7.5 -13.6 Q ${-14 - sway * 0.4} ${-12.5 + flutter * 0.45} ${-17 - sway * 0.6} -10.5`}
              fill="none"
              stroke="#10B981"
              strokeWidth={3.8}
              strokeLinecap="round"
            />
            <path
              d="M -9 -13.5 Q 0 -10.8 9 -13.5"
              fill="none"
              stroke="#10B981"
              strokeWidth={3.8}
              strokeLinecap="round"
            />

            {drawEyes(-2.4, 5.4, -20.5, 1.5)}
            <ellipse cx={1.6} cy={-18.2} rx={1.6} ry={1.1} fill="#451A03" />

            <g transform={`translate(9.4, -12.6) rotate(${waveAngle})`}>
              <ellipse cx={0} cy={0} rx={2.6} ry={4.0} fill="#451A03" stroke={stroke} strokeWidth={1.0} />
            </g>

            {carryingPack && drawBackpack()}
            {holdingMallow && drawMarshmallowStick()}
          </g>
        )}

        {/* === SNOWY OWL (Christmas Tree Decorator!) === */}
        {animal === 'owl' && (
          <g>
            {/* Tiny orange owl feet tucked in flight or standing */}
            <ellipse cx={-3.5} cy={-1.6} rx={2.6} ry={1.6} fill="#F59E0B" stroke={stroke} strokeWidth={0.85} />
            <ellipse cx={3.8} cy={-1.6} rx={2.6} ry={1.6} fill="#F59E0B" stroke={stroke} strokeWidth={0.85} />

            {/* Back fluttering wing */}
            <ellipse
              cx={-11.2}
              cy={-15.5}
              rx={3.6}
              ry={7.2}
              fill="#E2E8F0"
              stroke={stroke}
              strokeWidth={1.15}
              transform={`rotate(${24 + Math.sin(time * 9) * 14} -11.2 -15.5)`}
            />

            {/* Plump snowy owl body */}
            <ellipse cx={0} cy={-15.8} rx={11.0} ry={12.8} fill="#FFFFFF" stroke={stroke} strokeWidth={1.3} />

            {/* Delicate speckled chest feathers */}
            <g fill="#94A3B8" opacity={0.6}>
              <path d="M -5 -12 Q -3.5 -10.4 -2 -12" stroke="#94A3B8" strokeWidth={1.0} fill="none" />
              <path d="M 1 -12 Q 2.5 -10.4 4 -12" stroke="#94A3B8" strokeWidth={1.0} fill="none" />
              <path d="M -2 -8.5 Q -0.5 -6.9 1 -8.5" stroke="#94A3B8" strokeWidth={1.0} fill="none" />
            </g>

            {/* Cute tiny burgundy winter hat */}
            <path
              d="M -8.6 -24.2 C -7.5 -32.2 6 -33.5 9.2 -24.2 Z"
              fill="#BE123C"
              stroke={stroke}
              strokeWidth={1.15}
            />
            <rect x={-9.6} y={-25.8} width={19.2} height={3.6} rx={1.8} fill="#FFFFFF" stroke={stroke} strokeWidth={1.0} />
            <circle cx={-3.5} cy={-31.2} r={2.4} fill="#FFFFFF" stroke={stroke} strokeWidth={0.95} />

            {/* Warm golden-amber owl eyes */}
            {!blinking ? (
              <g>
                <circle cx={-3.4} cy={-19.6} r={2.6} fill="#F59E0B" stroke={stroke} strokeWidth={0.9} />
                <circle cx={4.8} cy={-19.6} r={2.6} fill="#F59E0B" stroke={stroke} strokeWidth={0.9} />
                <circle cx={-3.1} cy={-19.6} r={1.35} fill={stroke} />
                <circle cx={5.1} cy={-19.6} r={1.35} fill={stroke} />
                <circle cx={-3.6} cy={-20.2} r={0.55} fill="#FFFFFF" />
                <circle cx={4.6} cy={-20.2} r={0.55} fill="#FFFFFF" />
              </g>
            ) : (
              <g stroke={stroke} strokeWidth={1.4} strokeLinecap="round">
                <line x1={-5.5} y1={-19.6} x2={-1.3} y2={-19.6} />
                <line x1={2.7} y1={-19.6} x2={6.9} y2={-19.6} />
              </g>
            )}

            {/* Tiny golden beak */}
            <path d="M -0.4 -18.2 L 1.8 -18.2 L 0.7 -15.6 Z" fill="#F59E0B" stroke={stroke} strokeWidth={0.8} strokeLinejoin="round" />

            {/* Front fluttering wing holding a glowing ornament bauble! */}
            <g transform={`translate(10.8, -14.8) rotate(${-18 - Math.sin(time * 9) * 14})`}>
              <ellipse cx={0} cy={0} rx={3.4} ry={6.8} fill="#E2E8F0" stroke={stroke} strokeWidth={1.15} />
              {carryingOrnament && (
                <g transform="translate(3, 5)">
                  <circle cx={0} cy={0} r={3.2} fill="#EF4444" stroke={stroke} strokeWidth={0.75} />
                  <circle cx={-1} cy={-1} r={0.9} fill="#FECACA" />
                </g>
              )}
            </g>
          </g>
        )}
      </g>
    </g>
  );
};
