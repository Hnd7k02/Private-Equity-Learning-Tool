/**
 * Odometer: every digit of a formatted number rolls to its new value like a mechanical counter
 * (design brief: «Zahlen rollen wie ein Zählwerk»). Use it for discrete changes (year steps,
 * scenario switches); with `instant` or reduced motion the digits jump. Screen readers get the
 * plain text once; the rolling strips are aria-hidden.
 */
import type { JSX } from 'preact';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export interface OdometerProps {
  text: string;
  /** Jump without animation (slider input, reduced motion). */
  instant?: boolean;
  class?: string;
}

export function Odometer({ text, instant = false, class: cls }: OdometerProps): JSX.Element {
  const chars = [...text];
  const n = chars.length;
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
                <span class="odo-strip" style={{ transform: `translateY(${-d * 10}%)` }}>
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
