/**
 * icons.tsx — inline SVG icons drawn in `currentColor` (style-cartouche §3:
 * icons, not words, for display settings; never emoji). The word each one
 * stands for goes in the button's title and aria-label.
 */
import type { ReactElement } from 'react';

const Svg = ({ children, label }: { children: ReactElement | ReactElement[]; label?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label}>
    {children}
  </svg>
);

/** 9 small squares: the overview. */
export const GridSmall = () => (
  <Svg>
    <rect x="1.5" y="1.5" width="3.2" height="3.2" rx="0.6" />
    <rect x="6.4" y="1.5" width="3.2" height="3.2" rx="0.6" />
    <rect x="11.3" y="1.5" width="3.2" height="3.2" rx="0.6" />
    <rect x="1.5" y="6.4" width="3.2" height="3.2" rx="0.6" />
    <rect x="6.4" y="6.4" width="3.2" height="3.2" rx="0.6" />
    <rect x="11.3" y="6.4" width="3.2" height="3.2" rx="0.6" />
    <rect x="1.5" y="11.3" width="3.2" height="3.2" rx="0.6" />
    <rect x="6.4" y="11.3" width="3.2" height="3.2" rx="0.6" />
    <rect x="11.3" y="11.3" width="3.2" height="3.2" rx="0.6" />
  </Svg>
);
/** 4 squares. */
export const GridMedium = () => (
  <Svg>
    <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1" />
    <rect x="9" y="1.5" width="5.5" height="5.5" rx="1" />
    <rect x="1.5" y="9" width="5.5" height="5.5" rx="1" />
    <rect x="9" y="9" width="5.5" height="5.5" rx="1" />
  </Svg>
);
/** 1 big square. */
export const GridLarge = () => (
  <Svg>
    <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" />
  </Svg>
);
export const Play = () => (
  <Svg>
    <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
  </Svg>
);
export const Pause = () => (
  <Svg>
    <path d="M5 3v10M11 3v10" strokeWidth="2.4" />
  </Svg>
);
export const Restart = () => (
  <Svg>
    <path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8" />
    <path d="M2.5 1.8v3h3" />
  </Svg>
);
/** A shape and its reflection across a dashed axis. */
export const Mirror = () => (
  <Svg>
    <path d="M8 1.5v13" strokeDasharray="1.6 1.6" />
    <path d="M6 4 2 12h4z" />
    <path d="M10 4l4 8h-4z" fill="currentColor" />
  </Svg>
);
export const Person = () => (
  <Svg>
    <circle cx="8" cy="3.6" r="2" />
    <path d="M8 6v4.5M5 14l3-3.5 3 3.5M4.5 8.2h7" />
  </Svg>
);
export const Star = ({ filled }: { filled: boolean }) => (
  <Svg>
    <path d="M8 1.6l1.9 4 4.4.5-3.2 3 .9 4.4L8 11.3l-3.9 2.2.9-4.4-3.2-3 4.4-.5z" fill={filled ? 'currentColor' : 'none'} />
  </Svg>
);
export const Download = () => (
  <Svg>
    <path d="M8 2v8M4.5 6.8 8 10.3l3.5-3.5M2.5 13.5h11" />
  </Svg>
);
/** Several sheets going down at once: export every effect shown. */
export const DownloadAll = () => (
  <Svg>
    <path d="M6 1.5v6.5M3.5 5.5 6 8l2.5-2.5M10.5 3v6.5M8 7l2.5 2.5L13 7M2.5 13.5h11" />
  </Svg>
);
/** A folder: show the saved files. */
export const Folder = () => (
  <Svg>
    <path d="M1.5 4.5v8a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H8L6.5 3h-4a1 1 0 0 0-1 1Z" />
  </Svg>
);
export const Close = () => (
  <Svg>
    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
  </Svg>
);
export const Search = () => (
  <Svg>
    <circle cx="7" cy="7" r="4.5" />
    <path d="M10.4 10.4 14 14" />
  </Svg>
);
export const Info = () => (
  <Svg>
    <circle cx="8" cy="8" r="6.3" />
    <path d="M8 7.2v4M8 4.8v.2" />
  </Svg>
);
/** A painter's palette: the effect's own colours. */
export const PaletteIcon = () => (
  <Svg>
    <path d="M8 1.8a6.2 6.2 0 1 0 0 12.4c1 0 1.4-.7 1.1-1.5-.4-.9.2-1.8 1.2-1.8h1.6a2.4 2.4 0 0 0 2.3-2.4A6.4 6.4 0 0 0 8 1.8z" />
    <circle cx="5" cy="7" r="0.9" fill="currentColor" />
    <circle cx="8" cy="4.8" r="0.9" fill="currentColor" />
    <circle cx="11" cy="6.6" r="0.9" fill="currentColor" />
  </Svg>
);
export const External = () => (
  <Svg>
    <path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M12 9.5v3.5a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1H7" />
  </Svg>
);
