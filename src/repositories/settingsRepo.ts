import { db } from '../db';
import type { SettingsEntry } from '../types';

export const settingsRepo = {
  async get<T>(key: string, fallback: T): Promise<T> {
    const entry = await db.settings.get(key);
    return entry ? (entry.value as T) : fallback;
  },

  async set<T>(key: string, value: T): Promise<void> {
    await db.settings.put({ key, value } satisfies SettingsEntry);
  },
};
