import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScalePressable } from './Pressable';
import { useAppTheme } from './theme';

type Variant = 'surface' | 'soft' | 'primary' | 'danger' | 'ghost';

export type IconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  variant?: Variant;
  size?: number;
  accessibilityLabel: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * A round button holding a single icon (back, logout, call waiter...).
 *
 * @param {string} icon - Ionicons name.
 * @param {Variant} [variant='surface'] - surface (card colored, bordered), soft (brand tint), primary, danger, ghost.
 * @param {number} [size=44] - Diameter.
 * @param {string} accessibilityLabel - What the button does, for screen readers.
 */
export function IconButton({ icon, onPress, variant = 'surface', size = 44, accessibilityLabel, disabled, style }: IconButtonProps) {
  const { colors } = useAppTheme();
  const look: Record<Variant, { bg: string; fg: string; border?: string }> = {
    surface: { bg: colors.surface, fg: colors.text, border: colors.border },
    soft: { bg: colors.primarySoft, fg: colors.primary },
    primary: { bg: colors.primary, fg: colors.onPrimary },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    ghost: { bg: 'transparent', fg: colors.text },
  };
  const { bg, fg, border } = look[variant];

  return (
    <ScalePressable
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={[
        styles.base,
        { width: size, height: size, backgroundColor: bg, borderColor: border ?? 'transparent', borderWidth: border ? 1 : 0 },
        style,
      ]}
    >
      <Ionicons name={icon} size={Math.round(size * 0.46)} color={fg} />
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
