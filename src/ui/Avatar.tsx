/**
 * "Mo", Mojo's companion: a glossy little blob with a style you pick (headphones, antenna, beanie, shades, orbit).
 * Its face follows the time of day: bright in the morning, relaxed in the evening, asleep at night.
 */
import { useId } from "react";
import type { Period } from "../domain/greeting";
import type { AvatarColor, AvatarStyle } from "../domain/types";

export const AVATAR_COLORS: Record<AvatarColor, { body: string; light: string; shade: string; label: string }> = {
  sage: { body: "#A9C2A8", light: "#E3EEDF", shade: "#7E9E80", label: "Sage" },
  sky: { body: "#A8C2DB", light: "#E4EEF7", shade: "#7898BA", label: "Sky" },
  lilac: { body: "#C2B2DD", light: "#EEE8F7", shade: "#9A86BF", label: "Lilac" },
  clay: { body: "#E2A98F", light: "#F8E3D8", shade: "#C47F63", label: "Clay" },
  sand: { body: "#E3CC9F", light: "#F7EEDB", shade: "#C3A66F", label: "Sand" },
};

export const AVATAR_STYLES: [AvatarStyle, string][] = [
  ["headphones", "Headset"], ["antenna", "Antenna"], ["beanie", "Beanie"], ["shades", "Shades"], ["orbit", "Orbit"],
];

const INK = "#232A25";
const GLOW = "#F4C46B";
const POP = "#E0795A";

export function Avatar({ color = "sage", look = "headphones", period = "afternoon", size = 140, animate = false }: {
  color?: AvatarColor; look?: AvatarStyle; period?: Period; size?: number; animate?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const c = AVATAR_COLORS[color] ?? AVATAR_COLORS.sage;
  const asleep = period === "night";
  const relaxed = period === "evening";
  const g = `mo-g-${uid}`, gl = `mo-gl-${uid}`;

  const eyesOpen = (
    <g className="mo-eyes">
      <ellipse cx="46" cy="70" rx="5.8" ry="7.2" fill={INK} />
      <ellipse cx="74" cy="70" rx="5.8" ry="7.2" fill={INK} />
      <circle cx="48.2" cy="67.2" r="2.3" fill="#fff" /><circle cx="76.2" cy="67.2" r="2.3" fill="#fff" />
      <circle cx="44.4" cy="73" r="1" fill="#fff" opacity=".8" /><circle cx="72.4" cy="73" r="1" fill="#fff" opacity=".8" />
    </g>
  );
  const eyesRelaxed = (
    <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round"><path d="M39.5 71 q6.5 -6 13 0" /><path d="M67.5 71 q6.5 -6 13 0" /></g>
  );
  const eyesClosed = (
    <g fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round"><path d="M40 70 q6 5 12 0" /><path d="M68 70 q6 5 12 0" /></g>
  );
  const shadesOn = (
    <g>
      <path d="M33 63 h22 a3 3 0 0 1 3 3 v2 c0 6 -4 10 -10 10 h-4 c-7 0 -12 -5 -12 -12 a3 3 0 0 1 1 -3z" fill={INK} />
      <path d="M87 63 h-22 a3 3 0 0 0 -3 3 v2 c0 6 4 10 10 10 h4 c7 0 12 -5 12 -12 a3 3 0 0 0 -1 -3z" fill={INK} />
      <path d="M58 66 h4" stroke={INK} strokeWidth="3" />
      <path d="M37 67 l6 -2.5 M69 67 l6 -2.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".55" />
    </g>
  );
  const eyes = look === "shades" && !asleep ? shadesOn : asleep ? eyesClosed : relaxed ? eyesRelaxed : eyesOpen;
  const mouth = asleep ? <ellipse cx="60" cy="84" rx="3" ry="2.3" fill={INK} opacity=".75" />
    : look === "shades" ? <path d="M53 83 q8 5 15 -1" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    : <path d="M53.5 82 q6.5 6 13 0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />;

  const ringBack = look === "orbit" && <ellipse cx="60" cy="70" rx="53" ry="13" transform="rotate(-14 60 70)" fill="none" stroke={c.shade} strokeWidth="3" opacity=".45" />;
  const ringFront = look === "orbit" && (
    <g transform="rotate(-14 60 70)">
      <path d="M7 70 A53 13 0 0 0 113 70" fill="none" stroke={c.shade} strokeWidth="3.2" />
      <circle cx="104" cy="77.5" r="4.2" fill={GLOW} className="mo-glow" />
    </g>
  );
  const top = (() => {
    switch (look) {
      case "antenna": return (
        <g>
          <path d="M60 33 C60 24 64 18 71 14" fill="none" stroke={c.shade} strokeWidth="3" strokeLinecap="round" />
          <circle cx="72" cy="13" r="8.5" fill={GLOW} fillOpacity=".3" className="mo-glow" />
          <circle cx="72" cy="13" r="4.6" fill={GLOW} />
        </g>
      );
      case "headphones": return (
        <g>
          <path d="M20 66 C18 26 102 26 100 66" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          <rect x="9" y="56" width="16" height="26" rx="8" fill={POP} /><rect x="95" y="56" width="16" height="26" rx="8" fill={POP} />
          <rect x="12" y="60" width="5" height="18" rx="2.5" fill="#fff" opacity=".3" />
        </g>
      );
      case "beanie": return (
        <g>
          <path d="M25 51 C25 22 95 22 95 51 Z" fill={POP} />
          <path d="M40 30 v18 M52 25 v23 M68 25 v23 M80 30 v18" stroke="#fff" strokeWidth="2" opacity=".18" />
          <rect x="22" y="45" width="76" height="12" rx="6" fill="#C9634A" />
          <circle cx="60" cy="20" r="7" fill="#FFF3E8" />
        </g>
      );
      case "shades": return asleep ? (
        <g transform="translate(0 -22) scale(1)">{shadesOn}</g>
      ) : null;
      default: return null;
    }
  })();

  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" className={animate ? "mo mo-anim" : "mo"} overflow="visible">
      <defs>
        <radialGradient id={g} cx="36%" cy="30%" r="80%">
          <stop offset="0" stopColor={c.light} />
          <stop offset=".45" stopColor={c.body} />
          <stop offset="1" stopColor={c.shade} />
        </radialGradient>
        <radialGradient id={gl} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {asleep && (
        <g>
          <path d="M98 10a9 9 0 1 0 8 13 7 7 0 0 1-8-13z" fill="#C9D3E0" />
          <path d="M82 10h7l-7 8h7" fill="none" stroke="#8A9BB0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mo-z" />
        </g>
      )}
      <ellipse cx="60" cy="112" rx="30" ry="4.5" fill="#000" fillOpacity=".1" className="mo-shadow" />
      <g className="mo-float">
        {ringBack}
        <g className="mo-body">
          <path d="M60 33 C88 33 104 50 104 72 C104 94 86 106 60 106 C34 106 16 94 16 72 C16 50 32 33 60 33 Z" fill={`url(#${g})`} />
          <ellipse cx="40" cy="50" rx="13" ry="7.5" fill={`url(#${gl})`} transform="rotate(-28 40 50)" />
          <circle cx="53" cy="43" r="2" fill="#fff" opacity=".7" />
          <ellipse cx="36" cy="81" rx="7" ry="4.2" fill="#EE8E74" opacity=".35" />
          <ellipse cx="84" cy="81" rx="7" ry="4.2" fill="#EE8E74" opacity=".35" />
          {eyes}{mouth}
          {top}
        </g>
        {ringFront}
      </g>
    </svg>
  );
}
