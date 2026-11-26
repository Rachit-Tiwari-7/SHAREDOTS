import React, { useId } from "react";

export interface DoodleAvatarTraits {
  bgIndex: number;
  shirtIndex: number;
  skinIndex: number;
  hairIndex: number;
  eyeIndex: number;
  mouthIndex: number;
  cheekIndex: number;
}

const BACKGROUNDS = [
  { from: "#D9F99D", to: "#84CC16" },
  { from: "#DDD6FE", to: "#8B5CF6" },
  { from: "#BAE6FD", to: "#0EA5E9" },
  { from: "#FED7AA", to: "#F97316" },
  { from: "#FECDD3", to: "#F43F5E" },
  { from: "#FEF08A", to: "#EAB308" },
];

const SHIRTS = ["#181C20", "#312E81", "#14532D", "#581C87", "#7C2D12", "#1F2937"];

const SKINS = ["#FAFDF4", "#FFF3E6", "#FDE2C8", "#EFC5A0", "#C9936B"];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickDoodleTraits(seed: string): DoodleAvatarTraits {
  const normalized = (seed || "sharedots-operator").trim().toLowerCase();
  const h1 = hashSeed(normalized);
  const h2 = hashSeed(`${normalized}::style`);
  const h3 = hashSeed(`${normalized}::face`);

  return {
    bgIndex: h1 % BACKGROUNDS.length,
    shirtIndex: (h1 >>> 5) % SHIRTS.length,
    skinIndex: (h2 >>> 2) % SKINS.length,
    hairIndex: h2 % 6,
    eyeIndex: h3 % 4,
    mouthIndex: (h3 >>> 4) % 4,
    cheekIndex: (h3 >>> 8) % 3,
  };
}

function renderHair(hairIndex: number): React.ReactNode {
  switch (hairIndex) {
    case 0:
      // Swept tech-builder bangs + sideburns
      return (
        <>
          <path
            d="M9.4 13.5c.8-3.8 3.6-5.7 7.1-5.3 2.1.2 4 1.3 5 3.1-1.6-.9-3.6-1-5.4-.3-1.4.5-2.6.2-3.6-.5-.8 1-1.9 2-3.1 3Z"
            fill="#0A0B0D"
          />
          <rect x="7.5" y="13.2" width="2" height="3.8" rx="1" fill="#0A0B0D" />
          <rect x="22.5" y="13.2" width="2" height="3.8" rx="1" fill="#0A0B0D" />
        </>
      );
    case 1:
      // Fluffy curly cloud crown
      return (
        <path
          d="M8.5 14c-.6-1.9.4-4 2.2-4.7.8-1.8 2.9-2.7 4.9-2.2 1.8-.9 4.2-.2 5.3 1.5 1.8.5 2.9 2.5 2.4 4.4.4.4.5 1 .4 1.5-.8-1.4-2.3-2.6-4.1-3.1-2.2-.7-5-.7-7.1.1-1.7.6-3.1 1.4-4 2.5Z"
          fill="#0A0B0D"
        />
      );
    case 2:
      // Playful spiky tufts
      return (
        <path
          d="M9.4 13.4c.2-2.2 1-4.1 2.2-5l1.8 1.9 1.6-2.8 1.9 2.4 2-2.1 1.2 2.4c1.3.5 2.2 1.7 2.4 3.2-1.4-1.3-3.5-2.2-6.5-2.2s-5.1.9-6.6 2.2Z"
          fill="#0A0B0D"
        />
      );
    case 3:
      // Cozy knit beanie + pom-pom
      return (
        <>
          <circle cx="16" cy="5.5" r="2" fill="#0A0B0D" />
          <path
            d="M9.1 12.2c.4-3.7 3.1-5.8 6.9-5.8s6.5 2.1 6.9 5.8H9.1Z"
            fill="#0A0B0D"
          />
          <rect
            x="8.2"
            y="10.8"
            width="15.6"
            height="2.5"
            rx="1.2"
            fill="#FFFFFF"
            stroke="#0A0B0D"
            strokeWidth="1.2"
          />
        </>
      );
    case 4:
      // Parted sleek bob
      return (
        <path
          d="M8.3 18.8c-.4-2.9-.1-6.5 1.6-8.6 1.4-1.8 3.6-2.6 6.1-2.6s4.7.8 6.1 2.6c1.7 2.1 2 5.7 1.6 8.6-.7-1.6-1-3.6-1.3-5.2-1.3-1.4-3.2-2.2-5.4-2.5l-1 1.3-1-1.3c-2.2.3-4.1 1.1-5.4 2.5-.3 1.6-.6 3.6-1.3 5.2Z"
          fill="#0A0B0D"
        />
      );
    default:
      // Studio headphones + short hair
      return (
        <>
          <path
            d="M7.6 14.2a8.4 8.4 0 0 1 16.8 0"
            stroke="#0A0B0D"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M10.4 11.7c1.2-2 3.4-2.8 5.6-2.8s4.4.8 5.6 2.8c-1.8-.9-3.6-1.2-5.6-1.2s-3.8.3-5.6 1.2Z"
            fill="#0A0B0D"
          />
          <rect x="6.6" y="12.6" width="2.8" height="4.8" rx="1.4" fill="#0A0B0D" />
          <rect x="22.6" y="12.6" width="2.8" height="4.8" rx="1.4" fill="#0A0B0D" />
        </>
      );
  }
}

function renderEyes(eyeIndex: number): React.ReactNode {
  switch (eyeIndex) {
    case 0:
      // Crisp expressive dots
      return (
        <>
          <circle cx="13.5" cy="15" r="1.15" fill="#0A0B0D" />
          <circle cx="18.5" cy="15" r="1.15" fill="#0A0B0D" />
        </>
      );
    case 1:
      // Happy crescent ^ ^ eyes
      return (
        <>
          <path d="M12.2 15.3c.7-1 1.9-1 2.6 0" stroke="#0A0B0D" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M17.2 15.3c.7-1 1.9-1 2.6 0" stroke="#0A0B0D" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 2:
      // Round wireframe doodle glasses
      return (
        <>
          <circle cx="13.4" cy="15" r="2.1" fill="#FFFFFF" fillOpacity="0.45" stroke="#0A0B0D" strokeWidth="1.25" />
          <circle cx="18.6" cy="15" r="2.1" fill="#FFFFFF" fillOpacity="0.45" stroke="#0A0B0D" strokeWidth="1.25" />
          <line x1="15.5" y1="15" x2="16.5" y2="15" stroke="#0A0B0D" strokeWidth="1.25" />
          <circle cx="13.4" cy="15" r="0.85" fill="#0A0B0D" />
          <circle cx="18.6" cy="15" r="0.85" fill="#0A0B0D" />
        </>
      );
    default:
      // Sleek rectangular shades
      return (
        <>
          <rect x="11.1" y="13.6" width="4.3" height="2.7" rx="0.9" fill="#0A0B0D" />
          <rect x="16.6" y="13.6" width="4.3" height="2.7" rx="0.9" fill="#0A0B0D" />
          <line x1="15.4" y1="14.7" x2="16.6" y2="14.7" stroke="#0A0B0D" strokeWidth="1.3" />
          <line x1="12" y1="14.4" x2="13.2" y2="14.4" stroke="#FFFFFF" strokeWidth="0.7" strokeLinecap="round" />
          <line x1="17.5" y1="14.4" x2="18.7" y2="14.4" stroke="#FFFFFF" strokeWidth="0.7" strokeLinecap="round" />
        </>
      );
  }
}

function renderMouth(mouthIndex: number): React.ReactNode {
  switch (mouthIndex) {
    case 0:
      // Warm smile
      return (
        <path
          d="M13.6 17.7c1.3 1.2 3.5 1.2 4.8 0"
          stroke="#0A0B0D"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
      );
    case 1:
      // Open happy grin
      return (
        <path
          d="M13.5 17.6h5c-.3 1.6-1.3 2.4-2.5 2.4s-2.2-.8-2.5-2.4Z"
          fill="#0A0B0D"
          stroke="#0A0B0D"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      );
    case 2:
      // Confident smirk
      return (
        <path
          d="M14.2 18.2c1.4.4 2.9 0 3.9-.9"
          stroke="#0A0B0D"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
      );
    default:
      // Cute cat/minimal smile
      return (
        <path
          d="M13.8 18c.7.7 1.5.7 2.2 0 .7.7 1.5.7 2.2 0"
          stroke="#0A0B0D"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
  }
}

export interface DoodleAvatarProps {
  seed: string;
  alt?: string;
  className?: string;
  size?: number;
}

export function DoodleAvatar({
  seed,
  alt = "User doodle avatar",
  className = "h-8 w-8",
  size = 32,
}: DoodleAvatarProps) {
  const uid = useId();
  const traits = pickDoodleTraits(seed);
  const bg = BACKGROUNDS[traits.bgIndex];
  const shirt = SHIRTS[traits.shirtIndex];
  const skin = SKINS[traits.skinIndex];
  const gradId = `doodle-bg-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      role="img"
      aria-label={alt}
      data-doodle-seed={seed}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="32" x2="32" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bg.from} />
          <stop offset="100%" stopColor={bg.to} />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="16" fill={`url(#${gradId})`} />

      {/* Shoulders / Hoodie */}
      <path
        d="M6.4 30.5c1.4-5.4 4.9-8.1 9.6-8.1s8.2 2.7 9.6 8.1"
        fill={shirt}
        stroke="#0A0B0D"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Neck */}
      <rect x="14.2" y="19.5" width="3.6" height="3.2" fill={skin} />

      {/* Ears */}
      <circle cx="9.2" cy="15.2" r="1.6" fill={skin} stroke="#0A0B0D" strokeWidth="1.35" />
      <circle cx="22.8" cy="15.2" r="1.6" fill={skin} stroke="#0A0B0D" strokeWidth="1.35" />

      {/* Face */}
      <path
        d="M16 8.3c3.8 0 6.5 2.5 6.5 6.3 0 3.8-2.7 6.5-6.5 6.5s-6.5-2.7-6.5-6.5c0-3.8 2.7-6.3 6.5-6.3Z"
        fill={skin}
        stroke="#0A0B0D"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Blush */}
      {traits.cheekIndex === 1 && (
        <>
          <circle cx="11.7" cy="16.8" r="1.1" fill="#FB7185" fillOpacity="0.45" />
          <circle cx="20.3" cy="16.8" r="1.1" fill="#FB7185" fillOpacity="0.45" />
        </>
      )}
      {traits.cheekIndex === 2 && (
        <>
          <circle cx="11.5" cy="16.6" r="0.45" fill="#9A3412" fillOpacity="0.55" />
          <circle cx="12.4" cy="17.1" r="0.45" fill="#9A3412" fillOpacity="0.55" />
          <circle cx="20.5" cy="16.6" r="0.45" fill="#9A3412" fillOpacity="0.55" />
          <circle cx="19.6" cy="17.1" r="0.45" fill="#9A3412" fillOpacity="0.55" />
        </>
      )}

      {renderHair(traits.hairIndex)}
      {renderEyes(traits.eyeIndex)}
      {renderMouth(traits.mouthIndex)}
    </svg>
  );
}
