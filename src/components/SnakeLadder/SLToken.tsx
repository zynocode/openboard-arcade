import React from 'react';

interface SLTokenProps {
  colorHex: string;
  name: string;
  isAnimating: boolean;
  size: number;
  direction: 'left' | 'right';
  speed: 'slow' | 'fast';
  isDancing?: boolean;
}

export const SLToken: React.FC<SLTokenProps> = ({ colorHex, name, isAnimating, size, direction, speed, isDancing = false }) => {
  // Generate darker shade for 3D gradient depth
  const darkerColor = getDarkerColor(colorHex, 0.45);
  const lighterColor = getLighterColor(colorHex, 0.35);

  const initial = name[0].toUpperCase();

  return (
    <div
      className={`sl-token-container ${isAnimating ? 'is-animating' : 'is-idle'} ${direction === 'left' ? 'facing-left' : 'facing-right'} speed-${speed} ${isDancing ? 'is-dancing' : ''}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
      }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ overflow: 'visible', transition: 'transform 0.25s ease' }}>
        <defs>
          {/* Skin Gradient (3D sphere effect, light source top-left) */}
          <radialGradient id={`skinGrad-${colorHex}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor={lighterColor} />
            <stop offset="50%" stopColor={colorHex} />
            <stop offset="100%" stopColor={darkerColor} />
          </radialGradient>

          {/* Background Skin Gradient (Darker for depth) */}
          <radialGradient id={`bgSkinGrad-${colorHex}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor={colorHex} />
            <stop offset="100%" stopColor={darkerColor} />
          </radialGradient>

          {/* Vest Gradient (Sporty 3D vest) */}
          <linearGradient id={`vestGrad-${colorHex}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
        </defs>

        {/* 1. Floor Drop Shadow */}
        <ellipse
          className="sl-token-shadow"
          cx="48"
          cy="92"
          rx="22"
          ry="5"
          fill="rgba(15, 23, 42, 0.28)"
        />

        {/* 2. Left Leg (BACKGROUND - Far side, dark & thin) */}
        <path
          className="sl-token-left-leg"
          d="M 38 68 L 26 78 L 14 74"
          stroke={`url(#bgSkinGrad-${colorHex})`}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity="0.65"
        />
        {/* Left Shoe */}
        <path
          className="sl-token-left-foot"
          d="M 14 74 L 9 75"
          stroke="#0f172a"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* 3. Left Arm (BACKGROUND - Far side, dark & thin) */}
        <path
          className="sl-token-left-arm"
          d="M 32 48 L 18 56 L 12 50"
          stroke={`url(#bgSkinGrad-${colorHex})`}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity="0.65"
        />

        {/* 4. Torso (Sporty Tank Top - Profile-turned) */}
        <path
          className="sl-token-body"
          d="M 28 50 C 26 72, 60 70, 62 50 Z"
          fill={`url(#vestGrad-${colorHex})`}
        />
        {/* Vest Collar trim */}
        <path
          d="M 32 50 C 38 54, 52 54, 58 50"
          stroke="#94a3b8"
          strokeWidth="2.2"
          fill="none"
        />

        {/* 5. Right Leg (FOREGROUND - Near side, bright & thick) */}
        <path
          className="sl-token-right-leg"
          d="M 54 68 L 64 84 L 76 82"
          stroke={`url(#skinGrad-${colorHex})`}
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Right Shoe */}
        <path
          className="sl-token-right-foot"
          d="M 76 82 L 81 84"
          stroke="#1e293b"
          strokeWidth="10.5"
          strokeLinecap="round"
        />

        {/* 6. Right Arm (FOREGROUND - Near side, bright & thick) */}
        <path
          className="sl-token-right-arm"
          d="M 58 48 L 72 56 L 78 50"
          stroke={`url(#skinGrad-${colorHex})`}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* 7. Head (3D Sphere - Shifted right relative to neck) */}
        <circle
          className="sl-token-head"
          cx="46"
          cy="28"
          r="21"
          fill={`url(#skinGrad-${colorHex})`}
        />

        {/* 8. Face details (Shifted right for 3/4 Profile perspective) */}
        {/* Eyes (Shifted right) */}
        <path
          className="sl-token-eyes"
          d="M 45 22 Q 49 18 49 22 M 59 22 Q 63 18 63 22"
          stroke="#0f172a"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Mouth (Shifted right) */}
        <path
          className="sl-token-mouth"
          d="M 48 30 Q 56 38 64 29 Z"
          fill="#be123c"
        />
        {/* Tongue */}
        <path
          className="sl-token-tongue"
          d="M 51 31.5 Q 56 36 61 31 Q 56 33.5 51 31.5"
          fill="#fda4af"
        />
      </svg>
      {/* Player Initial Badge */}
      <span className="sl-token-badge">{initial}</span>
    </div>
  );
};

// Helpers for color shading
function getDarkerColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#",""), 16),
  amt = Math.round(2.55 * percent * 100),
  R = (num >> 16) - amt,
  G = (num >> 8 & 0x00FF) - amt,
  B = (num & 0x0000FF) - amt;
  return "#" + (0x1000000 + (R<0?0:R>255?255:R)*0x10000 + (G<0?0:G>255?255:G)*0x100 + (B<0?0:B>255?255:B)).toString(16).slice(1);
}

function getLighterColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#",""), 16),
  amt = Math.round(2.55 * percent * 100),
  R = (num >> 16) + amt,
  G = (num >> 8 & 0x00FF) + amt,
  B = (num & 0x0000FF) + amt;
  return "#" + (0x1000000 + (R<0?0:R>255?255:R)*0x10000 + (G<0?0:G>255?255:G)*0x100 + (B<0?0:B>255?255:B)).toString(16).slice(1);
}
