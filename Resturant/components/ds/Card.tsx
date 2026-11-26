import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ScalePressable } from './Pressable';
import { radius, shadow, spacing, useAppTheme } from './theme';

export type CardProps = {
  children?: React.ReactNode;
  onPress?: () => void;
  /** Adds a brand-colored outline, e.g. for the selected / "yours" item. */
  highlighted?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/**
 * A rounded surface with a hairline border and a soft shadow.
 * With `onPress` it becomes tappable and shrinks slightly while pressed.
 */
export function Card({ children, onPress, highlighted, padded = true, style, accessibilityLabel }: CardProps) {
  const { colors } = useAppTheme();
  const cardStyle = [
    styles.card,
    padded && styles.padded,
    { backgroundColor: colors.surface, borderColor: highlighted ? colors.primary : colors.border },
    highlighted && styles.highlighted,
    shadow(colors.text),
    style,
  ];

  if (onPress) {
    return (
      <ScalePressable onPress={onPress} scaleTo={0.98} style={cardStyle} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        {children}
      </ScalePressable>
    );
  }
  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  padded: { padding: spacing.md },
  highlighted: { borderWidth: 2 },
});
