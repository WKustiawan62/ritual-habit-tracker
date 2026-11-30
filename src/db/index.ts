import Dexie, { type Table } from 'dexie';
import type { Completion, Habit, SettingsEntry } from '../types';

export class RitualDatabase extends Dexie {
  habits!: Table<Habit, string>;
  completions!: Table<Completion, string>;
  settings!: Table<SettingsEntry, string>;

  constructor() {
    super('ritual-habit-tracker');

    this.version(1).stores({
      habits: 'id, name, createdAt, updatedAt, archivedAt',
      completions: 'id, habitId, date, createdAt, updatedAt, deletedAt',
      settings: 'key',
    });

    this.version(2)
      .stores({
        habits: 'id, name, startDate, createdAt, updatedAt, archivedAt',
        completions: 'id, habitId, date, createdAt, updatedAt, deletedAt, [habitId+date]',
        settings: 'key',
      })
      .upgrade((transaction) => {
        return transaction
          .table<Habit, string>('habits')
          .toCollection()
          .modify((habit) => {
            habit.startDate = habit.startDate || habit.createdAt.slice(0, 10);
            habit.frequency = habit.frequency || { type: 'daily' };
            habit.targetPerPeriod = habit.targetPerPeriod || 1;
          });
      });
  }
}

export const db = new RitualDatabase();
