import { Platform, type ViewStyle } from 'react-native';
import { useColorScheme } from '@/hooks/useColorScheme';

/**
 * Design tokens of the app: colors (light + dark), spacing, radii, fonts and shadows.
 * Every screen and design-system component reads its look from here, so the whole app
 * can be re-skinned by changing this one file.
 *
 * The brand color is a warm tomato-coral with an amber accent: warm, food-friendly colors
 * on calm neutral surfaces.
 */
const light = {
  background: '#FAF7F5',
  surface: '#FFFFFF',
  surfaceAlt: '#F3EEEA',
  text: '#1C1917',
  textMuted: '#78716C',
  textSubtle: '#A8A29E',
  border: '#ECE5DF',
  primary: '#FF5A36',
  primaryPressed: '#E8492A',
  primarySoft: '#FFEAE4',
  onPrimary: '#FFFFFF',
  accent: '#FFB020',
  accentSoft: '#FFF3D6',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  danger: '#E11D48',
  dangerSoft: '#FFE4E9',
  overlay: 'rgba(28, 25, 23, 0.45)',
  gradient: ['#FF7A45', '#FF5A36', '#F43F5E'] as readonly string[],
};

const dark: typeof light = {
  background: '#0E0C0B',
  surface: '#1A1716',
  surfaceAlt: '#24201E',
  text: '#F5F2F0',
  textMuted: '#A8A29E',
  textSubtle: '#78716C',
  border: '#2E2926',
  primary: '#FF6B4A',
  primaryPressed: '#FF8466',
  primarySoft: '#3A1F18',
  onPrimary: '#FFFFFF',
  accent: '#FFC145',
  accentSoft: '#3A2E14',
  success: '#22C55E',
  successSoft: '#14301F',
  danger: '#FB7185',
  dangerSoft: '#3B1720',
  overlay: 'rgba(0, 0, 0, 0.6)',
  gradient: ['#FF8A5B', '#FF6B4A', '#F43F5E'] as readonly string[],
};

export const palettes = { light, dark };
export type ThemeColors = typeof light;

export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48 };

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

/** Font families loaded in app/_layout.tsx (Plus Jakarta Sans). */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

/**
 * A soft, wide shadow used for cards and floating elements.
 * @param color - Shadow color; the text color gives a neutral shadow, the primary color a glow.
 * @param strength - 1 for cards, 2 for floating elements like buttons and bars.
 */
export function shadow(color: string, strength: 1 | 2 = 1): ViewStyle {
  return Platform.select<ViewStyle>({
    android: { elevation: strength === 1 ? 2 : 8, shadowColor: color },
    default: {
      shadowColor: color,
      shadowOffset: { width: 0, height: strength === 1 ? 4 : 10 },
      shadowOpacity: strength === 1 ? 0.06 : 0.18,
      shadowRadius: strength === 1 ? 12 : 20,
    },
  })!;
}

/**
 * Returns the colors of the active color scheme plus whether it is dark.
 */
export function useAppTheme() {
  const scheme = useColorScheme() ?? 'light';
  return { colors: palettes[scheme], isDark: scheme === 'dark' };
}
