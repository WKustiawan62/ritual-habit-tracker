import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db';
import { backupRepo } from './backupRepo';
import { completionRepo } from './completionRepo';
import { habitRepo } from './habitRepo';

const dailyInput = {
  name: 'Morning reading',
  color: '#14422d',
  frequency: { type: 'daily' as const },
  targetPerPeriod: 1,
  startDate: '2026-11-01',
};

beforeEach(async () => {
  await db.delete();
  await db.open();
});

afterAll(async () => {
  await db.delete();
});

describe('habitRepo', () => {
  it('creates UUID-based habits and lists only active records', async () => {
    const created = await habitRepo.createHabit(dailyInput);
    expect(created.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(created.name).toBe('Morning reading');
    expect(await habitRepo.listActiveHabits()).toHaveLength(1);

    await habitRepo.archiveHabit(created.id);
    expect(await habitRepo.listActiveHabits()).toHaveLength(0);
    expect(await habitRepo.listArchivedHabits()).toHaveLength(1);

    await habitRepo.restoreHabit(created.id);
    expect(await habitRepo.listActiveHabits()).toHaveLength(1);
  });

  it('updates fields without changing the habit identity', async () => {
    const created = await habitRepo.createHabit(dailyInput);
    const updated = await habitRepo.updateHabit(created.id, { name: 'Evening reading' });
    expect(updated?.id).toBe(created.id);
    expect(updated?.name).toBe('Evening reading');
    expect(updated?.createdAt).toBe(created.createdAt);
  });
});

describe('completionRepo', () => {
  it('toggles completions with soft delete and preserves history', async () => {
    const habit = await habitRepo.createHabit(dailyInput);
    expect(await completionRepo.toggleCompletion(habit.id, '2026-11-29')).toBe(true);
    expect(await completionRepo.listActiveCompletions()).toHaveLength(1);

    expect(await completionRepo.toggleCompletion(habit.id, '2026-11-29')).toBe(false);
    expect(await completionRepo.listActiveCompletions()).toHaveLength(0);
    expect(await completionRepo.listAllCompletions()).toHaveLength(1);
    expect((await completionRepo.listAllCompletions())[0]?.deletedAt).toBeTruthy();

    expect(await completionRepo.toggleCompletion(habit.id, '2026-11-29')).toBe(true);
    const active = await completionRepo.listActiveCompletions();
    expect(active).toHaveLength(1);
    expect(await completionRepo.listAllCompletions()).toHaveLength(2);
  });

  it('filters completions by habit and inclusive date range', async () => {
    const first = await habitRepo.createHabit(dailyInput);
    const second = await habitRepo.createHabit({ ...dailyInput, name: 'Walk' });
    await completionRepo.toggleCompletion(first.id, '2026-11-28');
    await completionRepo.toggleCompletion(first.id, '2026-11-29');
    await completionRepo.toggleCompletion(first.id, '2026-11-30');
    await completionRepo.toggleCompletion(second.id, '2026-11-29');

    const result = await completionRepo.listCompletions(first.id, {
      start: '2026-11-29',
      end: '2026-11-29',
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.date).toBe('2026-11-29');
  });
});

describe('backupRepo', () => {
  it('round-trips all data through export and overwrite import', async () => {
    const habit = await habitRepo.createHabit(dailyInput);
    await completionRepo.toggleCompletion(habit.id, '2026-11-29');
    await completionRepo.toggleCompletion(habit.id, '2026-11-30');
    await completionRepo.toggleCompletion(habit.id, '2026-11-30');

    const backup = await backupRepo.exportData();
    expect(backup.version).toBe(1);
    await db.habits.clear();
    await db.completions.clear();
    await db.settings.clear();

    await backupRepo.importData(backup, 'overwrite');
    const restored = await backupRepo.exportData();
    expect(restored.habits).toEqual(backup.habits);
    expect(restored.completions).toEqual(backup.completions);
    expect(restored.settings).toEqual(backup.settings);
  });

  it('applies a newer tombstone after older records regardless of file order', async () => {
    const habit = await habitRepo.createHabit(dailyInput);
    await completionRepo.toggleCompletion(habit.id, '2026-11-29');
    const backup = await backupRepo.exportData();
    const older = {
      ...backup.completions[0]!,
      id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
      updatedAt: '2026-11-29T10:00:00.000Z',
    };
    const newerTombstone = {
      ...older,
      id: '00000000-0000-4000-8000-000000000000',
      updatedAt: '2099-01-01T00:00:00.000Z',
      deletedAt: '2099-01-01T00:00:00.000Z',
    };
    backup.completions = [newerTombstone, older];

    await backupRepo.importData(backup, 'merge');
    expect(await completionRepo.listActiveCompletions()).toHaveLength(0);
  });

  it('merges unrelated records and keeps the newer version of a conflict', async () => {
    const sourceHabit = await habitRepo.createHabit(dailyInput);
    const sourceBackup = await backupRepo.exportData();

    const localHabit = await habitRepo.createHabit({ ...dailyInput, name: 'Local walk' });
    const newerLocal = await habitRepo.updateHabit(sourceHabit.id, { name: 'Newer local name' });
    const summary = await backupRepo.importData(sourceBackup, 'merge');

    expect(summary.habits).toBe(2);
    expect((await habitRepo.getHabit(localHabit.id))?.name).toBe('Local walk');
    expect((await habitRepo.getHabit(sourceHabit.id))?.name).toBe('Newer local name');
    expect(newerLocal?.name).toBe('Newer local name');
  });
});
