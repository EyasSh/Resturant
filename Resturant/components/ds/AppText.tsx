import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { fonts, useAppTheme, type ThemeColors } from './theme';

export type TextVariant = 'display' | 'title' | 'heading' | 'subheading' | 'body' | 'bodyStrong' | 'caption' | 'label' | 'overline';
type ColorName = 'text' | 'textMuted' | 'textSubtle' | 'primary' | 'onPrimary' | 'danger' | 'success' | 'accent';

const variants: Record<TextVariant, TextStyle> = {
  display: { fontFamily: fonts.extrabold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  title: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  subheading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  overline: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 1.2, textTransform: 'uppercase' },
};

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  color?: ColorName;
  center?: boolean;
};

/**
 * The app's text component. Picks font, size and color from the design tokens.
 *
 * @param {TextVariant} [variant='body'] - Typographic style.
 * @param {ColorName} [color] - A theme color name; titles default to `text`, captions to `textMuted`.
 * @param {boolean} [center] - Centers the text.
 */
export function AppText({ variant = 'body', color, center, style, ...rest }: AppTextProps) {
  const { colors } = useAppTheme();
  const fallback: ColorName = variant === 'caption' || variant === 'overline' ? 'textMuted' : 'text';
  const textColor = colors[(color ?? fallback) as keyof ThemeColors] as string;
  return <Text style={[variants[variant], { color: textColor }, center && { textAlign: 'center' }, style]} {...rest} />;
}
