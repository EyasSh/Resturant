/**
 * Theme colors for React Navigation, the tab bar and the older Themed* helper components.
 * The values come from the design tokens in components/ds/theme.ts, which is the single place
 * to change the app's colors.
 */
import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';
import { fonts, palettes } from '@/components/ds/theme';

/** The brand gradient (coral -> tomato -> rose), used by gradient icons and backgrounds. */
export const AppetiteGradient = palettes.light.gradient;

const scheme = (p: typeof palettes.light) => ({
  text: p.text,
  background: p.background,
  tint: p.primary,
  icon: p.textMuted,
  tabIconDefault: p.textSubtle,
  tabIconSelected: p.primary,
  card: p.surface,
  border: p.border,
  muted: p.textMuted,
});

export const Colors = {
  light: scheme(palettes.light),
  dark: scheme(palettes.dark),
};

const navFonts: Theme['fonts'] = {
  regular: { fontFamily: fonts.regular, fontWeight: '400' },
  medium: { fontFamily: fonts.medium, fontWeight: '500' },
  bold: { fontFamily: fonts.bold, fontWeight: '700' },
  heavy: { fontFamily: fonts.extrabold, fontWeight: '800' },
};

/**
 * React Navigation themes built from the tokens, so navigators and every component
 * that reads `useTheme()` share the app's colors and font.
 */
export const NavigationThemes: { light: Theme; dark: Theme } = {
  light: {
    ...DefaultTheme,
    fonts: navFonts,
    colors: {
      ...DefaultTheme.colors,
      primary: palettes.light.primary,
      background: palettes.light.background,
      card: palettes.light.surface,
      text: palettes.light.text,
      border: palettes.light.border,
      notification: palettes.light.accent,
    },
  },
  dark: {
    ...DarkTheme,
    fonts: navFonts,
    colors: {
      ...DarkTheme.colors,
      primary: palettes.dark.primary,
      background: palettes.dark.background,
      card: palettes.dark.surface,
      text: palettes.dark.text,
      border: palettes.dark.border,
      notification: palettes.dark.accent,
    },
  },
};
