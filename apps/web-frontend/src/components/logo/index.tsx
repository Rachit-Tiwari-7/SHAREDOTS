import Link from "next/link";
import React from "react";

interface CircuitLogoSvgProps {
  size?: string | number;
  className?: string;
}

export const CircuitLogoSvg = ({ size = "32px", className }: CircuitLogoSvgProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        backgroundColor: "#000000",
        border: "1px solid rgba(255, 255, 255, 0.16)",
        borderRadius: "8px",
        overflow: "visible",
        flexShrink: 0,
      }}
      className={className}
      aria-label="Sharedots Circuit Logo"
    >
      <style>{`
        .track {
          fill: none;
          stroke: rgba(255, 255, 255, 0.36);
          stroke-width: 2.9;
          stroke-linecap: square;
          stroke-linejoin: miter;
        }
        .pulse-beam {
          fill: none;
          stroke: #ffffff;
          stroke-width: 3.2;
          stroke-linecap: round;
          filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.95));
        }
        .beam-diagonal {
          stroke-dasharray: 18 120;
          stroke-dashoffset: 110;
          animation: travelDiagonal 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .beam-top-loop {
          stroke-dasharray: 20 160;
          stroke-dashoffset: 150;
          animation: travelTopLoop 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .beam-bottom-loop {
          stroke-dasharray: 20 160;
          stroke-dashoffset: 150;
          animation: travelBottomLoop 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .node-core { fill: #ffffff; }
        .node-ping {
          fill: none;
          stroke: #ffffff;
          stroke-width: 2;
          transform-box: fill-box;
          transform-origin: center;
          opacity: 0;
        }
        .ping-bl { animation: nodePulse 3.2s ease-out infinite 0s; }
        .ping-center { animation: nodePulse 3.2s ease-out infinite 0.55s; }
        .ping-tr { animation: nodePulse 3.2s ease-out infinite 1.1s; }

        @keyframes travelDiagonal {
          0%, 5%   { stroke-dashoffset: 110; opacity: 0; }
          10%      { opacity: 1; }
          40%      { stroke-dashoffset: -18; opacity: 1; }
          45%, 100%{ stroke-dashoffset: -18; opacity: 0; }
        }
        @keyframes travelTopLoop {
          0%, 38%  { stroke-dashoffset: 150; opacity: 0; }
          42%      { opacity: 1; }
          82%      { stroke-dashoffset: -20; opacity: 1; }
          88%, 100%{ stroke-dashoffset: -20; opacity: 0; }
        }
        @keyframes travelBottomLoop {
          0%, 22%  { stroke-dashoffset: 150; opacity: 0; }
          26%      { opacity: 1; }
          68%      { stroke-dashoffset: -20; opacity: 1; }
          74%, 100%{ stroke-dashoffset: -20; opacity: 0; }
        }
        @keyframes nodePulse {
          0%   { transform: scale(1); opacity: 0.9; }
          25%  { transform: scale(2.1); opacity: 0; }
          100% { transform: scale(2.1); opacity: 0; }
        }
      `}</style>

      <path className="track" d="M 82 18 L 18 18 L 18 50 L 82 50 L 82 82 L 18 82" />
      <line className="track" x1="18" y1="82" x2="82" y2="18" />

      <path className="pulse-beam beam-diagonal" d="M 18 82 L 82 18" />
      <path className="pulse-beam beam-top-loop" d="M 82 18 L 18 18 L 18 50 L 50 50" />
      <path className="pulse-beam beam-bottom-loop" d="M 50 50 L 82 50 L 82 82 L 18 82" />

      <rect className="node-ping ping-bl" x="13" y="77" width="10" height="10" />
      <rect className="node-ping ping-center" x="45" y="45" width="10" height="10" />
      <rect className="node-ping ping-tr" x="77" y="13" width="10" height="10" />

      <rect className="node-core" x="13" y="77" width="10" height="10" />
      <rect className="node-core" x="45" y="45" width="10" height="10" />
      <rect className="node-core" x="77" y="13" width="10" height="10" />
    </svg>
  );
};

interface LogoProps {
  url?: string;
  size?: string;
  fontSize?: string;
  showText?: boolean;
}

const Logo = ({ url = "/", size = "32px", fontSize = "text-xl", showText = true }: LogoProps) => {
  return (
    <Link href={url} className="inline-flex items-center gap-2.5 leading-none text-foreground hover:opacity-90 transition-opacity">
      <CircuitLogoSvg size={size} />
      {showText && (
        <span className={`font-bold ${fontSize} leading-none tracking-tight text-foreground font-sans translate-y-[1px]`}>
          Sharedots
        </span>
      )}
    </Link>
  );
};

export default Logo;
