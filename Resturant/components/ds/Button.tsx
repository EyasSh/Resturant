import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScalePressable } from './Pressable';
import { AppText } from './AppText';
import { fonts, radius, shadow, useAppTheme } from './theme';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';

export type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

const heights: Record<Size, number> = { sm: 36, md: 48, lg: 56 };
const paddings: Record<Size, number> = { sm: 14, md: 20, lg: 24 };
const fontSizes: Record<Size, number> = { sm: 13, md: 15, lg: 16 };

/**
 * The app's button.
 *
 * @param {string} title - Button text.
 * @param {Variant} [variant='primary'] - primary (filled brand color), secondary (soft brand tint),
 *   outline, ghost (text only), danger and success.
 * @param {Size} [size='md'] - sm, md or lg.
 * @param {string} [icon] - Ionicons name shown before the title; `iconRight` after it.
 * @param {boolean} [loading] - Shows a spinner and blocks presses.
 * @param {boolean} [fullWidth] - Stretches the button to its container.
 */
export function Button({ title, onPress, variant = 'primary', size = 'md', icon, iconRight, loading, disabled, fullWidth, style }: ButtonProps) {
  const { colors } = useAppTheme();

  const look: Record<Variant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary },
    secondary: { bg: colors.primarySoft, fg: colors.primary },
    outline: { bg: 'transparent', fg: colors.text, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.primary },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    success: { bg: colors.success, fg: '#FFFFFF' },
  };
  const { bg, fg, border } = look[variant];
  const raised = variant === 'primary' || variant === 'success';

  return (
    <ScalePressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        styles.base,
        {
          height: heights[size],
          paddingHorizontal: paddings[size],
          backgroundColor: bg,
          borderColor: border ?? 'transparent',
          borderWidth: border ? 1.5 : 0,
        },
        raised && shadow(bg, 2),
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={fontSizes[size] + 3} color={fg} />}
          <AppText style={{ color: fg, fontFamily: fonts.bold, fontSize: fontSizes[size] }} numberOfLines={1}>
            {title}
          </AppText>
          {iconRight && <Ionicons name={iconRight} size={fontSizes[size] + 3} color={fg} />}
        </View>
      )}
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  fullWidth: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
