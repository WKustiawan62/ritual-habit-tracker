import { useState, type FormEvent } from 'react';
import { HABIT_COLORS, WEEKDAY_LABELS } from '../constants';
import { todayAsString } from '../domain/date';
import { habitRepo } from '../repositories/habitRepo';
import type { Frequency, Habit } from '../types';
import { habitInputSchema } from '../validation';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { useToast } from '../hooks/useToast';

interface HabitFormDialogProps {
  open: boolean;
  habit?: Habit;
  onClose: () => void;
}

type FrequencyType = Frequency['type'];
type FieldErrors = Partial<
  Record<'name' | 'color' | 'frequency' | 'targetPerPeriod' | 'startDate', string>
>;

const frequencyOptions: { value: FrequencyType; title: string; description: string }[] = [
  { value: 'daily', title: 'Setiap hari', description: 'Ritme harian' },
  { value: 'specific_days', title: 'Hari tertentu', description: 'Pilih hari' },
  { value: 'weekly', title: 'Target mingguan', description: 'Fleksibel' },
];

export function HabitFormDialog({ open, habit, onClose }: HabitFormDialogProps) {
  const [name, setName] = useState(habit?.name ?? '');
  const [color, setColor] = useState(habit?.color ?? HABIT_COLORS[0]);
  const [frequencyType, setFrequencyType] = useState<FrequencyType>(
    habit?.frequency.type ?? 'daily',
  );
  const [days, setDays] = useState<number[]>(
    habit?.frequency.type === 'specific_days' ? habit.frequency.days : [1, 3, 5],
  );
  const [target, setTarget] = useState(habit?.targetPerPeriod ?? 3);
  const [startDate, setStartDate] = useState(habit?.startDate ?? todayAsString());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const showToast = useToast();
  const today = todayAsString();

  const chooseFrequency = (type: FrequencyType) => {
    setFrequencyType(type);
    setErrors((current) => ({ ...current, frequency: undefined, targetPerPeriod: undefined }));
  };

  const toggleDay = (day: number) => {
    setDays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort(),
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (startDate > today) {
      setErrors({ startDate: 'Tanggal mulai tidak boleh di masa depan.' });
      return;
    }
    const frequency: Frequency =
      frequencyType === 'daily'
        ? { type: 'daily' }
        : frequencyType === 'weekly'
          ? { type: 'weekly' }
          : { type: 'specific_days', days };
    const result = habitInputSchema.safeParse({
      name,
      color,
      frequency,
      targetPerPeriod: frequencyType === 'weekly' ? target : 1,
      startDate,
    });
    if (!result.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (
          key === 'name' ||
          key === 'color' ||
          key === 'frequency' ||
          key === 'targetPerPeriod' ||
          key === 'startDate'
        ) {
          nextErrors[key] ??= issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setBusy(true);
    try {
      if (habit) {
        await habitRepo.updateHabit(habit.id, result.data);
        showToast('Kebiasaan berhasil diperbarui.');
      } else {
        await habitRepo.createHabit(result.data);
        showToast('Kebiasaan baru ditambahkan.');
      }
      onClose();
    } catch {
      setErrors({ name: 'Data tidak dapat disimpan. Pastikan penyimpanan browser tersedia.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      title={habit ? 'Edit kebiasaan' : 'Kebiasaan baru'}
      description="Mulai dari langkah kecil yang ingin kamu ulangi."
      onClose={onClose}
      className="max-w-xl"
    >
      <form onSubmit={submit} noValidate>
        <div className="space-y-6 p-6">
          <div>
            <label htmlFor="habit-name" className="field-label">
              Nama kebiasaan
            </label>
            <input
              id="habit-name"
              autoFocus
              className="field"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Baca 10 halaman"
              maxLength={50}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'habit-name-error' : undefined}
            />
            <div className="mt-1.5 flex justify-between gap-3 text-xs">
              <span id="habit-name-error" className="text-error">
                {errors.name ?? 'Wajib diisi, maksimal 50 karakter.'}
              </span>
              <span className="shrink-0 text-on-surface-variant">{name.length}/50</span>
            </div>
          </div>

          <fieldset>
            <legend className="field-label">Warna penanda</legend>
            <div className="flex flex-wrap gap-3">
              {HABIT_COLORS.map((option) => (
                <label key={option} className="cursor-pointer">
                  <input
                    type="radio"
                    name="habit-color"
                    value={option}
                    checked={color === option}
                    onChange={() => setColor(option)}
                    className="peer sr-only"
                  />
                  <span
                    className="grid size-11 place-items-center rounded-full border-2 border-transparent ring-outline-variant ring-offset-2 ring-offset-surface-container-lowest peer-checked:ring-2 peer-focus-visible:ring-2"
                    style={{ backgroundColor: option }}
                  >
                    {color === option && <Icon name="check" size={20} className="text-white" />}
                  </span>
                  <span className="sr-only">Warna {option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="field-label">Frekuensi</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {frequencyOptions.map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="habit-frequency"
                    value={option.value}
                    checked={frequencyType === option.value}
                    onChange={() => chooseFrequency(option.value)}
                    className="peer sr-only"
                  />
                  <span className="block min-h-20 rounded-xl border border-outline-variant bg-surface p-3 peer-checked:border-primary peer-checked:bg-primary-fixed/50 peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                    <span className="block text-sm font-semibold">{option.title}</span>
                    <span className="mt-1 block text-xs text-on-surface-variant">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {errors.frequency && <p className="mt-2 text-xs text-error">{errors.frequency}</p>}
          </fieldset>

          {frequencyType === 'specific_days' && (
            <fieldset>
              <legend className="field-label">Ulangi pada hari</legend>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_LABELS.map((label, day) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={days.includes(day)}
                    onClick={() => toggleDay(day)}
                    className={`min-h-11 rounded-xl border text-xs font-semibold ${
                      days.includes(day)
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-outline-variant bg-surface text-on-surface-variant'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {errors.frequency && <p className="mt-2 text-xs text-error">{errors.frequency}</p>}
            </fieldset>
          )}

          {frequencyType === 'weekly' && (
            <div>
              <label htmlFor="habit-target" className="field-label">
                Berapa kali per minggu?
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="icon-button border border-outline-variant"
                  aria-label="Kurangi target"
                  onClick={() => setTarget((value) => Math.max(1, value - 1))}
                >
                  −
                </button>
                <input
                  id="habit-target"
                  type="number"
                  min={1}
                  max={7}
                  value={target}
                  onChange={(event) => setTarget(Number(event.target.value))}
                  className="field w-20 text-center"
                  aria-invalid={Boolean(errors.targetPerPeriod)}
                />
                <button
                  type="button"
                  className="icon-button border border-outline-variant"
                  aria-label="Tambah target"
                  onClick={() => setTarget((value) => Math.min(7, value + 1))}
                >
                  <Icon name="plus" size={18} />
                </button>
                <span className="text-sm text-on-surface-variant">kali per minggu</span>
              </div>
              {errors.targetPerPeriod && (
                <p className="mt-2 text-xs text-error">{errors.targetPerPeriod}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="habit-start" className="field-label">
              Tanggal mulai
            </label>
            <input
              id="habit-start"
              type="date"
              max={today}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="field"
              aria-invalid={Boolean(errors.startDate)}
            />
            {errors.startDate && <p className="mt-2 text-xs text-error">{errors.startDate}</p>}
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-outline-variant/70 p-6">
          <button type="button" className="button-secondary" onClick={onClose} disabled={busy}>
            Batal
          </button>
          <button type="submit" className="button-primary" disabled={busy}>
            {busy ? 'Menyimpan…' : habit ? 'Simpan perubahan' : 'Tambah kebiasaan'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
