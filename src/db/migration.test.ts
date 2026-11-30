import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { expect, it } from 'vitest';
import { RitualDatabase } from './index';

it('migrates version 1 habits to the version 2 schedule fields', async () => {
  const legacy = new Dexie('ritual-habit-tracker');
  legacy.version(1).stores({
    habits: 'id, name, createdAt, updatedAt, archivedAt',
    completions: 'id, habitId, date, createdAt, updatedAt, deletedAt',
    settings: 'key',
  });
  await legacy.table('habits').add({
    id: '55555555-5555-4555-8555-555555555555',
    name: 'Legacy habit',
    color: '#14422d',
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-20T08:00:00.000Z',
  });
  legacy.close();

  const migrated = new RitualDatabase();
  try {
    await migrated.open();
    const habit = await migrated.habits.get('55555555-5555-4555-8555-555555555555');
    expect(habit?.startDate).toBe('2026-11-20');
    expect(habit?.frequency).toEqual({ type: 'daily' });
    expect(habit?.targetPerPeriod).toBe(1);
  } finally {
    await migrated.delete();
  }
});
