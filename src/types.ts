export type ISODate = string;

export type Frequency =
  { type: 'daily' } | { type: 'specific_days'; days: number[] } | { type: 'weekly' };

export interface Habit {
  id: string;
  name: string;
  color: string;
  frequency: Frequency;
  targetPerPeriod: number;
  startDate: ISODate;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  deletedAt?: string;
}

export interface Completion {
  id: string;
  habitId: string;
  date: ISODate;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface SettingsEntry {
  key: string;
  value: unknown;
}

export interface DateRange {
  start: ISODate;
  end: ISODate;
}

export interface CompletionRate {
  completed: number;
  total: number;
  rate: number;
}

export type ThemePreference = 'light' | 'dark' | 'system';
