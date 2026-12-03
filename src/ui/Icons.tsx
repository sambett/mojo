/** Simple line icons (stroke uses the current text colour). */
import type { ReactNode } from "react";

const Svg = ({ size = 20, w = 1.6, children, className }: { size?: number; w?: number; children: ReactNode; className?: string }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const Icon = {
  heart: () => <Svg><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></Svg>,
  wave: () => <Svg><path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0" /></Svg>,
  clipboard: () => <Svg><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v3H9zM9 12l2 2 4-4" /></Svg>,
  menu: () => <Svg><path d="M4 7h16M4 12h16M4 17h10" /></Svg>,
  left: () => <Svg size={18} w={1.8}><path d="M15 6l-6 6 6 6" /></Svg>,
  right: () => <Svg size={18} w={1.8}><path d="M9 6l6 6-6 6" /></Svg>,
  chev: () => <Svg size={18} w={1.8} className="chev"><path d="M6 9l6 6 6-6" /></Svg>,
  down: () => <Svg size={16} w={1.8}><path d="M6 9l6 6 6-6" /></Svg>,
  check: () => <Svg size={16} w={2}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>,
  cal: () => <Svg size={16}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></Svg>,
  clock: () => <Svg size={18}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Svg>,
  water: () => <Svg><path d="M6 4h12l-1.5 15.5a1.6 1.6 0 0 1-1.6 1.5H9.1a1.6 1.6 0 0 1-1.6-1.5z" /><path d="M6.6 10h10.8" /></Svg>,
  drop: () => <Svg><path d="M12 3.5c3 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.5-6 5.5-10z" /></Svg>,
  cup: () => <Svg><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" /><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" /></Svg>,
  pen: () => <Svg><path d="M4 20h4L19 9l-4-4L4 16z" /></Svg>,
  sun: () => <Svg><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></Svg>,
  chart: () => <Svg><path d="M5 20V12M10 20V6M15 20v-9M20 20V9" /></Svg>,
  list: () => <Svg><path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6" /></Svg>,
  send: () => <Svg><path d="M4 12v7h16v-7M12 3v12M7.5 7.5L12 3l4.5 4.5" /></Svg>,
  gear: () => <Svg><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></Svg>,
  pill: () => <Svg><rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)" /><path d="M9.5 8.4l5 7.2" /></Svg>,
  scale: () => <Svg><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 9.5a5 5 0 0 1 7 0" /><path d="M12 9.5l1.2-1.6" /></Svg>,
  plus: () => <Svg size={18} w={1.8}><path d="M12 5v14M5 12h14" /></Svg>,
  trash: () => <Svg size={18}><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" /></Svg>,
  expand: () => <Svg size={16} w={1.8}><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></Svg>,
  rotate: () => <Svg size={18}><rect x="7" y="3" width="10" height="18" rx="2" transform="rotate(-90 12 12)" /><path d="M5 5a9 9 0 0 1 6-2" /><path d="M9 1.5l2 1.5-1.5 2" /></Svg>,
  x: () => <Svg size={18}><path d="M6 6l12 12M18 6L6 18" /></Svg>,
};
