import React from 'react';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScalePressable } from './Pressable';
import { AppText } from './AppText';
import { fonts, radius, spacing, useAppTheme } from './theme';

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
};

/**
 * A pill that can be selected: category filters, quick requests, choices.
 * Selected chips are filled with the brand color.
 */
export function Chip({ label, selected, onPress, icon }: ChipProps) {
  const { colors } = useAppTheme();
  const fg = selected ? colors.onPrimary : colors.text;
  return (
    <ScalePressable
      onPress={onPress}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border },
      ]}
    >
      {icon && <Ionicons name={icon} size={16} color={fg} />}
      <AppText style={{ color: fg, fontFamily: fonts.semibold, fontSize: 14 }}>{label}</AppText>
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
