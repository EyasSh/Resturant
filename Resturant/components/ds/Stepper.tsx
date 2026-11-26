import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton } from './IconButton';
import { AppText } from './AppText';
import { radius, useAppTheme } from './theme';

export type StepperProps = {
  value: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
  label?: string;
};

/**
 * A compact "− 2 +" control for quantities and counts.
 */
export function Stepper({ value, onIncrement, onDecrement, min = 0, label = 'quantity' }: StepperProps) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.surfaceAlt }]}>
      <IconButton icon="remove" size={32} variant="ghost" accessibilityLabel={`Decrease ${label}`} onPress={onDecrement} disabled={value <= min} />
      <AppText variant="bodyStrong" style={styles.value}>{value}</AppText>
      <IconButton icon="add" size={32} variant="primary" accessibilityLabel={`Increase ${label}`} onPress={onIncrement} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, padding: 3, gap: 2 },
  value: { minWidth: 24, textAlign: 'center' },
});
