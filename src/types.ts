export type AnimalId =
  | 'penguin'
  | 'bunny'
  | 'bear'
  | 'fox'
  | 'otter'
  | 'redpanda'
  | 'owl';

export type SceneMode =
  | 'all'
  | 'hockey'
  | 'kiting'
  | 'fishing'
  | 'igloo'
  | 'campfire'
  | 'tree';

export type PondMode = 'auto' | 'always';

export type IcePaletteId = 'glacial' | 'midnight' | 'dusk' | 'aurora' | 'crimson';

export type IceAction =
  | 'glide'
  | 'hockey'
  | 'slapshot'
  | 'kite'
  | 'fish'
  | 'build'
  | 'roast'
  | 'decorate'
  | 'spin'
  | 'jump'
  | 'slide'
  | 'tumble'
  | 'cocoa'
  | 'wave'
  | 'move'
  | 'nap';

export type NavTab = 'prompt' | 'activities' | 'customize' | 'history';

export interface IcePalette {
  id: IcePaletteId;
  label: string;
  swatch: string;
  bgLight: string;
  bgDark: string;
  rimLight: string;
  rimDark: string;
  crackLight: string;
  crackDark: string;
  sheenLight: string;
  sheenDark: string;
  trailLight: string;
  trailDark: string;
  borderLight: string;
  borderDark: string;
  accent: string;
  cloudLight: string;
  cloudDark: string;
}

export const ICE_PALETTES: Record<IcePaletteId, IcePalette> = {
  glacial: {
    id: 'glacial',
    label: 'Glacial',
    swatch: '#7DD3FC',
    bgLight:
      'radial-gradient(ellipse at 50% 48%, #B8D9EE 0%, #D4EAF7 58%, #EFF8FD 100%)',
    bgDark:
      'radial-gradient(ellipse at 50% 52%, #132536 0%, #1B364F 54%, #315978 86%, #6495B8 100%)',
    rimLight: 'rgba(255, 255, 255, 0.92)',
    rimDark: 'rgba(186, 230, 253, 0.56)',
    crackLight: 'rgba(255, 255, 255, 0.85)',
    crackDark: 'rgba(224, 242, 254, 0.62)',
    sheenLight: 'rgba(255, 255, 255, 0.62)',
    sheenDark: 'rgba(186, 230, 253, 0.22)',
    trailLight: 'rgba(255, 255, 255, 0.92)',
    trailDark: 'rgba(224, 242, 254, 0.45)',
    borderLight: 'rgba(125, 211, 252, 0.72)',
    borderDark: 'rgba(186, 230, 253, 0.48)',
    accent: '#2563EB',
    cloudLight: 'rgba(255, 255, 255, 0.5)',
    cloudDark: 'rgba(186, 230, 253, 0.14)',
  },
  midnight: {
    id: 'midnight',
    label: 'Deep pond',
    swatch: '#477699',
    bgLight:
      'radial-gradient(ellipse at 50% 50%, #C7DBE9 0%, #DDEBF4 60%, #F4F9FD 100%)',
    bgDark:
      'radial-gradient(ellipse at 50% 52%, #0D1824 0%, #15283A 56%, #284966 86%, #5684A6 100%)',
    rimLight: 'rgba(255, 255, 255, 0.9)',
    rimDark: 'rgba(165, 216, 247, 0.52)',
    crackLight: 'rgba(255, 255, 255, 0.78)',
    crackDark: 'rgba(207, 232, 250, 0.58)',
    sheenLight: 'rgba(255, 255, 255, 0.58)',
    sheenDark: 'rgba(186, 230, 253, 0.20)',
    trailLight: 'rgba(255, 255, 255, 0.9)',
    trailDark: 'rgba(226, 232, 240, 0.42)',
    borderLight: 'rgba(148, 197, 228, 0.7)',
    borderDark: 'rgba(165, 216, 247, 0.45)',
    accent: '#0EA5E9',
    cloudLight: 'rgba(255, 255, 255, 0.45)',
    cloudDark: 'rgba(148, 197, 228, 0.13)',
  },
  dusk: {
    id: 'dusk',
    label: 'Alpine dusk',
    swatch: '#A5B4FC',
    bgLight:
      'radial-gradient(ellipse at 50% 50%, #CBCFF0 0%, #E2E5F8 60%, #F6F7FD 100%)',
    bgDark:
      'radial-gradient(ellipse at 50% 52%, #141930 0%, #1E2547 56%, #394070 86%, #6F78AC 100%)',
    rimLight: 'rgba(255, 255, 255, 0.9)',
    rimDark: 'rgba(199, 210, 254, 0.52)',
    crackLight: 'rgba(255, 255, 255, 0.82)',
    crackDark: 'rgba(224, 231, 255, 0.55)',
    sheenLight: 'rgba(255, 255, 255, 0.58)',
    sheenDark: 'rgba(224, 231, 255, 0.19)',
    trailLight: 'rgba(255, 255, 255, 0.9)',
    trailDark: 'rgba(224, 231, 255, 0.42)',
    borderLight: 'rgba(165, 180, 252, 0.65)',
    borderDark: 'rgba(199, 210, 254, 0.44)',
    accent: '#4F46E5',
    cloudLight: 'rgba(255, 255, 255, 0.48)',
    cloudDark: 'rgba(199, 210, 254, 0.13)',
  },
  aurora: {
    id: 'aurora',
    label: 'Frost mint',
    swatch: '#5EEAD4',
    bgLight:
      'radial-gradient(ellipse at 50% 50%, #B4E6DF 0%, #D4F1ED 60%, #EFFBF9 100%)',
    bgDark:
      'radial-gradient(ellipse at 50% 52%, #0E2326 0%, #16393D 56%, #285E63 86%, #5BA3A8 100%)',
    rimLight: 'rgba(255, 255, 255, 0.92)',
    rimDark: 'rgba(153, 246, 228, 0.50)',
    crackLight: 'rgba(255, 255, 255, 0.85)',
    crackDark: 'rgba(204, 251, 241, 0.56)',
    sheenLight: 'rgba(255, 255, 255, 0.6)',
    sheenDark: 'rgba(153, 246, 228, 0.2)',
    trailLight: 'rgba(255, 255, 255, 0.92)',
    trailDark: 'rgba(204, 251, 241, 0.42)',
    borderLight: 'rgba(94, 234, 212, 0.68)',
    borderDark: 'rgba(153, 246, 228, 0.42)',
    accent: '#0D9488',
    cloudLight: 'rgba(255, 255, 255, 0.48)',
    cloudDark: 'rgba(153, 246, 228, 0.12)',
  },
  crimson: {
    id: 'crimson',
    label: 'Christmas red',
    swatch: '#DC2626',
    bgLight:
      'radial-gradient(ellipse at 50% 48%, #F8D4D8 0%, #FCE7E9 58%, #FFF5F5 100%)',
    bgDark:
      'radial-gradient(ellipse at 50% 52%, #2B0E14 0%, #4A1620 54%, #7A2330 86%, #B03A48 100%)',
    rimLight: 'rgba(255, 255, 255, 0.92)',
    rimDark: 'rgba(254, 202, 202, 0.54)',
    crackLight: 'rgba(255, 255, 255, 0.86)',
    crackDark: 'rgba(254, 226, 226, 0.6)',
    sheenLight: 'rgba(255, 255, 255, 0.6)',
    sheenDark: 'rgba(254, 202, 202, 0.2)',
    trailLight: 'rgba(255, 255, 255, 0.92)',
    trailDark: 'rgba(254, 226, 226, 0.45)',
    borderLight: 'rgba(248, 113, 113, 0.68)',
    borderDark: 'rgba(252, 165, 165, 0.5)',
    accent: '#DC2626',
    cloudLight: 'rgba(255, 255, 255, 0.5)',
    cloudDark: 'rgba(254, 202, 202, 0.14)',
  },
};

export interface LakeSettings {
  scene: SceneMode;
  pondMode: PondMode;
  palette: IcePaletteId;
  speed: number; // 0.5 to 1.8
  snowfall: number; // 0 to 1.5
  trailFade: number; // 0.5 to 1.8
  showTrails: boolean;
  showFrost: boolean;
  showCallouts: boolean;
  soundEnabled: boolean;
  paused: boolean;
}

export const DEFAULT_LAKE_SETTINGS: LakeSettings = {
  scene: 'all',
  pondMode: 'auto',
  palette: 'glacial',
  speed: 1.0,
  snowfall: 1.0,
  trailFade: 1.0,
  showTrails: true,
  showFrost: true,
  showCallouts: true,
  soundEnabled: false,
  paused: false,
};

export interface PromptEntry {
  id: string;
  text: string;
  attachments: string[];
  createdAt: number;
  moment: string;
}

export type ActivityTriggerType =
  | 'slapshot'
  | 'kitegust'
  | 'catchfish'
  | 'buildigloo'
  | 'toastmallow'
  | 'lighttree'
  | 'movecamp'
  | 'santa'
  | 'spin'
  | 'flurry';

export interface ActivityCommand {
  id: number;
  action: ActivityTriggerType;
}

export const ACTIVITY_LABELS: Record<ActivityTriggerType, string> = {
  slapshot: 'Slap shot',
  kitegust: 'Kite gust',
  catchfish: 'Catch fish',
  buildigloo: 'Add snow block',
  toastmallow: 'Toast mallow',
  lighttree: 'Decorate tree',
  movecamp: 'Move camp',
  santa: 'Santa flyby',
  spin: 'Pirouette',
  flurry: 'Snow flurry',
};

export const ACTIVITY_DESCRIPTIONS: Record<ActivityTriggerType, string> = {
  slapshot: 'Penguin and fox clash sticks and rip the puck across the ice.',
  kitegust: 'Crisp wind gust lifts the soaring diamond kite higher.',
  catchfish: 'Otter braces, raises the rod, and reels a hooked fish into the bucket.',
  buildigloo: 'Polar bear stacks another block onto the glowing igloo.',
  toastmallow: 'Red panda roasts a marshmallow golden over warm embers.',
  lighttree: 'Snowy owl hangs another glowing ornament & lights the star.',
  movecamp: 'Everyone packs up their gear and skates camp across the pond.',
  santa: 'Santa glides high overhead with Rudolph and his reindeer team.',
  spin: 'A twirling figure-skate spin with crisp frost shavings.',
  flurry: 'Whirlwind of crisp snowflakes drifting across the frozen lake.',
};
