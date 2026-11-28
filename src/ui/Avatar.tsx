/**
 * "Mo", Mojo's little companion: a soft pebble with a sprout.
 * Its face follows the time of day: bright in the morning, relaxed in the evening, asleep at night.
 */
import type { Period } from "../domain/greeting";
import type { AvatarColor } from "../domain/types";

export const AVATAR_COLORS: Record<AvatarColor, { body: string; shade: string; label: string }> = {
  sage: { body: "#B4C6B2", shade: "#93AB92", label: "Sage" },
  sand: { body: "#E8D5B5", shade: "#D2B98F", label: "Sand" },
  sky: { body: "#BCCFE0", shade: "#98B1C8", label: "Sky" },
  clay: { body: "#E3B6A0", shade: "#CC957B", label: "Clay" },
};

const INK = "#2F3A31";

export function Avatar({ color = "sage", period = "afternoon", size = 140, animate = false }: { color?: AvatarColor; period?: Period; size?: number; animate?: boolean }) {
  const c = AVATAR_COLORS[color] ?? AVATAR_COLORS.sage;
  const asleep = period === "night";
  const relaxed = period === "evening";
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" className={animate ? "mo mo-anim" : "mo"}>
      {period === "morning" && <circle cx="97" cy="26" r="10" fill="#F0C987" opacity=".85" />}
      {asleep && (
        <g fill="none" stroke="#8A9BB0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M96 14a9 9 0 1 0 8 13 7 7 0 0 1-8-13z" fill="#C9D3E0" stroke="none" />
          <path d="M80 12h7l-7 8h7" className="mo-z" />
        </g>
      )}
      <ellipse cx="60" cy="108" rx="30" ry="4.5" fill="#000" opacity=".07" />
      <g className="mo-body">
        <path d="M60 31 C61 22 66 16 74 14 C73 22 68 28 60 31 Z" fill="#7F9A84" />
        <path d="M60 31 C59 25 55 21 49 20 C50 26 54 30 60 31 Z" fill="#93AB92" />
        <path d="M60 30 C86 30 102 46 102 68 C102 92 84 106 60 106 C36 106 18 92 18 68 C18 46 34 30 60 30 Z" fill={c.body} />
        <path d="M60 30 C86 30 102 46 102 68 C102 92 84 106 60 106" fill="none" stroke={c.shade} strokeWidth="3" opacity=".55" />
        <ellipse cx="42" cy="47" rx="11" ry="6" fill="#fff" opacity=".35" transform="rotate(-25 42 47)" />
        <ellipse cx="37" cy="78" rx="7" ry="4.2" fill="#E99A84" opacity=".38" />
        <ellipse cx="83" cy="78" rx="7" ry="4.2" fill="#E99A84" opacity=".38" />
        {asleep ? (
          <g fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round">
            <path d="M40 68 q6 5 12 0" /><path d="M68 68 q6 5 12 0" />
          </g>
        ) : relaxed ? (
          <g fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round">
            <path d="M40 69 q6 -5 12 0" /><path d="M68 69 q6 -5 12 0" />
          </g>
        ) : (
          <g className="mo-eyes">
            <ellipse cx="46" cy="67" rx="4.6" ry="5.6" fill={INK} />
            <ellipse cx="74" cy="67" rx="4.6" ry="5.6" fill={INK} />
            <circle cx="47.6" cy="65" r="1.5" fill="#fff" />
            <circle cx="75.6" cy="65" r="1.5" fill="#fff" />
          </g>
        )}
        {asleep ? <ellipse cx="60" cy="82" rx="3" ry="2.2" fill={INK} opacity=".75" />
          : <path d="M53 80 q7 6 14 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />}
      </g>
    </svg>
  );
}
