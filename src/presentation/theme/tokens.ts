import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Boutique / Atelier Contemporáneo — Central Design Tokens
 *
 * Base Palette:
 * - Beige Cálido (#E9DCC3): primary canvas & ink on dark surfaces
 * - Marrón Profundo (#5B3A22): brand identity, primary ink, own bubbles, editorial borders
 * - Verde Oliva (#6E7F2E): primary action CTA, availability/online/vendor badges, active indicators
 *
 * Derived Tonal Surfaces:
 * - Crema Luminoso (#F5EFE4): elevated product cards & received chat bubbles
 * - Arena Suave (#DFCEB0): inputs, chips, secondary containers & dividers
 */
export const palette = {
  beige: '#E9DCC3',
  cream: '#F5EFE4',
  creamElevated: '#FAF6EE',
  sand: '#DFCEB0',
  sandDeep: '#D2BEA0',
  sandBorder: '#C7AF8D',

  brown: '#5B3A22',
  brownDeep: '#432917',
  brownMuted: '#735139',
  brownSubtle: '#86664E',
  brownWash: 'rgba(91, 58, 34, 0.08)',
  brownBorder: 'rgba(91, 58, 34, 0.16)',

  olive: '#6E7F2E',
  oliveDeep: '#566522',
  oliveInk: '#4A571C',
  oliveSoft: '#E3E5CE',
  oliveBorder: 'rgba(110, 127, 46, 0.28)',

  terracotta: '#9E3829',
  terracottaSoft: '#F1DDD6',
  terracottaBorder: 'rgba(158, 56, 41, 0.24)',

  white: '#FFFFFF',
} as const;

export const colors = {
  // Canvas & derived surfaces
  background: palette.beige,
  surface: palette.cream,
  surfaceElevated: palette.creamElevated,
  surfaceMuted: palette.sand,
  surfaceSubtle: palette.sand,

  // Ink / Typography (WCAG AA verified)
  inkPrimary: palette.brown,
  inkSecondary: palette.brownMuted,
  inkMuted: palette.brownSubtle,
  inkInverse: palette.beige,
  inkOnAccent: palette.white,

  // Borders
  border: palette.sandDeep,
  borderSubtle: palette.sand,
  borderStrong: palette.sandBorder,
  borderEditorial: palette.brownBorder,

  // Brand & Actions
  primary: palette.olive,
  primaryDark: palette.oliveDeep,
  primaryInk: palette.oliveInk,
  primarySoft: palette.oliveSoft,
  primaryBorder: palette.oliveBorder,

  // Identity (Marrón Profundo)
  identity: palette.brown,
  identityDeep: palette.brownDeep,
  identitySoft: palette.sand,

  // Semantic roles (unified in the Boutique palette)
  clientAccent: palette.brown,
  clientSoft: palette.sand,
  vendorAccent: palette.olive,
  vendorInk: palette.oliveInk,
  vendorSoft: palette.oliveSoft,

  // Status feedback
  success: palette.olive,
  successInk: palette.oliveInk,
  successSoft: palette.oliveSoft,
  danger: palette.terracotta,
  dangerSoft: palette.terracottaSoft,
  dangerBorder: palette.terracottaBorder,

  // Real-time Chat surfaces
  chatOwnBg: palette.brown,
  chatOwnText: palette.beige,
  chatOwnMeta: 'rgba(233, 220, 195, 0.78)',
  chatReceivedBg: palette.cream,
  chatReceivedBorder: palette.sandDeep,
  chatReceivedText: palette.brown,
  onlineDot: palette.olive,
} as const;

export const fonts = {
  editorialRegular: 'PlayfairDisplay_400Regular',
  editorialItalic: 'PlayfairDisplay_400Regular_Italic',
  editorialSemiBold: 'PlayfairDisplay_600SemiBold',
  editorialSemiBoldItalic: 'PlayfairDisplay_600SemiBold_Italic',
  editorialBold: 'PlayfairDisplay_700Bold',
  editorialBoldItalic: 'PlayfairDisplay_700Bold_Italic',

  sansRegular: 'Poppins_400Regular',
  sansMedium: 'Poppins_500Medium',
  sansSemiBold: 'Poppins_600SemiBold',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  pill: 9999,
} as const;

/**
 * Typography Ramp
 * Note: Static bundled font files carry their own weight — omit `fontWeight`
 * when `fontFamily` is specified so iOS does not synthesize or fall back.
 */
export const typography = {
  display: {
    fontFamily: fonts.editorialBold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.4,
    color: colors.inkPrimary,
  },
  title: {
    fontFamily: fonts.editorialSemiBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.3,
    color: colors.inkPrimary,
  },
  productTitle: {
    fontFamily: fonts.editorialSemiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
    color: colors.inkPrimary,
  },
  cardHeading: {
    fontFamily: fonts.editorialSemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.15,
    color: colors.inkPrimary,
  },
  editorialPrice: {
    fontFamily: fonts.editorialBold,
    fontSize: 20,
    lineHeight: 26,
    fontVariant: ['tabular-nums'],
    color: colors.inkPrimary,
  },
  editorialItalic: {
    fontFamily: fonts.editorialItalic,
    fontSize: 15,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  heading: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.inkPrimary,
  },
  price: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 16,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
    color: colors.inkPrimary,
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkPrimary,
  },
  bodyMedium: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkPrimary,
  },
  bodySemiBold: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkPrimary,
  },
  caption: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkSecondary,
  },
  captionMedium: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkSecondary,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    color: colors.inkPrimary,
  },
  micro: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.2,
    color: colors.inkSecondary,
  },
  tabularMicro: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
    color: colors.inkSecondary,
  },
} as const satisfies Record<string, TextStyle>;

/**
 * Warm editorial shadows using modern RN `boxShadow`.
 * Always tinted with Marrón Profundo (#5B3A22), never cold black or neon halos.
 */
export const shadows: Record<'sm' | 'md' | 'lg', ViewStyle> = {
  sm: {
    boxShadow: '0px 2px 8px rgba(91, 58, 34, 0.06)',
  },
  md: {
    boxShadow: '0px 6px 18px rgba(91, 58, 34, 0.09)',
  },
  lg: {
    boxShadow: '0px 10px 28px rgba(91, 58, 34, 0.14)',
  },
};

export const motion = {
  pressDuration: 120,
  fast: 160,
  base: 240,
  slow: 320,
  springSettle: {
    duration: 360,
    dampingRatio: 0.88,
  },
  springSnappy: {
    duration: 280,
    dampingRatio: 0.85,
  },
  springBubble: {
    duration: 300,
    dampingRatio: 0.82,
  },
  springBounce: {
    duration: 380,
    dampingRatio: 0.78,
  },
} as const;

export const theme = {
  palette,
  colors,
  fonts,
  spacing,
  radii,
  typography,
  shadows,
  motion,
} as const;
