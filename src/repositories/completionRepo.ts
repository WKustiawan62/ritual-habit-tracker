import { db } from '../db';
import type { Completion, DateRange } from '../types';
import { isValidDate } from '../domain/date';

export const completionRepo = {
  async toggleCompletion(habitId: string, date: string): Promise<boolean> {
    if (!isValidDate(date)) throw new Error('Tanggal penyelesaian tidak valid.');
    return db.transaction('rw', db.habits, db.completions, async () => {
      const habit = await db.habits.get(habitId);
      if (!habit || habit.archivedAt || habit.deletedAt) {
        throw new Error('Kebiasaan tidak aktif.');
      }
      const existing = await db.completions
        .where('[habitId+date]')
        .equals([habitId, date])
        .filter((completion) => !completion.deletedAt)
        .first();
      const now = new Date().toISOString();
      if (existing) {
        await db.completions.update(existing.id, { deletedAt: now, updatedAt: now });
        return false;
      }
      const completion: Completion = {
        id: crypto.randomUUID(),
        habitId,
        date,
        createdAt: now,
        updatedAt: now,
      };
      await db.completions.add(completion);
      return true;
    });
  },

  async listCompletions(habitId: string, range: DateRange): Promise<Completion[]> {
    const completions = await db.completions
      .where('habitId')
      .equals(habitId)
      .filter(
        (completion) =>
          !completion.deletedAt && completion.date >= range.start && completion.date <= range.end,
      )
      .toArray();
    return completions.sort((left, right) => left.date.localeCompare(right.date));
  },

  async listActiveCompletions(): Promise<Completion[]> {
    const completions = await db.completions
      .filter((completion) => !completion.deletedAt)
      .toArray();
    return completions.sort((left, right) => right.date.localeCompare(left.date));
  },

  async listAllCompletions(): Promise<Completion[]> {
    const completions = await db.completions.toArray();
    return completions.sort((left, right) => {
      const dateOrder = left.date.localeCompare(right.date);
      return dateOrder || left.id.localeCompare(right.id);
    });
  },
};
