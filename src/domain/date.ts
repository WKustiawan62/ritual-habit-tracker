import type { DateRange, ISODate } from '../types';

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

const WEEKDAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function parseDate(value: ISODate): CalendarDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`Invalid date string: ${value}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new Error(`Invalid calendar date: ${value}`);
  }
  return { year, month, day };
}

export function isValidDate(value: string): boolean {
  try {
    parseDate(value);
    return true;
  } catch {
    return false;
  }
}

function formatCalendarDate(value: CalendarDate): ISODate {
  const year = String(value.year).padStart(4, '0');
  const month = String(value.month).padStart(2, '0');
  const day = String(value.day).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function daysFromCivil(year: number, month: number, day: number): number {
  const adjustedYear = year - (month <= 2 ? 1 : 0);
  const era = Math.floor(adjustedYear / 400);
  const yearOfEra = adjustedYear - era * 400;
  const adjustedMonth = month + (month > 2 ? -3 : 9);
  const dayOfYear = Math.floor((153 * adjustedMonth + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

function civilFromDays(days: number): CalendarDate {
  const shifted = days + 719468;
  const era = Math.floor(shifted / 146097);
  const dayOfEra = shifted - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  let year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthPrime = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthPrime + 2) / 5) + 1;
  const month = monthPrime + (monthPrime < 10 ? 3 : -9);
  year += month <= 2 ? 1 : 0;
  return { year, month, day };
}

export function addDays(value: ISODate, amount: number): ISODate {
  const date = parseDate(value);
  return formatCalendarDate(civilFromDays(daysFromCivil(date.year, date.month, date.day) + amount));
}

export function differenceInDays(later: ISODate, earlier: ISODate): number {
  const laterDate = parseDate(later);
  const earlierDate = parseDate(earlier);
  return (
    daysFromCivil(laterDate.year, laterDate.month, laterDate.day) -
    daysFromCivil(earlierDate.year, earlierDate.month, earlierDate.day)
  );
}

export function compareDates(left: ISODate, right: ISODate): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function minDate(left: ISODate, right: ISODate): ISODate {
  return left < right ? left : right;
}

export function maxDate(left: ISODate, right: ISODate): ISODate {
  return left > right ? left : right;
}

export function getWeekday(value: ISODate): number {
  const date = parseDate(value);
  const ordinal = daysFromCivil(date.year, date.month, date.day);
  return (((ordinal + 4) % 7) + 7) % 7;
}

export function startOfWeek(value: ISODate): ISODate {
  const daysSinceMonday = (getWeekday(value) + 6) % 7;
  return addDays(value, -daysSinceMonday);
}

export function endOfWeek(value: ISODate): ISODate {
  return addDays(startOfWeek(value), 6);
}

export function eachDate(range: DateRange): ISODate[] {
  if (!isValidDate(range.start) || !isValidDate(range.end) || range.start > range.end) return [];
  const dates: ISODate[] = [];
  for (let current = range.start; current <= range.end; current = addDays(current, 1)) {
    dates.push(current);
  }
  return dates;
}

export function todayAsString(now: Date = new Date()): ISODate {
  return formatCalendarDate({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

export function formatFullDate(value: ISODate): string {
  const date = parseDate(value);
  const weekday = WEEKDAYS[getWeekday(value)] ?? '';
  const month = MONTHS[date.month - 1] ?? '';
  return `${weekday}, ${date.day} ${month} ${date.year}`;
}

export function formatShortDate(value: ISODate): string {
  const date = parseDate(value);
  const month = SHORT_MONTHS[date.month - 1] ?? '';
  return `${date.day} ${month} ${date.year}`;
}

export function formatMonthLabel(value: ISODate): string {
  const date = parseDate(value);
  return `${MONTHS[date.month - 1] ?? ''} ${date.year}`;
}

export function getMonthKey(value: ISODate): string {
  return value.slice(0, 7);
}
