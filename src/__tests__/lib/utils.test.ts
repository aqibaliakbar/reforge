import { describe, it, expect } from 'vitest';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('resolves Tailwind conflicts — last wins', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2');
  });

  it('drops falsy values', () => {
    expect(cn('base', false && 'never', undefined, 'included')).toBe('base included');
  });

  it('handles object notation', () => {
    expect(cn({ foo: true, bar: false })).toBe('foo');
  });
});

describe('formatDate', () => {
  it('formats a known date string', () => {
    // Use a UTC noon time so locale rounding doesn't shift the day
    expect(formatDate('2024-01-15T12:00:00Z')).toMatch(/Jan 15, 2024/);
  });

  it('formats another date', () => {
    expect(formatDate('2025-07-04T12:00:00Z')).toMatch(/Jul 4, 2025/);
  });
});

describe('formatRelativeTime', () => {
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

  it('returns "just now" for under 1 minute', () => {
    expect(formatRelativeTime(ago(30_000))).toBe('just now');
  });

  it('returns minutes ago', () => {
    expect(formatRelativeTime(ago(5 * 60_000))).toBe('5m ago');
  });

  it('returns hours ago', () => {
    expect(formatRelativeTime(ago(3 * 3_600_000))).toBe('3h ago');
  });

  it('returns days ago', () => {
    expect(formatRelativeTime(ago(4 * 86_400_000))).toBe('4d ago');
  });

  it('falls back to formatDate for 7+ days', () => {
    const result = formatRelativeTime(ago(10 * 86_400_000));
    expect(result).not.toMatch(/ago/);
    expect(result).toMatch(/\d{4}/); // contains a year
  });
});
