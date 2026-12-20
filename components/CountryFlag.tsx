"use client";

import React, { useState } from "react";

interface CountryFlagProps {
  countryId: string;
  iso2?: string;
  countryName?: string;
  className?: string;
}

const INLINE_FLAG_IDS = new Set([
  "japan", "france", "italy", "uk", "germany", "spain", "greece", "sweden",
  "switzerland", "turkey", "egypt", "morocco", "nigeria", "south_africa",
  "india", "china", "south_korea", "thailand", "australia", "usa", "canada",
  "mexico", "brazil", "peru",
]);

/**
 * Displays crisp vector SVG flags for ALL 197 countries in the world:
 * - Uses official public-domain vector SVGs (flagcdn.com/{iso2}.svg) for universal coverage
 * - Automatically falls back to built-in offline inline SVG art (24 flagship nations) or a clean ISO badge if offline.
 */
export function CountryFlag({
  countryId,
  iso2,
  countryName,
  className = "h-12 w-[72px]",
}: CountryFlagProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const hasInline = INLINE_FLAG_IDS.has(countryId);
  const cleanIso = iso2?.toLowerCase().trim();

  // For non-inline countries (or whenever iso2 is provided and loads cleanly), show crisp official vector SVG flag
  if (cleanIso && !hasInline && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden rounded-lg border border-ink-900/15 bg-parchment-200/70 shadow-2xs ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://flagcdn.com/${cleanIso}.svg`}
          alt={countryName ? `Flag of ${countryName}` : "Country flag"}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  const renderArt = () => {
    switch (countryId) {
      case "japan":
        return (
          <>
            <rect width="90" height="60" fill="#FFFFFF" />
            <circle cx="45" cy="30" r="17" fill="#BC002D" />
          </>
        );
      case "france":
        return (
          <>
            <rect width="30" height="60" x="0" fill="#002395" />
            <rect width="30" height="60" x="30" fill="#FFFFFF" />
            <rect width="30" height="60" x="60" fill="#ED2939" />
          </>
        );
      case "italy":
        return (
          <>
            <rect width="30" height="60" x="0" fill="#009246" />
            <rect width="30" height="60" x="30" fill="#FFFFFF" />
            <rect width="30" height="60" x="60" fill="#CE2B37" />
          </>
        );
      case "uk":
        return (
          <>
            <rect width="90" height="60" fill="#012169" />
            <path d="M0,0 L90,60 M90,0 L0,60" stroke="#FFFFFF" strokeWidth="12" />
            <path d="M0,0 L90,60 M90,0 L0,60" stroke="#C8102E" strokeWidth="6" />
            <path d="M45,0 V60 M0,30 H90" stroke="#FFFFFF" strokeWidth="18" />
            <path d="M45,0 V60 M0,30 H90" stroke="#C8102E" strokeWidth="10" />
          </>
        );
      case "germany":
        return (
          <>
            <rect width="90" height="20" y="0" fill="#000000" />
            <rect width="90" height="20" y="20" fill="#DD0000" />
            <rect width="90" height="20" y="40" fill="#FFCE00" />
          </>
        );
      case "spain":
        return (
          <>
            <rect width="90" height="15" y="0" fill="#AA151B" />
            <rect width="90" height="30" y="15" fill="#F1BF00" />
            <rect width="90" height="15" y="45" fill="#AA151B" />
            {/* Stylized coat of arms */}
            <g transform="translate(22, 22)">
              <rect x="0" y="2" width="11" height="13" rx="2" fill="#AA151B" stroke="#8C6200" strokeWidth="1" />
              <rect x="5.5" y="2" width="5.5" height="6.5" fill="#F1BF00" />
              <rect x="0" y="8.5" width="5.5" height="6.5" fill="#F1BF00" />
              <path d="M2,2 L5.5,-1.5 L9,2 Z" fill="#C98A00" />
            </g>
          </>
        );
      case "greece":
        return (
          <>
            <rect width="90" height="60" fill="#0D5EAF" />
            {[1, 3, 5, 7].map((i) => (
              <rect key={i} width="90" height="6.67" y={i * 6.67} fill="#FFFFFF" />
            ))}
            <rect width="34" height="33.35" x="0" y="0" fill="#0D5EAF" />
            <rect width="34" height="6.7" x="0" y="13.3" fill="#FFFFFF" />
            <rect width="6.7" height="33.35" x="13.65" y="0" fill="#FFFFFF" />
          </>
        );
      case "sweden":
        return (
          <>
            <rect width="90" height="60" fill="#006AA7" />
            <rect width="12" height="60" x="26" y="0" fill="#FECC00" />
            <rect width="90" height="12" x="0" y="24" fill="#FECC00" />
          </>
        );
      case "switzerland":
        return (
          <>
            <rect width="90" height="60" fill="#D52B1E" />
            <rect width="32" height="10" x="29" y="25" fill="#FFFFFF" />
            <rect width="10" height="32" x="40" y="14" fill="#FFFFFF" />
          </>
        );
      case "turkey":
        return (
          <>
            <rect width="90" height="60" fill="#E30A17" />
            <circle cx="38" cy="30" r="15" fill="#FFFFFF" />
            <circle cx="42" cy="30" r="12" fill="#E30A17" />
            <polygon
              points="58,23 60,28.5 66,28.5 61,32 63,37.5 58,34 53,37.5 55,32 50,28.5 56,28.5"
              fill="#FFFFFF"
            />
          </>
        );
      case "egypt":
        return (
          <>
            <rect width="90" height="20" y="0" fill="#CE1126" />
            <rect width="90" height="20" y="20" fill="#FFFFFF" />
            <rect width="90" height="20" y="40" fill="#000000" />
            {/* Golden Eagle of Saladin emblem */}
            <path
              d="M45,23 L48,27 L52,27 L49,31 L50,36 L45,34 L40,36 L41,31 L38,27 L42,27 Z"
              fill="#C09300"
            />
          </>
        );
      case "morocco":
        return (
          <>
            <rect width="90" height="60" fill="#C1272D" />
            <polygon
              points="45,16 49,28 61,28 51,35 55,47 45,39.5 35,47 39,35 29,28 41,28"
              fill="none"
              stroke="#006233"
              strokeWidth="3.2"
              strokeLinejoin="miter"
            />
          </>
        );
      case "nigeria":
        return (
          <>
            <rect width="30" height="60" x="0" fill="#008751" />
            <rect width="30" height="60" x="30" fill="#FFFFFF" />
            <rect width="30" height="60" x="60" fill="#008751" />
          </>
        );
      case "south_africa":
        return (
          <>
            <rect width="90" height="30" y="0" fill="#E03C31" />
            <rect width="90" height="30" y="30" fill="#001489" />
            <path d="M0,0 L42,30 L0,60" fill="#000000" stroke="#FFB81C" strokeWidth="6" />
            <path
              d="M0,0 L44,30 L0,60 M42,30 H90"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="16"
            />
            <path
              d="M0,0 L44,30 L0,60 M42,30 H90"
              fill="none"
              stroke="#007749"
              strokeWidth="10"
            />
            <polygon points="0,8 30,30 0,52" fill="#000000" stroke="#FFB81C" strokeWidth="3.5" />
          </>
        );
      case "india":
        return (
          <>
            <rect width="90" height="20" y="0" fill="#FF9933" />
            <rect width="90" height="20" y="20" fill="#FFFFFF" />
            <rect width="90" height="20" y="40" fill="#138808" />
            <circle cx="45" cy="30" r="7.5" fill="none" stroke="#000080" strokeWidth="1.4" />
            <circle cx="45" cy="30" r="1.4" fill="#000080" />
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={45 - Math.cos(angle) * 7.2}
                  y1={30 - Math.sin(angle) * 7.2}
                  x2={45 + Math.cos(angle) * 7.2}
                  y2={30 + Math.sin(angle) * 7.2}
                  stroke="#000080"
                  strokeWidth="0.7"
                />
              );
            })}
          </>
        );
      case "china":
        return (
          <>
            <rect width="90" height="60" fill="#DE2910" />
            <polygon
              points="18,9 20.5,16.5 28.5,16.5 22,21 24.5,28.5 18,24 11.5,28.5 14,21 7.5,16.5 15.5,16.5"
              fill="#FFDE00"
            />
            {[
              [33, 9],
              [38, 16],
              [38, 25],
              [33, 32],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="2.6" fill="#FFDE00" />
            ))}
          </>
        );
      case "south_korea":
        return (
          <>
            <rect width="90" height="60" fill="#FFFFFF" />
            {/* Taegeuk red/blue yin-yang */}
            <circle cx="45" cy="30" r="13.5" fill="#0047A0" />
            <path d="M31.5,30 A13.5,13.5 0 0,1 58.5,30 A6.75,6.75 0 0,1 45,30 A6.75,6.75 0 0,0 31.5,30 Z" fill="#CD2E3A" />
            {/* Four trigrams */}
            <g stroke="#000000" strokeWidth="2.1">
              <g transform="translate(20, 15) rotate(-35)">
                <line x1="-6" y1="-4" x2="6" y2="-4" />
                <line x1="-6" y1="0" x2="6" y2="0" />
                <line x1="-6" y1="4" x2="6" y2="4" />
              </g>
              <g transform="translate(70, 15) rotate(35)">
                <line x1="-6" y1="-4" x2="-1" y2="-4" />
                <line x1="1" y1="-4" x2="6" y2="-4" />
                <line x1="-6" y1="0" x2="6" y2="0" />
                <line x1="-6" y1="4" x2="-1" y2="4" />
                <line x1="1" y1="4" x2="6" y2="4" />
              </g>
              <g transform="translate(20, 45) rotate(35)">
                <line x1="-6" y1="-4" x2="6" y2="-4" />
                <line x1="-6" y1="0" x2="-1" y2="0" />
                <line x1="1" y1="0" x2="6" y2="0" />
                <line x1="-6" y1="4" x2="6" y2="4" />
              </g>
              <g transform="translate(70, 45) rotate(-35)">
                <line x1="-6" y1="-4" x2="-1" y2="-4" />
                <line x1="1" y1="-4" x2="6" y2="-4" />
                <line x1="-6" y1="0" x2="-1" y2="0" />
                <line x1="1" y1="0" x2="6" y2="0" />
                <line x1="-6" y1="4" x2="-1" y2="4" />
                <line x1="1" y1="4" x2="6" y2="4" />
              </g>
            </g>
          </>
        );
      case "thailand":
        return (
          <>
            <rect width="90" height="10" y="0" fill="#A51931" />
            <rect width="90" height="10" y="10" fill="#F4F5F8" />
            <rect width="90" height="20" y="20" fill="#2D2A4A" />
            <rect width="90" height="10" y="40" fill="#F4F5F8" />
            <rect width="90" height="10" y="50" fill="#A51931" />
          </>
        );
      case "australia":
        return (
          <>
            <rect width="90" height="60" fill="#012169" />
            {/* Canton Union Jack */}
            <g transform="scale(0.45)">
              <rect width="90" height="60" fill="#012169" />
              <path d="M0,0 L90,60 M90,0 L0,60" stroke="#FFFFFF" strokeWidth="12" />
              <path d="M0,0 L90,60 M90,0 L0,60" stroke="#C8102E" strokeWidth="6" />
              <path d="M45,0 V60 M0,30 H90" stroke="#FFFFFF" strokeWidth="18" />
              <path d="M45,0 V60 M0,30 H90" stroke="#C8102E" strokeWidth="10" />
            </g>
            {/* Commonwealth Star + Southern Cross */}
            <circle cx="22" cy="44" r="5" fill="#FFFFFF" />
            <circle cx="67" cy="14" r="2.7" fill="#FFFFFF" />
            <circle cx="57" cy="27" r="2.7" fill="#FFFFFF" />
            <circle cx="77" cy="24" r="2.7" fill="#FFFFFF" />
            <circle cx="67" cy="46" r="2.9" fill="#FFFFFF" />
            <circle cx="72" cy="34" r="1.7" fill="#FFFFFF" />
          </>
        );
      case "usa":
        return (
          <>
            <rect width="90" height="60" fill="#FFFFFF" />
            {[0, 2, 4, 6, 8, 10, 12].map((i) => (
              <rect key={i} width="90" height="4.62" y={i * 4.62} fill="#B22234" />
            ))}
            <rect width="38" height="32.3" x="0" y="0" fill="#3C3B6E" />
            {[5, 11, 17, 23, 29, 34].map((x) =>
              [5, 12, 19, 26].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill="#FFFFFF" />
              ))
            )}
          </>
        );
      case "canada":
        return (
          <>
            <rect width="22.5" height="60" x="0" fill="#FF0000" />
            <rect width="45" height="60" x="22.5" fill="#FFFFFF" />
            <rect width="22.5" height="60" x="67.5" fill="#FF0000" />
            {/* Stylized Maple Leaf */}
            <path
              d="M45,13 L48,22 L53,20 L51,28 L57,26 L55,31 L59,34 L50,37 L51,41 L46.2,40 L46.2,48 L43.8,48 L43.8,40 L39,41 L40,37 L31,34 L35,31 L33,26 L39,28 L37,20 L42,22 Z"
              fill="#FF0000"
            />
          </>
        );
      case "mexico":
        return (
          <>
            <rect width="30" height="60" x="0" fill="#006847" />
            <rect width="30" height="60" x="30" fill="#FFFFFF" />
            <rect width="30" height="60" x="60" fill="#CE1126" />
            {/* Coat of arms emblem */}
            <circle cx="45" cy="30" r="7.5" fill="#8B5A2B" />
            <path d="M38,34 Q45,40 52,34" fill="none" stroke="#006847" strokeWidth="2.2" />
            <circle cx="45" cy="27" r="2.2" fill="#D4AF37" />
          </>
        );
      case "brazil":
        return (
          <>
            <rect width="90" height="60" fill="#009C3B" />
            <polygon points="45,7 81,30 45,53 9,30" fill="#FFDF00" />
            <circle cx="45" cy="30" r="13" fill="#002776" />
            <path
              d="M32.5,27.5 Q45,23 57.5,31.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.8"
            />
          </>
        );
      case "peru":
        return (
          <>
            <rect width="30" height="60" x="0" fill="#D91023" />
            <rect width="30" height="60" x="30" fill="#FFFFFF" />
            <rect width="30" height="60" x="60" fill="#D91023" />
          </>
        );
      default:
        return (
          <>
            <rect width="90" height="60" fill="#1B5B5A" />
            <rect x="6" y="6" width="78" height="48" rx="4" fill="none" stroke="#F4D35E" strokeWidth="2" />
            <text
              x="45"
              y="35"
              textAnchor="middle"
              fill="#FAF5EB"
              fontSize="16"
              fontWeight="800"
              fontFamily="sans-serif"
            >
              {(cleanIso ?? countryId.slice(0, 2)).toUpperCase()}
            </text>
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 90 60"
      role="img"
      aria-label={countryName ? `Flag of ${countryName}` : "Country flag"}
      className={`overflow-hidden rounded-lg border border-ink-900/15 shadow-2xs ${className}`}
    >
      {renderArt()}
    </svg>
  );
}
