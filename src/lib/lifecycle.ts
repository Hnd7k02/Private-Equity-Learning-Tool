/**
 * Lifecycle of the page scripts in src/client (Phase O, DECISIONS D-48).
 *
 * On the website every page script runs once per page load. The offline file swaps pages
 * without a reload and calls the same `init…()` functions after every route change, so each
 * call must first undo the previous one: listeners on window, document or the persistent
 * header, observers, timers and progress subscriptions.
 *
 * `scope(name)` aborts the previous scope of the same name and returns a fresh one:
 * - `signal` goes into every `addEventListener(…, { signal })`,
 * - `cleanup(fn)` runs `fn` when the scope ends (observer.disconnect, clearTimeout, unsubscribe),
 * - `active` tells deferred work (a timer, a frame) whether its scope still runs.
 */

export interface Scope {
  readonly signal: AbortSignal;
  /** Runs `fn` once when the scope ends; runs it at once if the scope has already ended. */
  cleanup(fn: () => void): void;
  /** False once a newer scope of the same name started (or `end` was called). */
  readonly active: boolean;
}

const scopes = new Map<string, AbortController>();

/** Ends the previous scope of this name and starts a new one. */
export function scope(name: string): Scope {
  scopes.get(name)?.abort();
  const ctl = new AbortController();
  scopes.set(name, ctl);
  return {
    signal: ctl.signal,
    cleanup(fn) {
      if (ctl.signal.aborted) {
        fn();
        return;
      }
      ctl.signal.addEventListener('abort', () => fn(), { once: true });
    },
    get active() {
      return !ctl.signal.aborted;
    },
  };
}

/** Ends the scope of this name, if any (e.g. before a page swap). */
export function endScope(name: string): void {
  scopes.get(name)?.abort();
  scopes.delete(name);
}

/** Names of the scopes that are running (for tests and the offline diagnostics). */
export function activeScopes(): string[] {
  return [...scopes.entries()].filter(([, c]) => !c.signal.aborted).map(([n]) => n);
}
