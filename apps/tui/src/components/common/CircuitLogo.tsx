import { Box, Text } from "ink";
import React, { useEffect, useMemo, useState } from "react";

export type Rgb = [number, number, number];

const SIZE = 25;
export const BG_RGB: Rgb = [0, 0, 0];
export const TRACK_RGB: Rgb = [105, 105, 110];
export const GLOW_RGB: Rgb = [235, 240, 255];
export const WHITE_RGB: Rgb = [255, 255, 255];

const RESET = "\x1b[0m";
const fg = ([r, g, b]: Rgb): string => `\x1b[38;2;${r};${g};${b}m`;
const bg = ([r, g, b]: Rgb): string => `\x1b[48;2;${r};${g};${b}m`;

function mix(c1: Rgb, c2: Rgb, t: number): Rgb {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

function linePoints(x0: number, y0: number, x1: number, y1: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    pts.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t)]);
  }
  return pts;
}

const PATH_DIAGONAL = linePoints(4, 20, 20, 4);
const PATH_TOP_LOOP = [
  ...linePoints(20, 4, 4, 4),
  ...linePoints(4, 5, 4, 12),
  ...linePoints(5, 12, 12, 12),
];
const PATH_BOTTOM_LOOP = [
  ...linePoints(12, 12, 20, 12),
  ...linePoints(20, 13, 20, 20),
  ...linePoints(19, 20, 4, 20),
];

const NODES = [
  { x: 4, y: 20, offset: 0 },
  { x: 12, y: 12, offset: 8 },
  { x: 20, y: 4, offset: 16 },
];

export const CYCLE_LEN = 48;

function paintPathGlow(
  buf: Rgb[][],
  path: Array<[number, number]>,
  frame: number,
  startFrame: number,
  duration: number,
): void {
  const rel = (((frame - startFrame) % CYCLE_LEN) + CYCLE_LEN) % CYCLE_LEN;
  if (rel > duration) return;
  const head = (rel / duration) * (path.length - 1);
  const tailLen = 5.5;
  for (let i = 0; i < path.length; i++) {
    const dist = head - i;
    if (dist < -1.0 || dist > tailLen) continue;
    const pt = path[i];
    if (!pt) continue;
    const [px, py] = pt;
    const intensity = dist < 0 ? Math.max(0, 1 + dist) : Math.max(0, 1 - dist / tailLen);
    const pulseColor =
      intensity > 0.65
        ? mix(GLOW_RGB, WHITE_RGB, (intensity - 0.65) / 0.35)
        : mix(TRACK_RGB, GLOW_RGB, intensity / 0.65);
    const row = buf[py];
    if (!row || !row[px]) continue;
    row[px] = mix(row[px], pulseColor, Math.min(1, intensity * 1.15));
    if (intensity > 0.5) {
      const haloStrength = (intensity - 0.5) * 0.3;
      const dirs: Array<[number, number]> = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dy] of dirs) {
        const nx = px + dx;
        const ny = py + dy;
        const nRow = buf[ny];
        if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && nRow && nRow[nx]) {
          nRow[nx] = mix(nRow[nx], GLOW_RGB, haloStrength);
        }
      }
    }
  }
}

export function renderFrameLines(frame: number): string[] {
  const buf: Rgb[][] = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, (): Rgb => [...BG_RGB]),
  );

  const orthoPaths = [
    linePoints(20, 4, 4, 4),
    linePoints(4, 4, 4, 12),
    linePoints(4, 12, 20, 12),
    linePoints(20, 12, 20, 20),
    linePoints(20, 20, 4, 20),
  ];

  for (const seg of orthoPaths) {
    for (const [x, y] of seg) {
      const row = buf[y];
      if (row) row[x] = [...TRACK_RGB];
    }
  }

  // Thin, anti-aliased 45-degree diagonal from (4, 20) to (20, 4) (x + y = 24)
  for (let y = 4; y <= 20; y++) {
    const row = buf[y];
    if (!row) continue;
    for (let x = 4; x <= 20; x++) {
      const d = Math.abs(x + y - 24);
      if (d === 0) {
        row[x] = [...TRACK_RGB];
      } else if (d === 1) {
        row[x] = mix(row[x] ?? BG_RGB, TRACK_RGB, 0.34);
      }
    }
  }

  paintPathGlow(buf, PATH_DIAGONAL, frame, 2, 16);
  paintPathGlow(buf, PATH_BOTTOM_LOOP, frame, 11, 22);
  paintPathGlow(buf, PATH_TOP_LOOP, frame, 19, 22);

  for (const n of NODES) {
    const age = (((frame - n.offset) % CYCLE_LEN) + CYCLE_LEN) % CYCLE_LEN;
    if (age <= 10) {
      const t = age / 10;
      const radius = 1.6 + t * 2.4;
      const alpha = (1 - t) * 0.85;
      for (let y = Math.max(0, n.y - 4); y <= Math.min(SIZE - 1, n.y + 4); y++) {
        const row = buf[y];
        if (!row) continue;
        for (let x = Math.max(0, n.x - 4); x <= Math.min(SIZE - 1, n.x + 4); x++) {
          const d = Math.max(Math.abs(x - n.x), Math.abs(y - n.y));
          const cell = row[x];
          if (Math.abs(d - radius) < 0.65 && cell) {
            row[x] = mix(cell, WHITE_RGB, alpha);
          }
        }
      }
    }
  }

  for (const n of NODES) {
    for (let dy = -1; dy <= 1; dy++) {
      const row = buf[n.y + dy];
      if (!row) continue;
      for (let dx = -1; dx <= 1; dx++) {
        row[n.x + dx] = [...WHITE_RGB];
      }
    }
  }

  const lines: string[] = [];
  for (let y = 0; y < SIZE; y += 2) {
    let row = "";
    const topRow = buf[y];
    const botRow = y + 1 < SIZE ? buf[y + 1] : undefined;
    for (let x = 0; x < SIZE; x++) {
      const top: Rgb = topRow?.[x] ?? BG_RGB;
      const bot: Rgb = botRow?.[x] ?? BG_RGB;
      row += fg(top) + bg(bot) + "▀";
    }
    row += RESET;
    lines.push(row);
  }
  return lines;
}

export interface CircuitLogoProps {
  paused?: boolean;
  intervalMs?: number;
}

export const CircuitLogo: React.FC<CircuitLogoProps> = ({
  paused = false,
  intervalMs = 65,
}) => {
  const [frame, setFrame] = useState<number>(0);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setFrame((prev) => (prev + 1) % CYCLE_LEN);
    }, Math.max(16, intervalMs));
    return () => clearInterval(timer);
  }, [paused, intervalMs]);

  const lines = useMemo(() => renderFrameLines(frame), [frame]);

  return (
    <Box flexDirection="column" width={25} height={13} flexShrink={0}>
      {lines.map((line, idx) => (
        <Text key={idx} wrap="truncate-end">
          {line}
        </Text>
      ))}
    </Box>
  );
};

export default CircuitLogo;
