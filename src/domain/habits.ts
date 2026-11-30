import type { Completion, CompletionRate, DateRange, Habit, ISODate } from '../types';
import {
  addDays,
  compareDates,
  differenceInDays,
  eachDate,
  endOfWeek,
  getWeekday,
  isValidDate,
  maxDate,
  minDate,
  startOfWeek,
} from './date';

export function isDueOn(habit: Habit, date: ISODate): boolean {
  if (!isValidDate(date) || !isValidDate(habit.startDate) || date < habit.startDate) return false;
  if (habit.frequency.type === 'daily') return true;
  if (habit.frequency.type === 'weekly') return true;
  return habit.frequency.days.includes(getWeekday(date));
}

export function getDueDates(habit: Habit, range: DateRange): ISODate[] {
  const start = maxDate(range.start, habit.startDate);
  const end = range.end;
  if (start > end) return [];
  return eachDate({ start, end }).filter((date) => isDueOn(habit, date));
}

function activeCompletionDates(habit: Habit, completions: Completion[]): Set<ISODate> {
  return new Set(
    completions
      .filter(
        (completion) =>
          completion.habitId === habit.id &&
          !completion.deletedAt &&
          isValidDate(completion.date) &&
          completion.date >= habit.startDate,
      )
      .map((completion) => completion.date),
  );
}

function countDays(range: DateRange): number {
  if (range.start > range.end) return 0;
  return differenceInDays(range.end, range.start) + 1;
}

function weeklyTarget(habit: Habit, weekStart: ISODate, range: DateRange): number {
  const start = maxDate(weekStart, maxDate(habit.startDate, range.start));
  const end = minDate(endOfWeek(weekStart), range.end);
  return Math.min(habit.targetPerPeriod, countDays({ start, end }));
}

function weekProgress(
  habit: Habit,
  completedDates: Set<ISODate>,
  weekStart: ISODate,
  range: DateRange,
  through: ISODate,
): { completed: number; target: number } {
  const weekEnd = minDate(endOfWeek(weekStart), through);
  const completed = [...completedDates].filter(
    (date) => date >= weekStart && date <= weekEnd && date >= range.start && date <= range.end,
  ).length;
  return { completed, target: weeklyTarget(habit, weekStart, range) };
}

function weekStarts(habit: Habit, range: DateRange): ISODate[] {
  const start = startOfWeek(maxDate(habit.startDate, range.start));
  const end = startOfWeek(range.end);
  const weeks: ISODate[] = [];
  for (let week = start; week <= end; week = addDays(week, 7)) {
    weeks.push(week);
  }
  return weeks;
}

export function shouldShowHabitOn(habit: Habit, date: ISODate, completions: Completion[]): boolean {
  if (!isDueOn(habit, date)) return false;
  if (habit.frequency.type !== 'weekly') return true;
  const completedDates = activeCompletionDates(habit, completions);
  if (completedDates.has(date)) return true;
  const progress = weekProgress(
    habit,
    completedDates,
    startOfWeek(date),
    { start: habit.startDate, end: endOfWeek(date) },
    date,
  );
  return progress.completed < progress.target;
}

function currentScheduledStreak(
  habit: Habit,
  completedDates: Set<ISODate>,
  today: ISODate,
): number {
  const dueDates = getDueDates(habit, { start: habit.startDate, end: today });
  let index = dueDates.length - 1;
  if (index >= 0 && dueDates[index] === today && !completedDates.has(today)) index -= 1;
  let streak = 0;
  for (; index >= 0; index -= 1) {
    const date = dueDates[index];
    if (!date || !completedDates.has(date)) break;
    streak += 1;
  }
  return streak;
}

function longestScheduledStreak(
  habit: Habit,
  completedDates: Set<ISODate>,
  today: ISODate,
): number {
  const dueDates = getDueDates(habit, { start: habit.startDate, end: today });
  let current = 0;
  let longest = 0;
  for (const date of dueDates) {
    current = completedDates.has(date) ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

function currentWeeklyStreak(habit: Habit, completedDates: Set<ISODate>, today: ISODate): number {
  const firstWeek = startOfWeek(habit.startDate);
  const currentWeek = startOfWeek(today);
  let week = currentWeek;
  let streak = 0;
  while (compareDates(week, firstWeek) >= 0) {
    const progress = weekProgress(
      habit,
      completedDates,
      week,
      { start: habit.startDate, end: endOfWeek(week) },
      today,
    );
    if (progress.target > 0 && progress.completed >= progress.target) {
      streak += 1;
      week = addDays(week, -7);
      continue;
    }
    if (week === currentWeek) {
      week = addDays(week, -7);
      continue;
    }
    break;
  }
  return streak;
}

function longestWeeklyStreak(habit: Habit, completedDates: Set<ISODate>, today: ISODate): number {
  let current = 0;
  let longest = 0;
  for (const week of weekStarts(habit, { start: habit.startDate, end: today })) {
    const progress = weekProgress(
      habit,
      completedDates,
      week,
      { start: habit.startDate, end: endOfWeek(week) },
      today,
    );
    current = progress.target > 0 && progress.completed >= progress.target ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

export function calculateCurrentStreak(
  habit: Habit,
  completions: Completion[],
  today: ISODate,
): number {
  if (!isValidDate(today) || today < habit.startDate) return 0;
  const completedDates = activeCompletionDates(habit, completions);
  return habit.frequency.type === 'weekly'
    ? currentWeeklyStreak(habit, completedDates, today)
    : currentScheduledStreak(habit, completedDates, today);
}

export function calculateLongestStreak(
  habit: Habit,
  completions: Completion[],
  today: ISODate,
): number {
  if (!isValidDate(today) || today < habit.startDate) return 0;
  const completedDates = activeCompletionDates(habit, completions);
  return habit.frequency.type === 'weekly'
    ? longestWeeklyStreak(habit, completedDates, today)
    : longestScheduledStreak(habit, completedDates, today);
}

export function completionRate(
  habit: Habit,
  completions: Completion[],
  range: DateRange,
): CompletionRate {
  if (!isValidDate(range.start) || !isValidDate(range.end) || range.start > range.end) {
    return { completed: 0, total: 0, rate: 0 };
  }
  const effectiveRange = {
    start: maxDate(habit.startDate, range.start),
    end: range.end,
  };
  if (effectiveRange.start > effectiveRange.end) return { completed: 0, total: 0, rate: 0 };
  const completedDates = activeCompletionDates(habit, completions);

  if (habit.frequency.type !== 'weekly') {
    const dueDates = getDueDates(habit, effectiveRange);
    const completed = dueDates.filter((date) => completedDates.has(date)).length;
    const total = dueDates.length;
    return {
      completed,
      total,
      rate: total === 0 ? 0 : Math.round((completed / total) * 1000) / 10,
    };
  }

  const weeks = weekStarts(habit, effectiveRange);
  const total = weeks.reduce((sum, week) => sum + weeklyTarget(habit, week, effectiveRange), 0);
  const completedInRange = [...completedDates].filter(
    (date) => date >= effectiveRange.start && date <= effectiveRange.end,
  ).length;
  const completed = Math.min(completedInRange, total);
  return { completed, total, rate: total === 0 ? 0 : Math.round((completed / total) * 1000) / 10 };
}

export function frequencyLabel(habit: Habit): string {
  if (habit.frequency.type === 'daily') return 'Setiap hari';
  if (habit.frequency.type === 'weekly') return `${habit.targetPerPeriod}x per minggu`;
  const labels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  return habit.frequency.days
    .slice()
    .sort((left, right) => left - right)
    .map((day) => labels[day] ?? '')
    .join(', ');
}

export function streakUnit(habit: Habit): 'hari' | 'minggu' {
  return habit.frequency.type === 'weekly' ? 'minggu' : 'hari';
}
