import React from 'react';
import Svg, { Rect, Path, Line } from 'react-native-svg';

interface RemoteDotsAIIconProps {
  size?: number;
  color?: string;
  bgColor?: string;
}

/**
 * RemoteDots AI brand icon (Sharedots circuit emblem).
 */
export default function RemoteDotsAIIcon({
  size = 48,
  color = '#ffffff',
  bgColor = '#000000',
}: RemoteDotsAIIconProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Rect
        x={0}
        y={0}
        width={100}
        height={100}
        rx={16}
        fill={bgColor}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth={2}
      />
      <Path
        d="M 82 18 L 18 18 L 18 50 L 82 50 L 82 82 L 18 82"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="square"
        strokeLinejoin="miter"
        fill="none"
      />
      <Line
        x1={18}
        y1={82}
        x2={82}
        y2={18}
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Rect x={13} y={77} width={10} height={10} fill={color} />
      <Rect x={45} y={45} width={10} height={10} fill={color} />
      <Rect x={77} y={13} width={10} height={10} fill={color} />
    </Svg>
  );
}
