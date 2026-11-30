import type { SVGProps } from 'react';

export type IconName =
  | 'today'
  | 'habits'
  | 'stats'
  | 'settings'
  | 'plus'
  | 'check'
  | 'chevron-left'
  | 'chevron-right'
  | 'arrow-right'
  | 'flame'
  | 'trophy'
  | 'target'
  | 'download'
  | 'upload'
  | 'shield'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'x'
  | 'alert'
  | 'wifi-off'
  | 'install'
  | 'leaf'
  | 'clock'
  | 'database'
  | 'file'
  | 'refresh'
  | 'more';

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 20, ...props }: IconProps) {
  const paths: Record<IconName, React.ReactNode> = {
    today: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
      </>
    ),
    habits: (
      <>
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2" />
      </>
    ),
    stats: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    settings: (
      <>
        <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
        <path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 1 2.4-2.4ZM4.6 9l.1.1A1.7 1.7 0 0 1 2.3 11.5l-.1.1A1.7 1.7 0 0 1 4.6 9ZM4.6 15l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 1-2.4-2.4ZM19.4 9l.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 1-2.4 2.4Z" />
        <path d="m12 2 1 2h2l1-2M12 22l-1-2h-2l-1 2" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    check: <path d="m5 12 4 4L19 6" />,
    'chevron-left': <path d="m15 18-6-6 6-6" />,
    'chevron-right': <path d="m9 18 6-6-6-6" />,
    'arrow-right': <path d="M5 12h14m-6-6 6 6-6 6" />,
    flame: (
      <path d="M12 22c4 0 7-3 7-7 0-3-1.5-5.5-4-7 .2 2-1 3-2 3-1.5 0-2-2-1-5-3 2-6 5-6 9 0 4 2 7 6 7Z" />
    ),
    trophy: (
      <>
        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
        <path d="M7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    download: <path d="M12 3v12m-5-5 5 5 5-5M4 20h16" />,
    upload: <path d="M12 16V4m-5 5 5-5 5 5M4 20h16" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-4-10 2.5 2.5L16 9" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />,
    monitor: (
      <>
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
    edit: <path d="m14 5 5 5M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15v5ZM13 20h8" />,
    archive: (
      <>
        <rect x="3" y="4" width="18" height="5" rx="1" />
        <path d="M5 9v11h14V9M10 13h4" />
      </>
    ),
    restore: <path d="M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v5l3 2" />,
    x: <path d="m6 6 12 12M18 6 6 18" />,
    alert: (
      <>
        <path d="M10.3 4 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
    'wifi-off': (
      <path d="m2 2 20 20M8.5 8.5A10 10 0 0 1 21 9M3 9a14 14 0 0 1 3-2M6 13a9 9 0 0 1 6-2M9 17a4 4 0 0 1 6 0M12 21h.01" />
    ),
    install: <path d="M12 3v12m-5-5 5 5 5-5M5 21h14" />,
    leaf: <path d="M20 4C12 3 4 6 4 13a7 7 0 0 0 7 7c7 0 9-9 9-16ZM4 21 15 10" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
      </>
    ),
    file: (
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M8 13h8M8 17h6" />
    ),
    refresh: <path d="M20 7a9 9 0 0 0-15-2L3 7M3 3v4h4M4 17a9 9 0 0 0 15 2l2-2M21 21v-4h-4" />,
    more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="12" fill="currentColor" />
      <path
        d="M12 21.5c4.5 0 7-2.7 7-7-4.5 0-7 2.5-7 7Zm0 0c0 5 3.2 8 8 8-1-5-3.5-8-8-8Z"
        fill="#FBF8FC"
      />
      <path d="m17 27 6-7" stroke="#FBF8FC" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
