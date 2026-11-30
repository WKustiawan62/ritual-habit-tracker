import { db } from '../db';
import type { Habit } from '../types';
import { habitInputSchema, type HabitInput } from '../validation';

function byName(left: Habit, right: Habit): number {
  return left.name.localeCompare(right.name, 'id') || left.id.localeCompare(right.id);
}

export const habitRepo = {
  async createHabit(input: HabitInput): Promise<Habit> {
    const value = habitInputSchema.parse(input);
    const now = new Date().toISOString();
    const habit: Habit = {
      id: crypto.randomUUID(),
      name: value.name,
      color: value.color,
      frequency: value.frequency,
      targetPerPeriod: value.targetPerPeriod,
      startDate: value.startDate,
      createdAt: now,
      updatedAt: now,
    };
    await db.habits.add(habit);
    return habit;
  },

  async updateHabit(id: string, input: Partial<HabitInput>): Promise<Habit | undefined> {
    return db.transaction('rw', db.habits, async () => {
      const current = await db.habits.get(id);
      if (!current) return undefined;
      const value = habitInputSchema.parse({ ...current, ...input });
      const updated: Habit = {
        ...current,
        name: value.name,
        color: value.color,
        frequency: value.frequency,
        targetPerPeriod: value.targetPerPeriod,
        startDate: value.startDate,
        updatedAt: new Date().toISOString(),
      };
      await db.habits.put(updated);
      return updated;
    });
  },

  async archiveHabit(id: string): Promise<void> {
    await db.habits.update(id, {
      archivedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  },

  async restoreHabit(id: string): Promise<void> {
    await db.habits.update(id, {
      archivedAt: undefined,
      updatedAt: new Date().toISOString(),
    });
  },

  async getHabit(id: string): Promise<Habit | undefined> {
    return db.habits.get(id);
  },

  async listActiveHabits(): Promise<Habit[]> {
    const habits = await db.habits
      .filter((habit) => !habit.archivedAt && !habit.deletedAt)
      .toArray();
    return habits.sort(byName);
  },

  async listArchivedHabits(): Promise<Habit[]> {
    const habits = await db.habits
      .filter((habit) => Boolean(habit.archivedAt) && !habit.deletedAt)
      .toArray();
    return habits.sort((left, right) => {
      const archiveOrder = (right.archivedAt ?? '').localeCompare(left.archivedAt ?? '');
      return archiveOrder || byName(left, right);
    });
  },

  async listAllHabits(): Promise<Habit[]> {
    const habits = await db.habits.toArray();
    return habits.sort(byName);
  },
};
