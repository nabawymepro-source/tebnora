import { Platform } from 'react-native';

// Tebnora palette: a calm clinical teal on a slightly green-tinted ground.
// Semantic colors (ok / warn / bad / info) are separate from the brand accent.
const light = {
  ground: '#EAF4F1',
  brand: '#0B5247',
  onBrand: '#FFFFFF',
  brandMuted: 'rgba(255, 255, 255, 0.72)',
  surface: '#F7FAF9',
  card: '#FFFFFF',
  ink: '#10201B',
  muted: '#5A6B65',
  faint: '#8A9A95',
  line: '#DCE5E2',
  accent: '#0E7A68',
  accentPressed: '#0A6455',
  accentSoft: '#DDF1EC',
  onAccent: '#FFFFFF',
  ok: '#1F8A4C',
  okSoft: '#E1F4E8',
  warn: '#A86400',
  warnSoft: '#FCEFD9',
  bad: '#C2372F',
  badSoft: '#FBE4E2',
  info: '#2D5FC4',
  infoSoft: '#E3EBFB',
  tCaries: '#D9443A',
  tFilled: '#2D6FD6',
  tRct: '#7A4CC9',
  tCrown: '#D89A12',
  tImplant: '#0E8F7A',
  tHealthy: '#FFFFFF',
  tStroke: '#9AAAA5',
  shadow: 'rgba(16, 32, 27, 0.08)',
  scrim: 'rgba(0, 0, 0, 0.38)',
};

const dark: typeof light = {
  ground: '#0A1210',
  brand: '#0F2B26',
  onBrand: '#E6EFEC',
  brandMuted: 'rgba(230, 239, 236, 0.65)',
  surface: '#0F1916',
  card: '#16221E',
  ink: '#E6EFEC',
  muted: '#93A6A0',
  faint: '#6C7F79',
  line: '#24332E',
  accent: '#3CC2A7',
  accentPressed: '#33A891',
  accentSoft: '#143A32',
  onAccent: '#05201A',
  ok: '#4CC27E',
  okSoft: '#15301F',
  warn: '#F0A93A',
  warnSoft: '#3A2A10',
  bad: '#F06A60',
  badSoft: '#3A1715',
  info: '#7DA6F5',
  infoSoft: '#162441',
  tCaries: '#F06A60',
  tFilled: '#6C9CF0',
  tRct: '#A784E8',
  tCrown: '#F0B93A',
  tImplant: '#3CC2A7',
  tHealthy: '#E9F0EE',
  tStroke: '#5D706A',
  shadow: 'rgba(0, 0, 0, 0.4)',
  scrim: 'rgba(0, 0, 0, 0.55)',
};

export const Palette = { light, dark };
export type Colors = typeof light;

export const Font = {
  display: 'ReadexPro_600SemiBold',
  displayBold: 'ReadexPro_700Bold',
  body: 'IBMPlexSansArabic_400Regular',
  bodyMedium: 'IBMPlexSansArabic_500Medium',
  bodySemi: 'IBMPlexSansArabic_600SemiBold',
  bodyBold: 'IBMPlexSansArabic_700Bold',
};

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 } as const;

// Type scale (size / line height). Arabic needs generous line height.
export const Type = {
  hero: { fontFamily: Font.display, fontSize: 26, lineHeight: 38 },
  title: { fontFamily: Font.display, fontSize: 20, lineHeight: 30 },
  heading: { fontFamily: Font.display, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: Font.body, fontSize: 15, lineHeight: 24 },
  bodyStrong: { fontFamily: Font.bodySemi, fontSize: 15, lineHeight: 24 },
  small: { fontFamily: Font.body, fontSize: 13, lineHeight: 20 },
  smallStrong: { fontFamily: Font.bodySemi, fontSize: 13, lineHeight: 20 },
  tiny: { fontFamily: Font.bodyMedium, fontSize: 11, lineHeight: 16 },
  number: { fontFamily: Font.display, fontSize: 19, lineHeight: 28, fontVariant: ['tabular-nums'] as const },
} as const;

export const MaxWidth = 560;
export const TabBarHeight = Platform.select({ web: 64, default: 60 });
