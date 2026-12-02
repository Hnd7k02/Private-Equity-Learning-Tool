import { describe, expect, it, vi } from 'vitest';
import { activeScopes, endScope, scope } from '@/lib/lifecycle';

describe('lifecycle scopes (D-48)', () => {
  it('a new scope of the same name ends the previous one and runs its cleanups once', () => {
    const fn = vi.fn();
    const a = scope('t1');
    a.cleanup(fn);
    expect(a.active).toBe(true);
    const b = scope('t1');
    expect(a.active).toBe(false);
    expect(a.signal.aborted).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(b.active).toBe(true);
    scope('t1');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('listeners added with the signal stop when the scope ends', () => {
    const target = new EventTarget();
    const fn = vi.fn();
    const s = scope('t2');
    target.addEventListener('ping', fn, { signal: s.signal });
    target.dispatchEvent(new Event('ping'));
    scope('t2');
    target.dispatchEvent(new Event('ping'));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('a cleanup registered after the end runs at once', () => {
    const s = scope('t3');
    endScope('t3');
    const fn = vi.fn();
    s.cleanup(fn);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(s.active).toBe(false);
  });

  it('scopes of different names are independent and listed while active', () => {
    const x = scope('t4x');
    const y = scope('t4y');
    expect(activeScopes()).toEqual(expect.arrayContaining(['t4x', 't4y']));
    endScope('t4x');
    expect(x.active).toBe(false);
    expect(y.active).toBe(true);
    expect(activeScopes()).not.toContain('t4x');
    endScope('t4y');
    endScope('never-started');
  });
});
