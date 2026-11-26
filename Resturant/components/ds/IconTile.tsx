import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '@/components/ui/GradientBackground';
import { radius, useAppTheme } from './theme';

type Tone = 'gradient' | 'soft' | 'success' | 'danger' | 'warning';

/**
 * An icon on a rounded square: the brand mark, feature tiles and list leading icons.
 *
 * @param {string} icon - Ionicons name.
 * @param {Tone} [tone='soft'] - gradient (brand gradient, white icon), soft, success, danger or warning tints.
 * @param {number} [size=48] - Width and height.
 */
export function IconTile({ icon, tone = 'soft', size = 48 }: { icon: keyof typeof Ionicons.glyphMap; tone?: Tone; size?: number }) {
  const { colors } = useAppTheme();
  const tones: Record<Exclude<Tone, 'gradient'>, { bg: string; fg: string }> = {
    soft: { bg: colors.primarySoft, fg: colors.primary },
    success: { bg: colors.successSoft, fg: colors.success },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    warning: { bg: colors.accentSoft, fg: colors.accent },
  };
  const isGradient = tone === 'gradient';
  const { bg, fg } = isGradient ? { bg: 'transparent', fg: '#FFFFFF' } : tones[tone];

  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg }]}>
      {isGradient && <GradientBackground colors={colors.gradient} />}
      <Ionicons name={icon} size={size * 0.5} color={fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: radius.md },
});
