import React, { useId, useState } from "react";
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { AppetiteGradient } from "@/constants/Colors";

type GradientBackgroundProps = {
  colors?: readonly string[];
  opacity?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A diagonal gradient that fills its parent (top-left to bottom-right).
 * Put it as the first child of a view with `overflow: 'hidden'` to give that view a gradient background.
 * Drawn with react-native-svg, so it needs no extra native module.
 * The parent is measured and the svg is drawn at that exact pixel size: percentage sizes
 * can lag behind the real layout on Android and leave the parent's edges uncovered.
 *
 * @param {string[]} [colors] - Gradient stops; the warm appetite gradient by default.
 * @param {number} [opacity=1] - Opacity of the whole gradient, e.g. 0.15 for a soft tint.
 * @param {StyleProp<ViewStyle>} [style] - Extra style for the svg (it is absolutely positioned by default).
 */
export default function GradientBackground({
  colors = AppetiteGradient,
  opacity = 1,
  style,
}: GradientBackgroundProps) {
  const gradientId = `bgGradient${useId().replace(/:/g, "")}`;
  const [size, setSize] = useState({ width: 0, height: 0 });

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height)
      setSize({ width, height });
  };

  return (
    <View
      style={[StyleSheet.absoluteFill, style]}
      onLayout={handleLayout}
      pointerEvents="none"
    >
      {size.width > 0 && size.height > 0 && (
        <Svg width={size.width} height={size.height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              {colors.map((color, index) => (
                <Stop
                  key={index}
                  offset={colors.length === 1 ? 0 : index / (colors.length - 1)}
                  stopColor={color}
                  stopOpacity={opacity}
                />
              ))}
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width={size.width}
            height={size.height}
            fill={`url(#${gradientId})`}
          />
        </Svg>
      )}
    </View>
  );
}
