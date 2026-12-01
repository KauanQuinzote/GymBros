import React from 'react';
import Svg, { Circle, Line, Path } from 'react-native-svg';

interface LineChartProps {
  values: number[];
  width: number;
  height?: number;
  color?: string;
}

const PAD = 8;

/** Linha minimalista: sem eixos, guias no mínimo e no máximo, último ponto destacado. */
export const LineChart: React.FC<LineChartProps> = ({ values, width, height = 120, color = '#3B82F6' }) => {
  if (values.length < 2 || width <= 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => PAD + (i * (width - PAD * 2)) / (values.length - 1);
  const y = (v: number) => PAD + (1 - (v - min) / span) * (height - PAD * 2);
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = values.length - 1;

  return (
    <Svg width={width} height={height} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Line x1={PAD} x2={width - PAD} y1={y(max)} y2={y(max)} stroke="#1E293B" strokeWidth={1} />
      <Line x1={PAD} x2={width - PAD} y1={y(min)} y2={y(min)} stroke="#1E293B" strokeWidth={1} />
      <Path testID="line-chart-path" d={d} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => (
        <Circle key={i} cx={x(i)} cy={y(v)} r={i === last ? 5 : 2.5} fill={i === last ? color : '#0F172A'} stroke={color} strokeWidth={i === last ? 0 : 1.5} />
      ))}
    </Svg>
  );
};
