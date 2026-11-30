import { db } from '../db';
import { backupSchema, type BackupFile } from '../validation';

export interface ImportSummary {
  habits: number;
  completions: number;
  settings: number;
}

function byId<T extends { id: string }>(left: T, right: T): number {
  return left.id.localeCompare(right.id);
}

export const backupRepo = {
  async exportData(): Promise<BackupFile> {
    const [habits, completions, settings] = await Promise.all([
      db.habits.toArray(),
      db.completions.toArray(),
      db.settings.toArray(),
    ]);
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: habits.sort(byId),
      completions: completions.sort((left, right) => {
        const dateOrder = left.date.localeCompare(right.date);
        return dateOrder || byId(left, right);
      }),
      settings: settings.sort((left, right) => left.key.localeCompare(right.key)),
    };
  },

  async importData(value: BackupFile, mode: 'merge' | 'overwrite'): Promise<ImportSummary> {
    const backup = backupSchema.parse(value);
    return db.transaction('rw', db.habits, db.completions, db.settings, async () => {
      if (mode === 'overwrite') {
        await Promise.all([db.habits.clear(), db.completions.clear(), db.settings.clear()]);
        await Promise.all([
          db.habits.bulkAdd(backup.habits),
          db.completions.bulkAdd(backup.completions),
          db.settings.bulkAdd(backup.settings),
        ]);
      } else {
        for (const imported of backup.habits) {
          const existing = await db.habits.get(imported.id);
          if (!existing || imported.updatedAt > existing.updatedAt) {
            await db.habits.put(imported);
          }
        }

        const orderedCompletions = [...backup.completions].sort(
          (left, right) =>
            left.updatedAt.localeCompare(right.updatedAt) || left.id.localeCompare(right.id),
        );
        for (const imported of orderedCompletions) {
          const sameId = await db.completions.get(imported.id);
          if (sameId && sameId.updatedAt >= imported.updatedAt) continue;
          const activeSlot = await db.completions
            .where('[habitId+date]')
            .equals([imported.habitId, imported.date])
            .filter((completion) => !completion.deletedAt)
            .first();
          if (
            activeSlot &&
            activeSlot.id !== imported.id &&
            activeSlot.updatedAt >= imported.updatedAt
          ) {
            continue;
          }
          if (activeSlot && activeSlot.id !== imported.id) {
            await db.completions.update(activeSlot.id, {
              deletedAt: imported.updatedAt,
              updatedAt: imported.updatedAt,
            });
          }
          await db.completions.put(imported);
        }

        for (const setting of backup.settings) {
          await db.settings.put(setting);
        }
      }

      const [habits, completions, settings] = await Promise.all([
        db.habits.toArray(),
        db.completions.toArray(),
        db.settings.toArray(),
      ]);
      return { habits: habits.length, completions: completions.length, settings: settings.length };
    });
  },
};
