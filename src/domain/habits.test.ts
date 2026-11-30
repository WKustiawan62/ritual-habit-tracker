import { describe, expect, it } from 'vitest';
import type { Completion, Habit } from '../types';
import {
  calculateCurrentStreak,
  calculateLongestStreak,
  completionRate,
  isDueOn,
  shouldShowHabitOn,
} from './habits';

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    name: 'Read',
    color: '#14422d',
    frequency: { type: 'daily' },
    targetPerPeriod: 1,
    startDate: '2026-01-01',
    createdAt: '2026-01-01T08:00:00.000Z',
    updatedAt: '2026-01-01T08:00:00.000Z',
    ...overrides,
  };
}

function completions(dates: string[], deletedAt?: string): Completion[] {
  return dates.map((date, index) => ({
    id: `completion-${index}`,
    habitId: 'habit-1',
    date,
    createdAt: `${date}T08:00:00.000Z`,
    updatedAt: `${date}T08:00:00.000Z`,
    ...(deletedAt ? { deletedAt } : {}),
  }));
}

describe('frequency rules', () => {
  it('marks daily habits due on every active date', () => {
    expect(isDueOn(habit(), '2026-01-02')).toBe(true);
    expect(isDueOn(habit({ startDate: '2026-01-03' }), '2026-01-02')).toBe(false);
  });

  it('marks only configured weekdays due for specific-day habits', () => {
    const specific = habit({ frequency: { type: 'specific_days', days: [1, 3, 5] } });
    expect(isDueOn(specific, '2026-11-30')).toBe(true);
    expect(isDueOn(specific, '2026-12-01')).toBe(false);
  });

  it('does not count future completions toward the current weekly target', () => {
    const weekly = habit({
      startDate: '2026-11-30',
      frequency: { type: 'weekly' },
      targetPerPeriod: 2,
    });
    const done = completions(['2026-11-30', '2026-12-02']);
    expect(shouldShowHabitOn(weekly, '2026-12-01', done)).toBe(true);
    expect(calculateCurrentStreak(weekly, done, '2026-12-01')).toBe(0);
    expect(calculateLongestStreak(weekly, done, '2026-12-01')).toBe(0);
  });

  it('allows weekly habits on any day until the target is met', () => {
    const weekly = habit({ frequency: { type: 'weekly' }, targetPerPeriod: 3 });
    expect(shouldShowHabitOn(weekly, '2026-11-30', completions(['2026-11-30']))).toBe(true);
    expect(
      shouldShowHabitOn(
        weekly,
        '2026-12-04',
        completions(['2026-11-30', '2026-12-02', '2026-12-03']),
      ),
    ).toBe(false);
  });
});

describe('current and longest streaks', () => {
  it('does not break a daily streak just because today is incomplete', () => {
    const value = habit();
    const done = completions(['2026-11-27', '2026-11-28', '2026-11-29']);
    expect(calculateCurrentStreak(value, done, '2026-11-30')).toBe(3);
    expect(calculateLongestStreak(value, done, '2026-11-30')).toBe(3);
  });

  it('resets the current streak after a missed due day', () => {
    const value = habit();
    const done = completions(['2026-11-25', '2026-11-26', '2026-11-27']);
    expect(calculateCurrentStreak(value, done, '2026-11-30')).toBe(0);
    expect(calculateLongestStreak(value, done, '2026-11-30')).toBe(3);
  });

  it('handles month and year transitions', () => {
    const value = habit({ startDate: '2026-12-01' });
    const done = completions(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(calculateCurrentStreak(value, done, '2027-01-02')).toBe(4);
    expect(calculateLongestStreak(value, done, '2027-01-02')).toBe(4);
  });

  it('handles leap day', () => {
    const value = habit({ startDate: '2024-02-01' });
    const done = completions(['2024-02-28', '2024-02-29', '2024-03-01']);
    expect(calculateCurrentStreak(value, done, '2024-03-01')).toBe(3);
  });

  it('ignores completions before the habit start date', () => {
    const value = habit({ startDate: '2026-01-10' });
    const done = completions(['2026-01-08', '2026-01-09', '2026-01-10', '2026-01-11']);
    expect(calculateCurrentStreak(value, done, '2026-01-11')).toBe(2);
    expect(calculateLongestStreak(value, done, '2026-01-11')).toBe(2);
  });

  it('skips non-due days for specific-day streaks', () => {
    const value = habit({
      startDate: '2026-01-01',
      frequency: { type: 'specific_days', days: [1, 3, 5] },
    });
    const done = completions(['2026-01-02', '2026-01-05', '2026-01-07']);
    expect(calculateCurrentStreak(value, done, '2026-01-08')).toBe(3);
    expect(calculateCurrentStreak(value, done, '2026-01-13')).toBe(0);
    expect(calculateLongestStreak(value, done, '2026-01-13')).toBe(3);
  });

  it('ignores soft-deleted completions', () => {
    const value = habit();
    const done = completions(['2026-11-28', '2026-11-29'], '2026-11-30T00:00:00.000Z');
    expect(calculateCurrentStreak(value, done, '2026-11-30')).toBe(0);
  });

  it('counts consecutive target-completing weeks for weekly habits', () => {
    const value = habit({
      startDate: '2026-01-05',
      frequency: { type: 'weekly' },
      targetPerPeriod: 3,
    });
    const done = completions([
      '2026-01-05',
      '2026-01-07',
      '2026-01-09',
      '2026-01-12',
      '2026-01-14',
    ]);
    expect(calculateCurrentStreak(value, done, '2026-01-14')).toBe(1);
    expect(calculateLongestStreak(value, done, '2026-01-14')).toBe(1);

    const withCompletedWeek = completions([
      '2026-01-05',
      '2026-01-07',
      '2026-01-09',
      '2026-01-12',
      '2026-01-14',
      '2026-01-16',
    ]);
    expect(calculateCurrentStreak(value, withCompletedWeek, '2026-01-16')).toBe(2);
    expect(calculateLongestStreak(value, withCompletedWeek, '2026-01-16')).toBe(2);
  });

  it('breaks weekly streaks when an earlier week misses the target', () => {
    const value = habit({
      startDate: '2026-01-05',
      frequency: { type: 'weekly' },
      targetPerPeriod: 2,
    });
    const done = completions(['2026-01-05', '2026-01-06', '2026-01-19', '2026-01-20']);
    expect(calculateCurrentStreak(value, done, '2026-01-20')).toBe(1);
    expect(calculateLongestStreak(value, done, '2026-01-20')).toBe(1);
  });
});

describe('completion rates', () => {
  it('uses due opportunities as the denominator for daily habits', () => {
    const value = habit({ startDate: '2026-11-24' });
    const done = completions([
      '2026-11-24',
      '2026-11-25',
      '2026-11-27',
      '2026-11-29',
      '2026-11-30',
    ]);
    expect(completionRate(value, done, { start: '2026-11-24', end: '2026-11-30' })).toEqual({
      completed: 5,
      total: 7,
      rate: 71.4,
    });
  });

  it('excludes non-due weekdays from specific-day rates', () => {
    const value = habit({
      startDate: '2026-11-23',
      frequency: { type: 'specific_days', days: [1, 3, 5] },
    });
    const done = completions(['2026-11-23', '2026-11-27']);
    expect(completionRate(value, done, { start: '2026-11-23', end: '2026-11-29' })).toEqual({
      completed: 2,
      total: 3,
      rate: 66.7,
    });
  });

  it('caps weekly rates at 100 percent', () => {
    const value = habit({
      startDate: '2026-11-23',
      frequency: { type: 'weekly' },
      targetPerPeriod: 3,
    });
    const done = completions(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26']);
    expect(completionRate(value, done, { start: '2026-11-23', end: '2026-11-29' })).toEqual({
      completed: 3,
      total: 3,
      rate: 100,
    });
  });
});
