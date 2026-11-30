import { z } from 'zod';
import { isValidDate } from './domain/date';

const dateString = z.string().refine(isValidDate, 'Tanggal harus berformat YYYY-MM-DD yang valid.');
const timestamp = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Timestamp tidak valid.');
const uuid = z.string().uuid('ID harus berupa UUID yang valid.');
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Warna harus berupa kode hex 6 digit.');

export const frequencySchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('daily') }),
  z.object({
    type: z.literal('specific_days'),
    days: z
      .array(z.number().int().min(0).max(6))
      .min(1, 'Pilih minimal satu hari.')
      .max(7)
      .refine((days) => new Set(days).size === days.length, 'Hari tidak boleh duplikat.'),
  }),
  z.object({ type: z.literal('weekly') }),
]);

export const habitInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama kebiasaan wajib diisi.')
      .max(50, 'Nama maksimal 50 karakter.'),
    color,
    frequency: frequencySchema,
    targetPerPeriod: z.number().int().min(1, 'Target minimal 1.').max(7, 'Target maksimal 7.'),
    startDate: dateString,
  })
  .superRefine((value, context) => {
    if (value.frequency.type !== 'weekly' && value.targetPerPeriod !== 1) {
      context.addIssue({
        code: 'custom',
        path: ['targetPerPeriod'],
        message: 'Target harian dan hari tertentu harus 1.',
      });
    }
  });

export type HabitInput = z.infer<typeof habitInputSchema>;

const habitSchema = z.object({
  id: uuid,
  name: z.string().trim().min(1).max(50),
  color,
  frequency: frequencySchema,
  targetPerPeriod: z.number().int().min(1).max(7),
  startDate: dateString,
  createdAt: timestamp,
  updatedAt: timestamp,
  archivedAt: timestamp.optional(),
  deletedAt: timestamp.optional(),
});

const completionSchema = z.object({
  id: uuid,
  habitId: uuid,
  date: dateString,
  createdAt: timestamp,
  updatedAt: timestamp,
  deletedAt: timestamp.optional(),
});

const settingsSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.unknown(),
});

export const backupSchema = z
  .object({
    version: z.literal(1),
    exportedAt: timestamp,
    habits: z.array(habitSchema).max(10000),
    completions: z.array(completionSchema).max(1000000),
    settings: z.array(settingsSchema).max(1000),
  })
  .strict()
  .superRefine((backup, context) => {
    const habitIds = new Set<string>();
    backup.habits.forEach((habit, index) => {
      if (habitIds.has(habit.id)) {
        context.addIssue({
          code: 'custom',
          path: ['habits', index, 'id'],
          message: 'ID kebiasaan duplikat dalam file cadangan.',
        });
      }
      habitIds.add(habit.id);
    });

    const completionIds = new Set<string>();
    const activeSlots = new Set<string>();
    backup.completions.forEach((completion, index) => {
      if (!habitIds.has(completion.habitId)) {
        context.addIssue({
          code: 'custom',
          path: ['completions', index, 'habitId'],
          message: 'Riwayat merujuk ke kebiasaan yang tidak ada.',
        });
      }
      if (completionIds.has(completion.id)) {
        context.addIssue({
          code: 'custom',
          path: ['completions', index, 'id'],
          message: 'ID riwayat duplikat dalam file cadangan.',
        });
      }
      completionIds.add(completion.id);
      if (!completion.deletedAt) {
        const slot = `${completion.habitId}:${completion.date}`;
        if (activeSlots.has(slot)) {
          context.addIssue({
            code: 'custom',
            path: ['completions', index, 'date'],
            message: 'Ada lebih dari satu riwayat aktif untuk tanggal yang sama.',
          });
        }
        activeSlots.add(slot);
      }
    });
  });

export type BackupFile = z.infer<typeof backupSchema>;

export function parseBackupJson(text: string): BackupFile {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('File bukan JSON yang valid. Pilih file cadangan Ritual.');
  }
  const result = backupSchema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.length ? ` (${issue.path.join('.')})` : '';
    throw new Error(
      `Format cadangan tidak valid${path}: ${issue?.message ?? 'data tidak dikenali'}`,
    );
  }
  return result.data;
}
