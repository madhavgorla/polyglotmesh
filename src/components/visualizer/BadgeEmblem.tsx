import React from 'react';
import { BadgeCategory, BadgeTier } from '../../utils/badges';

interface BadgeEmblemProps {
  category: BadgeCategory;
  tier: BadgeTier;
  unlocked: boolean;
  size?: number;
}

const TIER_PALETTE: Record<
  BadgeTier,
  { stroke: string; fill: string; accent: string }
> = {
  bronze: {
    stroke: '#d97706',
    fill: '#1f160d',
    accent: '#fbbf24',
  },
  silver: {
    stroke: '#94a3b8',
    fill: '#14171c',
    accent: '#e2e8f0',
  },
  gold: {
    stroke: '#f59e0b',
    fill: '#1e190c',
    accent: '#fde68a',
  },
  platinum: {
    stroke: '#34d399',
    fill: '#0c1c16',
    accent: '#a7f3d0',
  },
};

export const BadgeEmblem: React.FC<BadgeEmblemProps> = ({
  category,
  tier,
  unlocked,
  size = 44,
}) => {
  const palette = unlocked
    ? TIER_PALETTE[tier]
    : {
        stroke: '#3f3f46',
        fill: '#121216',
        accent: '#52525b',
      };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Outer Geometric Frame */}
      {category === 'solved' && (
        <polygon
          points="22,3 38,12.5 38,31.5 22,41 6,31.5 6,12.5"
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="1.5"
        />
      )}
      {category === 'streak' && (
        <polygon
          points="22,3 41,22 22,41 3,22"
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="1.5"
        />
      )}
      {category === 'mock_oa' && (
        <path
          d="M8 7H36V23C36 31.5 29.5 37.5 22 40.5C14.5 37.5 8 31.5 8 23V7Z"
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}

      {/* Inner Category Symbol */}
      {category === 'solved' && (
        <path
          d="M15.5 22.5L20 27L29 17.5"
          stroke={palette.accent}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {category === 'streak' && (
        <path
          d="M22.5 13C24.5 16.5 27 18.5 27 22.2C27 25.4 24.8 28 22 28C19.2 28 17 25.6 17 22.6C17 20.4 18.2 18.5 19.6 17.2C19.8 19.2 21 20.1 21.8 20.1C21.2 17.8 21.4 15.2 22.5 13Z"
          stroke={palette.accent}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      )}

      {category === 'mock_oa' && (
        <>
          <circle
            cx="22"
            cy="22"
            r="6.5"
            stroke={palette.accent}
            strokeWidth="1.6"
          />
          <path
            d="M22 18.5V22.2L24.5 23.8"
            stroke={palette.accent}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
};
