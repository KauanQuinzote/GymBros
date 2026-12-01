import React from 'react';
import Svg, { Line, Rect } from 'react-native-svg';

interface BarChartProps {
  values: number[];
  width: number;
  height?: number;
  average?: number;
}

/** Barras com a média tracejada. Barras vazias aparecem como traço para mostrar o buraco na rotina. */
export const BarChart: React.FC<BarChartProps> = ({ values, width, height = 96, average }) => {
  if (values.length === 0 || width <= 0) return null;
  const max = Math.max(...values, average ?? 0, 1);
  const gap = values.length > 8 ? 4 : 8;
  const barW = (width - gap * (values.length - 1)) / values.length;
  const h = (v: number) => (v / max) * (height - 4);
  const avgY = average !== undefined ? height - h(average) : null;

  return (
    <Svg width={width} height={height} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {values.map((v, i) => {
        const bh = v === 0 ? 3 : Math.max(h(v), 6);
        return (
          <Rect
            key={i}
            testID="bar"
            x={i * (barW + gap)}
            y={height - bh}
            width={barW}
            height={bh}
            rx={Math.min(6, barW / 2)}
            fill={v === 0 ? '#1E293B' : i === values.length - 1 ? '#3B82F6' : '#1D4ED8'}
          />
        );
      })}
      {avgY !== null && (
        <Line x1={0} x2={width} y1={avgY} y2={avgY} stroke="#94A3B8" strokeWidth={1} strokeDasharray="4 4" />
      )}
    </Svg>
  );
};
