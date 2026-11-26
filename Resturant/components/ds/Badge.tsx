import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from './AppText';
import { fonts, radius, useAppTheme } from './theme';

type Tone = 'neutral' | 'primary' | 'success' | 'danger' | 'warning';

export type BadgeProps = {
  label: string;
  tone?: Tone;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Shows a small dot before the label (used for live statuses). */
  dot?: boolean;
};

/**
 * A small status pill: "Free", "Occupied", "Ready", "4 seats"...
 */
export function Badge({ label, tone = 'neutral', icon, dot }: BadgeProps) {
  const { colors } = useAppTheme();
  const tones: Record<Tone, { bg: string; fg: string }> = {
    neutral: { bg: colors.surfaceAlt, fg: colors.textMuted },
    primary: { bg: colors.primarySoft, fg: colors.primary },
    success: { bg: colors.successSoft, fg: colors.success },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    warning: { bg: colors.accentSoft, fg: colors.accent },
  };
  const { bg, fg } = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {dot && <View style={[styles.dot, { backgroundColor: fg }]} />}
      {icon && <Ionicons name={icon} size={13} color={fg} />}
      <AppText style={{ color: fg, fontFamily: fonts.bold, fontSize: 12 }}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
