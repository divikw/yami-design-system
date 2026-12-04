/**
 * Line icons for Key Info (Icon + Text). Drawn to match the description icon set
 * (32px circle, 1.5px stroke). Replace with the final SVG assets when available.
 */
const frame = { viewBox: "0 0 42 42", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Ring() {
  return <circle cx="21" cy="21" r="20" />;
}

function Slash() {
  return <path d="M7 35 35 7" />;
}

export function CalendarIcon() {
  return (
    <svg {...frame} aria-hidden="true">
      <Ring />
      <rect x="11" y="12" width="20" height="19" rx="2.4" />
      <path d="M11 18h20M15 9.5v4M27 9.5v4" />
      <path d="M16 22.5h.01M21 22.5h.01M26 22.5h.01M16 27h.01M21 27h.01M26 27h.01" strokeWidth={2} />
    </svg>
  );
}

/** Generic country icon, used when there is no flag-specific icon. */
export function GlobeIcon() {
  return (
    <svg {...frame} aria-hidden="true">
      <Ring />
      <circle cx="21" cy="21" r="10" />
      <path d="M11 21h20M21 11c-3 3-4.5 6.5-4.5 10s1.5 7 4.5 10M21 11c3 3 4.5 6.5 4.5 10s-1.5 7-4.5 10" />
    </svg>
  );
}

export function NoArtificialFlavorsIcon() {
  return (
    <svg {...frame} aria-hidden="true">
      <Ring />
      <Slash />
      <path d="M17.5 9h7M18.5 9v19a2.5 2.5 0 0 0 5 0V9M18.5 15h2.5M18.5 20h2.5" />
    </svg>
  );
}

export function NoAddedSugarIcon() {
  return (
    <svg {...frame} aria-hidden="true">
      <Ring />
      <Slash />
      <path d="M13 17 21 13l8 4v9l-8 4-8-4z" />
      <path d="M13 17l8 4 8-4M21 21v9" />
    </svg>
  );
}
