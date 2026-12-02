/**
 * Stroke icon from the shared set (src/components/ui/icons.ts) for Preact islands. Always
 * decorative: give the button or link around it its accessible name.
 *
 *   <Icon name="play" size={16} />
 */
import { iconAttrs, type IconName, type IconSize } from './icons';

export interface IconProps {
  name: IconName;
  size?: IconSize;
  class?: string;
  /** Inline style, e.g. `color:var(--fam)` or `transform:rotate(90deg)`. */
  style?: string;
}

export default function Icon({ name, size = 20, class: cls, style }: IconProps) {
  const a = iconAttrs(name, size);
  return (
    <svg
      class={cls ? `icon ${cls}` : 'icon'}
      width={a.width}
      height={a.height}
      viewBox={a.viewBox}
      fill={a.fill}
      stroke={a.stroke}
      stroke-width={a.strokeWidth}
      stroke-linecap="round"
      stroke-linejoin="round"
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      <path d={a.d} />
    </svg>
  );
}
