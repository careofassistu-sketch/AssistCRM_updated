import React from 'react';
import { ArtworkVariant } from '../types/crm';

interface TravelArtworkProps {
  variant: ArtworkVariant;
  className?: string;
}

const PALETTES: Record<
  ArtworkVariant,
  {
    skyTop: string;
    skyBottom: string;
    sun: string;
    farPeak: string;
    midPeak: string;
    nearPeak: string;
    water: string;
    accent: string;
  }
> = {
  ladakh: {
    skyTop: '#14263B',
    skyBottom: '#2B5B7B',
    sun: '#E5A24C',
    farPeak: '#395A75',
    midPeak: '#5A4A42',
    nearPeak: '#233548',
    water: '#1B7B91',
    accent: '#D98324',
  },
  kashmir: {
    skyTop: '#16353A',
    skyBottom: '#3E7B73',
    sun: '#F1C67B',
    farPeak: '#4C7A75',
    midPeak: '#1F5C50',
    nearPeak: '#16283D',
    water: '#2B6E7D',
    accent: '#D98324',
  },
  spiti: {
    skyTop: '#1C283C',
    skyBottom: '#4E5D73',
    sun: '#E69F4E',
    farPeak: '#6E6259',
    midPeak: '#8D6E53',
    nearPeak: '#2A3342',
    water: '#335D70',
    accent: '#D98324',
  },
  himachal: {
    skyTop: '#172E3A',
    skyBottom: '#3A6B69',
    sun: '#F4CE85',
    farPeak: '#355A61',
    midPeak: '#1F5C50',
    nearPeak: '#12252F',
    water: '#295763',
    accent: '#D98324',
  },
  kerala: {
    skyTop: '#163433',
    skyBottom: '#347467',
    sun: '#F2B857',
    farPeak: '#235E53',
    midPeak: '#19473E',
    nearPeak: '#102F2A',
    water: '#1F5C50',
    accent: '#E09736',
  },
  rajasthan: {
    skyTop: '#2E1F34',
    skyBottom: '#9A5432',
    sun: '#F4C16B',
    farPeak: '#B36A3D',
    midPeak: '#8B4526',
    nearPeak: '#3D2220',
    water: '#5B3226',
    accent: '#E59F3C',
  },
};

export const TravelArtwork: React.FC<TravelArtworkProps> = ({ variant, className = '' }) => {
  const p = PALETTES[variant] ?? PALETTES.ladakh;
  const gradId = `sky-${variant}`;

  return (
    <svg
      viewBox="0 0 640 320"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full h-full block ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.skyTop} />
          <stop offset="100%" stopColor={p.skyBottom} />
        </linearGradient>
      </defs>

      <rect width="640" height="320" fill={`url(#${gradId})`} />

      {/* Celestial sun / horizon glow */}
      <circle cx="485" cy="92" r="46" fill={p.sun} opacity="0.2" />
      <circle cx="485" cy="92" r="24" fill={p.sun} opacity="0.92" />

      {/* Subtle atmospheric ridge line */}
      <path
        d="M0 198 L95 138 L178 175 L292 108 L402 162 L516 122 L640 176 L640 320 L0 320 Z"
        fill={p.farPeak}
      />

      {/* Snow / light facets */}
      <path
        d="M292 108 L334 150 L294 146 L264 152 Z"
        fill="#F8F6F1"
        opacity="0.22"
      />
      <path
        d="M516 122 L548 158 L516 150 L492 154 Z"
        fill="#F8F6F1"
        opacity="0.2"
      />

      {/* Midground range */}
      <path
        d="M0 230 L125 166 L248 214 L388 152 L532 212 L640 184 L640 320 L0 320 Z"
        fill={p.midPeak}
      />

      {/* Valley lake / river band */}
      <path
        d="M0 250 Q180 236 340 256 T640 248 L640 320 L0 320 Z"
        fill={p.water}
      />

      {/* Foreground silhouette ridge */}
      <path
        d="M0 282 L152 246 L296 292 L462 254 L640 284 L640 320 L0 320 Z"
        fill={p.nearPeak}
      />

      {/* Subtle reflection glints */}
      <line x1="452" y1="262" x2="518" y2="262" stroke={p.sun} strokeWidth="2" opacity="0.45" />
      <line x1="468" y1="270" x2="504" y2="270" stroke={p.sun} strokeWidth="1.5" opacity="0.35" />

      {/* Fine prayer flag / trail motif on high-altitude variants */}
      {(variant === 'ladakh' || variant === 'spiti' || variant === 'himachal') && (
        <g opacity="0.65">
          <path d="M52 254 Q118 272 184 248" stroke="#F8F6F1" strokeWidth="1" fill="none" />
          <polygon points="78,260 88,262 84,270" fill={p.accent} />
          <polygon points="104,264 114,264 110,273" fill="#F8F6F1" />
          <polygon points="130,262 140,260 137,269" fill="#3B82F6" />
          <polygon points="154,256 164,253 161,262" fill="#22C55E" />
        </g>
      )}
    </svg>
  );
};
