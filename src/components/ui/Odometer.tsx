/**
 * Odometer: every digit of a formatted number rolls to its new value like a mechanical counter
 * (design brief: «Zahlen rollen wie ein Zählwerk»). Use it for discrete changes (year steps,
 * phase buttons, a tap on a column); with `instant` (slider input, chart drag) or reduced motion
 * the digits jump in the same frame. Each digit sits in a fixed 1ch cell with tabular figures, so
 * the width never changes while rolling. The digits roll right to left, 25 ms apart.
 * Screen readers get the plain text once; the rolling strips are aria-hidden.
 */
import { Component, type JSX } from 'preact';
import '@/styles/odometer.css';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
/** Delay between two neighbouring digits (right to left). */
export const ODO_STAGGER_MS = 25;

export interface OdometerProps {
  text: string;
  /** Jump without animation (slider input, reduced motion). */
  instant?: boolean;
  class?: string;
}

/**
 * The odometer re-renders only when its text changes: playback and the intro redraw the chart
 * every frame, the digits only at a year step.
 */
export class Odometer extends Component<OdometerProps> {
  override shouldComponentUpdate(next: OdometerProps): boolean {
    const p = this.props;
    return next.text !== p.text || next.instant !== p.instant || next.class !== p.class;
  }
  override render(): JSX.Element {
    return renderOdometer(this.props);
  }
}

function renderOdometer({ text, instant = false, class: cls }: OdometerProps): JSX.Element {
  const chars = [...text];
  const n = chars.length;
  let fromRight = 0;
  const delays: number[] = chars.map((c) => (c >= '0' && c <= '9' ? 0 : -1));
  for (let i = n - 1; i >= 0; i--) if (delays[i] === 0) delays[i] = fromRight++ * ODO_STAGGER_MS;
  return (
    <span class={`odo ${instant ? 'is-instant' : ''} ${cls ?? ''}`}>
      <span class="sr-only">{text}</span>
      <span class="odo-vis" aria-hidden="true">
        {chars.map((c, i) => {
          // key from the right, so units stay units when the number gets longer
          const key = `p${n - i}`;
          if (c >= '0' && c <= '9') {
            const d = Number(c);
            return (
              <span class="odo-d" key={key}>
                <span
                  class="odo-strip"
                  style={{
                    transform: `translateY(${-d * 10}%)`,
                    transitionDelay: instant ? '0ms' : `${delays[i]}ms`,
                  }}
                >
                  {DIGITS.map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </span>
              </span>
            );
          }
          return (
            <span class="odo-c" key={`${key}${c}`}>
              {c}
            </span>
          );
        })}
      </span>
    </span>
  );
}
