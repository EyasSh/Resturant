import React, { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { AppetiteGradient } from '@/constants/Colors';

type TableIconProps = {
  size?: number;
  colors?: readonly string[];
};

/**
 * A line-art dining table with two chairs and a steaming covered dish, drawn with a gradient stroke.
 * It matches the style of the gradient chef/owner icons on the staff terminal screen,
 * but uses the warm appetite gradient (red -> orange -> yellow) by default.
 *
 * @param {number} [size=64] - Width and height of the icon.
 * @param {string[]} [colors] - Gradient stops from top to bottom.
 */
export default function TableIcon({ size = 64, colors = AppetiteGradient }: TableIconProps) {
  // Each icon needs its own gradient id, or every icon on the screen would share the first one's gradient
  const gradientId = `tableGradient${useId().replace(/:/g, '')}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          {colors.map((color, index) => (
            <Stop key={index} offset={colors.length === 1 ? 0 : index / (colors.length - 1)} stopColor={color} />
          ))}
        </LinearGradient>
      </Defs>
      <G fill="none" stroke={`url(#${gradientId})`} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round">
        {/* Steam */}
        <Path d="M210 52c-10 12 10 24 0 36M256 40c-10 12 10 24 0 36M302 52c-10 12 10 24 0 36" strokeWidth={14} />
        {/* Covered dish */}
        <Circle cx={256} cy={124} r={10} />
        <Path d="M256 134v10M186 214a70 70 0 0 1 140 0M166 214h180" />
        {/* Table */}
        <Rect x={86} y={246} width={340} height={38} rx={14} />
        <Path d="M136 284v150M376 284v150" />
        {/* Chairs */}
        <Path d="M34 214v220M34 344h66v90M478 214v220M478 344h-66v90" />
      </G>
    </Svg>
  );
}
