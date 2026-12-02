/**
 * Stroke icons of the home page islands: 20 × 20 grid, 1.75 stroke, round caps, always
 * aria-hidden (the button or link carries the name). Same drawing rules as the shared icon set.
 */
import type { JSX } from 'preact';
import './icons.css';

const PATHS = {
  'chevron-left': 'M12.5 4.5L7 10l5.5 5.5',
  'chevron-right': 'M7.5 4.5L13 10l-5.5 5.5',
  'chevron-down': 'M4.5 7.5L10 13l5.5-5.5',
  'arrow-right': 'M3.5 10h13M11 4.5l5.5 5.5-5.5 5.5',
  'arrow-down': 'M10 3.5v13M4.5 11l5.5 5.5 5.5-5.5',
  pause: 'M7 4.5v11M13 4.5v11',
  check: 'M4.5 10.5l3.5 3.5 7.5-8',
} as const;

export type HomeIconName = keyof typeof PATHS | 'play';

export function HomeIcon({
  name,
  size = 16,
  class: cls,
}: {
  name: HomeIconName;
  size?: number;
  class?: string;
}): JSX.Element {
  return (
    <svg
      class={`hicon ${cls ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      aria-hidden="true"
      focusable="false"
    >
      {name === 'play' ? (
        <path
          class="hicon-fill"
          d="M6 4.2v11.6c0 .5.5.8.9.5l9-5.8c.4-.3.4-.8 0-1.1l-9-5.8C6.5 3.4 6 3.7 6 4.2z"
        />
      ) : (
        <path d={PATHS[name]} />
      )}
    </svg>
  );
}
