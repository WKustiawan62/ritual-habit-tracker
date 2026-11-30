import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { ProgressRing } from '../components/ProgressRing';
import { useToast } from '../hooks/useToast';
import { WEEKDAY_LABELS } from '../constants';
import {
  addDays,
  eachDate,
  formatFullDate,
  formatShortDate,
  getWeekday,
  parseDate,
  startOfWeek,
} from '../domain/date';
import {
  calculateCurrentStreak,
  calculateLongestStreak,
  frequencyLabel,
  shouldShowHabitOn,
  streakUnit,
} from '../domain/habits';
import { useHabitSnapshot } from '../hooks/useHabitSnapshot';
import { useToday } from '../hooks/useToday';
import { completionRepo } from '../repositories/completionRepo';
import type { Completion, Habit, ISODate } from '../types';

interface HabitRowProps {
  habit: Habit;
  date: ISODate;
  today: ISODate;
  completions: Completion[];
  busy: boolean;
  onToggle: (habit: Habit, date: ISODate) => void;
}

function HabitRow({ habit, date, today, completions, busy, onToggle }: HabitRowProps) {
  const completed = completions.some(
    (completion) =>
      completion.habitId === habit.id && completion.date === date && !completion.deletedAt,
  );
  const currentStreak = calculateCurrentStreak(habit, completions, today);
  const longestStreak = calculateLongestStreak(habit, completions, today);
  const unit = streakUnit(habit);
  const weeklyCompleted = completions.filter(
    (completion) =>
      completion.habitId === habit.id &&
      !completion.deletedAt &&
      completion.date >= startOfWeek(date) &&
      completion.date <= addDays(startOfWeek(date), 6),
  ).length;

  return (
    <li>
      <article
        className={`group flex items-center gap-4 rounded-2xl border p-4 transition-colors sm:p-5 ${
          completed
            ? 'border-primary/25 bg-primary-fixed/35'
            : 'border-outline-variant/70 bg-surface-container-lowest hover:border-primary/40'
        }`}
      >
        <button
          type="button"
          onClick={() => onToggle(habit, date)}
          disabled={busy}
          aria-pressed={completed}
          aria-label={`${completed ? 'Batalkan' : 'Tandai'} ${habit.name} ${completed ? 'selesai' : 'sebagai selesai'} pada ${formatFullDate(date)}`}
          className={`grid size-14 shrink-0 place-items-center rounded-2xl border-2 transition-all focus-visible:outline-offset-4 disabled:opacity-50 sm:size-16 ${
            completed
              ? 'border-primary bg-primary text-on-primary'
              : 'border-outline-variant bg-surface text-on-surface-variant hover:border-primary hover:text-primary'
          }`}
        >
          {completed ? (
            <Icon name="check" size={30} strokeWidth={2.4} />
          ) : (
            <span className="size-4 rounded-full" style={{ backgroundColor: habit.color }} />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3
              className={`truncate font-semibold tracking-tight ${completed ? 'text-on-surface-variant line-through decoration-1' : ''}`}
            >
              {habit.name}
            </h3>
            {habit.frequency.type === 'weekly' && (
              <span className="hidden shrink-0 rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-semibold text-on-secondary-container sm:inline">
                {weeklyCompleted}/{habit.targetPerPeriod} minggu ini
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-xs text-on-surface-variant sm:text-sm">
            {completed ? 'Selesai. Kerja bagus!' : frequencyLabel(habit)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-tertiary">
              <Icon name="flame" size={14} />
              {currentStreak} {unit}
            </span>
            {longestStreak > 0 && (
              <span className="inline-flex items-center gap-1 text-on-surface-variant">
                <Icon name="trophy" size={13} />
                Terbaik {longestStreak} {unit}
              </span>
            )}
          </div>
        </div>
        <Link
          to="/habits"
          state={{ editHabitId: habit.id }}
          className="hidden size-11 shrink-0 place-items-center rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface sm:grid"
          aria-label={`Edit ${habit.name}`}
        >
          <Icon name="edit" size={18} />
        </Link>
      </article>
    </li>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export function TodayPage() {
  const today = useToday();
  const { habits, completions, loading } = useHabitSnapshot();
  const [selectedDate, setSelectedDate] = useState<ISODate>(today);
  const [busyId, setBusyId] = useState<string | null>(null);
  const showToast = useToast();
  const weekDates = useMemo(
    () => eachDate({ start: startOfWeek(today), end: addDays(startOfWeek(today), 6) }),
    [today],
  );
  const visibleHabits = habits.filter((habit) =>
    shouldShowHabitOn(habit, selectedDate, completions),
  );
  const completedCount = visibleHabits.filter((habit) =>
    completions.some(
      (completion) =>
        completion.habitId === habit.id &&
        completion.date === selectedDate &&
        !completion.deletedAt,
    ),
  ).length;
  const percentage = visibleHabits.length ? (completedCount / visibleHabits.length) * 100 : 0;
  const restingWeeklyHabits = habits.filter(
    (habit) =>
      habit.frequency.type === 'weekly' &&
      !visibleHabits.some((visible) => visible.id === habit.id) &&
      !completions.some(
        (completion) => completion.habitId === habit.id && completion.date === selectedDate,
      ),
  );

  const toggle = async (habit: Habit, date: ISODate) => {
    setBusyId(habit.id);
    try {
      const completed = await completionRepo.toggleCompletion(habit.id, date);
      showToast(
        completed
          ? `${habit.name} selesai. Pertahankan ritmenya!`
          : `Centang ${habit.name} dibatalkan.`,
      );
    } catch {
      showToast('Centang tidak dapat disimpan. Coba lagi.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={formatFullDate(selectedDate)}
        title="Hari Ini"
        description="Tidak perlu sempurna. Cukup hadir untuk langkah kecil hari ini."
        action={
          <Link to="/habits" className="button-primary hidden sm:inline-flex">
            <Icon name="plus" size={18} />
            Kebiasaan baru
          </Link>
        }
      />

      <section className="relative mb-6 overflow-hidden rounded-3xl bg-primary p-6 text-on-primary shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full border-[40px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 size-56 rounded-full border-[30px] border-white/5" />
        <div className="relative flex items-center justify-between gap-5">
          <div className="max-w-sm">
            <p className="text-sm font-medium text-primary-fixed">{greeting()}.</p>
            <h2 className="mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
              {completedCount > 0 && completedCount === visibleHabits.length
                ? 'Semua ritual hari ini selesai.'
                : 'Bangun ritme, satu hari demi satu.'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-white/70">
              {visibleHabits.length === 0
                ? 'Hari ini adalah ruang untuk bernapas. Tambahkan ritual ketika kamu siap.'
                : `${completedCount} dari ${visibleHabits.length} ritual selesai. Setiap centang adalah kemajuan.`}
            </p>
          </div>
          <ProgressRing
            value={percentage}
            label={`${Math.round(percentage)} persen ritual selesai`}
            size={120}
          />
        </div>
      </section>

      <section className="mb-7" aria-label="Pilih tanggal dalam minggu ini">
        <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-2 sm:gap-2 sm:p-3">
          {weekDates.map((date) => {
            const weekday = getWeekday(date);
            const selected = date === selectedDate;
            const future = date > today;
            return (
              <button
                key={date}
                type="button"
                disabled={future}
                aria-pressed={selected}
                title={formatFullDate(date)}
                onClick={() => setSelectedDate(date)}
                className={`flex min-h-16 flex-col items-center justify-center rounded-xl text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-30 sm:min-h-[72px] ${
                  selected
                    ? 'bg-primary text-on-primary'
                    : date === today
                      ? 'bg-primary-fixed/60 text-on-primary-fixed-variant'
                      : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className={selected ? 'text-white/70' : 'opacity-70'}>
                  {WEEKDAY_LABELS[weekday]}
                </span>
                <span className="mt-1 text-lg font-semibold">{parseDate(date).day}</span>
                {date === today && (
                  <span
                    className={`mt-0.5 size-1 rounded-full ${selected ? 'bg-white' : 'bg-primary'}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {selectedDate === today && visibleHabits.length > completedCount && (
        <div
          className="mb-6 flex items-start gap-3 rounded-2xl border border-tertiary/20 bg-tertiary-fixed/50 p-4 text-on-tertiary-fixed-variant"
          role="status"
        >
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-tertiary-fixed">
            <Icon name="clock" size={17} />
          </span>
          <div>
            <p className="text-sm font-semibold">
              Masih ada {visibleHabits.length - completedCount} ritual menunggumu.
            </p>
            <p className="mt-0.5 text-xs leading-5 opacity-80">
              Pengingat ini hanya muncul di aplikasi. Tidak ada notifikasi yang dikirim.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3" aria-label="Memuat kebiasaan">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl bg-surface-container-high" />
          ))}
        </div>
      ) : habits.length === 0 ? (
        <EmptyState
          title="Mulai ritual pertamamu"
          description="Buat satu kebiasaan kecil yang ingin kamu banggakan. Kamu bisa mengubahnya kapan saja."
          action={
            <Link to="/habits" className="button-primary">
              <Icon name="plus" size={18} />
              Tambah kebiasaan
            </Link>
          }
        />
      ) : visibleHabits.length === 0 ? (
        <EmptyState
          compact
          title="Tidak ada ritual untuk hari ini"
          description={
            restingWeeklyHabits.length
              ? 'Target mingguanmu sudah tercapai. Nikmati istirahat yang kamu dapatkan.'
              : `Tidak ada kebiasaan yang jatuh tempo pada ${formatShortDate(selectedDate)}.`
          }
          action={
            <Link to="/habits" className="button-secondary">
              Atur kebiasaan
            </Link>
          }
        />
      ) : (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold tracking-tight">
              {selectedDate === today
                ? 'Ritual hari ini'
                : `Ritual ${formatShortDate(selectedDate)}`}
            </h2>
            <span className="text-xs font-medium text-on-surface-variant">
              {completedCount}/{visibleHabits.length} selesai
            </span>
          </div>
          <ul className="space-y-3">
            {visibleHabits.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                date={selectedDate}
                today={today}
                completions={completions}
                busy={busyId === habit.id}
                onToggle={toggle}
              />
            ))}
          </ul>
          {restingWeeklyHabits.length > 0 && (
            <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-on-surface-variant">
              <Icon name="leaf" size={16} />
              {restingWeeklyHabits.length} target mingguan sudah tercapai.
            </p>
          )}
        </section>
      )}
    </>
  );
}
