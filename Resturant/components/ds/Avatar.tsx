import React from 'react';
import { StyleSheet, View } from 'react-native';
import GradientBackground from '@/components/ui/GradientBackground';
import { AppText } from './AppText';
import { fonts, useAppTheme } from './theme';

/**
 * A round avatar showing the initials of a name on the brand gradient.
 *
 * @param {string} [name] - The person's name; "?" when empty.
 * @param {number} [size=44] - Diameter.
 */
export function Avatar({ name, size = 44 }: { name?: string | null; size?: number }) {
  const { colors } = useAppTheme();
  const initials =
    (name ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join('') || '?';

  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <GradientBackground colors={colors.gradient} />
      <AppText style={{ color: '#FFFFFF', fontFamily: fonts.bold, fontSize: size * 0.38 }}>{initials}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
