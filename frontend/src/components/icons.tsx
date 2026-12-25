import type { ReactNode } from "react";

const paths = {
  arrow: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  child: <><path d="M12 3a9 9 0 1 0 8.5 6" /><path d="M12 3c2.6 0 3.6 3.2 1.4 3.9M9 11h.01M15 11h.01M9.5 15c1.4 1.3 3.6 1.3 5 0" /></>,
  thermometer: <path d="M14.5 14.2V5.5a2.5 2.5 0 0 0-5 0v8.7a4.2 4.2 0 1 0 5 0Z" />,
  sparkle: <path d="M12 2.5c.8 5.8 3.7 8.700 9.500 9.500-5.800.8-8.700 3.700-9.500 9.500-.8-5.800-3.700-8.700-9.500-9.500 5.800-.8 8.700-3.700 9.500-9.500Z" />,
  shield: <path d="M12 2.8 20 5.600v5.900c0 4.800-3.200 8.200-8 9.700-4.800-1.500-8-4.900-8-9.700V5.600L12 2.800ZM8.800 12l2.300 2.300 4.200-4.300" />,
  warning: <path d="M12 3.500 22 20.500H2L12 3.500ZM12 10v5M12 17.800v.1" />,
  camera: <><path d="M4 7.500h3.500L9 5h6l1.500 2.500H20A1.500 1.500 0 0 1 21.500 9v9a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500Z" /><circle cx="12" cy="13" r="3.300" /></>,
  stethoscope: <><path d="M6 3H4v5.500a4.500 4.500 0 0 0 9 0V3h-2M8.500 13v2.500a5.500 5.500 0 0 0 11 0V12" /><circle cx="19.500" cy="10" r="2" /></>,
  calendar: <path d="M4 5.500h16v15H4zM4 10h16M8 3v4M16 3v4" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
