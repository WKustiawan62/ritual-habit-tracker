import { describe, expect, it } from 'vitest';
import {
  addDays,
  differenceInDays,
  formatFullDate,
  getWeekday,
  isValidDate,
  startOfWeek,
} from './date';

describe('calendar date strings', () => {
  it('validates real calendar dates including leap days', () => {
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2023-02-29')).toBe(false);
    expect(isValidDate('2024-13-01')).toBe(false);
    expect(isValidDate('2026-11-31')).toBe(false);
    expect(isValidDate('2026-1-01')).toBe(false);
  });

  it('adds days across month, year, and leap-day boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });

  it('calculates ordinal day differences without timezone conversion', () => {
    expect(differenceInDays('2027-01-01', '2026-12-31')).toBe(1);
    expect(differenceInDays('2024-03-01', '2024-02-28')).toBe(2);
    expect(differenceInDays('2026-01-01', '2026-01-03')).toBe(-2);
  });

  it('uses Sunday=0 weekdays and Monday-based weeks', () => {
    expect(getWeekday('1970-01-01')).toBe(4);
    expect(getWeekday('2026-11-30')).toBe(1);
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30');
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30');
  });

  it('formats Indonesian dates without Date parsing', () => {
    expect(formatFullDate('2026-11-30')).toBe('Senin, 30 November 2026');
  });
});
