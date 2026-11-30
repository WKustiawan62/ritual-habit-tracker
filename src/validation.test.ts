import { describe, expect, it } from 'vitest';
import { parseBackupJson } from './validation';

const habitId = '11111111-1111-4111-8111-111111111111';
const completionId = '22222222-2222-4222-8222-222222222222';

function backup() {
  return {
    version: 1,
    exportedAt: '2026-11-29T12:00:00.000Z',
    habits: [
      {
        id: habitId,
        name: 'Read',
        color: '#14422d',
        frequency: { type: 'daily' },
        targetPerPeriod: 1,
        startDate: '2026-11-01',
        createdAt: '2026-11-01T08:00:00.000Z',
        updatedAt: '2026-11-01T08:00:00.000Z',
      },
    ],
    completions: [
      {
        id: completionId,
        habitId,
        date: '2026-11-29',
        createdAt: '2026-11-29T08:00:00.000Z',
        updatedAt: '2026-11-29T08:00:00.000Z',
      },
    ],
    settings: [],
  };
}

describe('backup validation', () => {
  it('accepts a complete versioned backup', () => {
    expect(parseBackupJson(JSON.stringify(backup())).habits[0]?.name).toBe('Read');
  });

  it('rejects malformed JSON with a clear message', () => {
    expect(() => parseBackupJson('{broken')).toThrow('File bukan JSON yang valid');
  });

  it('rejects unsupported backup versions', () => {
    expect(() => parseBackupJson(JSON.stringify({ ...backup(), version: 2 }))).toThrow(
      'Format cadangan tidak valid',
    );
  });

  it('rejects completion records that reference a missing habit', () => {
    const value = backup();
    value.completions[0]!.habitId = '33333333-3333-4333-8333-333333333333';
    expect(() => parseBackupJson(JSON.stringify(value))).toThrow(
      'Riwayat merujuk ke kebiasaan yang tidak ada',
    );
  });

  it('rejects duplicate active completion slots', () => {
    const value = backup();
    value.completions.push({
      ...value.completions[0]!,
      id: '44444444-4444-4444-8444-444444444444',
    });
    expect(() => parseBackupJson(JSON.stringify(value))).toThrow(
      'Ada lebih dari satu riwayat aktif',
    );
  });
});
