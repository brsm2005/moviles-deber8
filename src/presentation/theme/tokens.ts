import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  background: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF1F8',
  surfaceSubtle: '#F8FAFC',

  inkPrimary: '#0F172A',
  inkSecondary: '#475569',
  inkMuted: '#94A3B8',
  inkInverse: '#FFFFFF',

  border: '#E2E8F0',
  borderSubtle: '#EEF2F7',

  primary: '#4F46E5',
  primaryDark: '#3730A3',
  primarySoft: '#EEF2FF',

  clientAccent: '#4F46E5',
  clientAccentEnd: '#2563EB',
  clientSoft: '#EEF2FF',

  vendorAccent: '#059669',
  vendorAccentEnd: '#0D9488',
  vendorSoft: '#ECFDF5',

  success: '#10B981',
  successSoft: '#D1FAE5',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',

  chatReceivedBg: '#FFFFFF',
  chatReceivedBorder: '#E5E9F2',
  onlineDot: '#22C55E',
} as const;

export const gradients = {
  primary: ['#4F46E5', '#2563EB'] as const,
  client: ['#4F46E5', '#2563EB'] as const,
  vendor: ['#059669', '#0D9488'] as const,
  heroDark: ['#0F172A', '#1E293B', '#312E81'] as const,
};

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
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800' as const,
    letterSpacing: -0.6,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  heading: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  micro: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600' as const,
    letterSpacing: 0.2,
  },
} as const;

export const shadows: Record<'sm' | 'md' | 'lg', ViewStyle> = {
  sm: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {
      boxShadow: '0px 2px 6px rgba(15, 23, 42, 0.06)',
    } as ViewStyle,
  })!,
  md: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
    },
    android: {
      elevation: 4,
    },
    default: {
      boxShadow: '0px 6px 16px rgba(15, 23, 42, 0.08)',
    } as ViewStyle,
  })!,
  lg: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#4F46E5',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
    },
    android: {
      elevation: 7,
    },
    default: {
      boxShadow: '0px 10px 24px rgba(79, 70, 229, 0.16)',
    } as ViewStyle,
  })!,
};

export const theme = {
  colors,
  gradients,
  spacing,
  radii,
  typography,
  shadows,
} as const;
