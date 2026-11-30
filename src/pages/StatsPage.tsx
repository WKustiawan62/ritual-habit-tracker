import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { EmptyState } from '../components/EmptyState';
import { Heatmap } from '../components/Heatmap';
import { Icon, type IconName } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { addDays, formatShortDate, getWeekday } from '../domain/date';
import {
  calculateCurrentStreak,
  calculateLongestStreak,
  completionRate,
  frequencyLabel,
  getDueDates,
  streakUnit,
} from '../domain/habits';
import { useToday } from '../hooks/useToday';
import { completionRepo } from '../repositories/completionRepo';
import { habitRepo } from '../repositories/habitRepo';
import type { CompletionRate, ISODate } from '../types';

interface MetricCardProps {
  label: string;
  value: string;
  detail: string;
  icon: IconName;
  accent?: boolean;
}

function MetricCard({ label, value, detail, icon, accent = false }: MetricCardProps) {
  return (
    <article
      className={`rounded-2xl border p-5 ${accent ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant/70 bg-surface-container-lowest'}`}
    >
      <div className="flex items-center justify-between">
        <p
          className={`text-xs font-semibold ${accent ? 'text-white/70' : 'text-on-surface-variant'}`}
        >
          {label}
        </p>
        <span className={accent ? 'text-primary-fixed' : 'text-primary'}>
          <Icon name={icon} size={19} />
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p>
      <p className={`mt-1 text-xs ${accent ? 'text-white/65' : 'text-on-surface-variant'}`}>
        {detail}
      </p>
    </article>
  );
}

function rateDetail(rate: CompletionRate): string {
  return `${rate.completed} dari ${rate.total} target selesai`;
}

export function StatsPage() {
  const today = useToday();
  const habits = useLiveQuery(() => habitRepo.listAllHabits(), []);
  const completions = useLiveQuery(() => completionRepo.listActiveCompletions(), []);
  const [selectedId, setSelectedId] = useState('');
  const habit = habits?.find((item) => item.id === selectedId) ?? habits?.[0];
  const activeUntil: ISODate = habit?.archivedAt ? habit.archivedAt.slice(0, 10) : today;
  const sevenDayStart = addDays(activeUntil, -6);
  const thirtyDayStart = addDays(activeUntil, -29);
  const current = habit ? calculateCurrentStreak(habit, completions ?? [], activeUntil) : 0;
  const longest = habit ? calculateLongestStreak(habit, completions ?? [], activeUntil) : 0;
  const rate7 = habit
    ? completionRate(habit, completions ?? [], { start: sevenDayStart, end: activeUntil })
    : { completed: 0, total: 0, rate: 0 };
  const rate30 = habit
    ? completionRate(habit, completions ?? [], { start: thirtyDayStart, end: activeUntil })
    : { completed: 0, total: 0, rate: 0 };
  const unit = habit ? streakUnit(habit) : 'hari';
  const dueDates = habit ? getDueDates(habit, { start: thirtyDayStart, end: activeUntil }) : [];
  const completedDates = new Set(
    (completions ?? []).filter((item) => !item.deletedAt).map((item) => item.date),
  );
  const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];
  const weekdayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  return (
    <>
      <PageHeader
        eyebrow="Lihat kemajuanmu"
        title="Statistik"
        description="Angka dihitung ulang dari riwayat centang, bukan disimpan sebagai nilai statis."
      />

      {habits === undefined || completions === undefined ? (
        <div
          className="h-72 animate-pulse rounded-3xl bg-surface-container-high"
          aria-label="Memuat statistik"
        />
      ) : !habit ? (
        <EmptyState
          title="Statistik menunggu ritual pertamamu"
          description="Setelah kamu mulai mencentang kebiasaan, streak, tingkat penyelesaian, dan heatmap akan muncul di sini."
        />
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: habit.color }}
              />
              <div className="min-w-0">
                <label htmlFor="stats-habit" className="sr-only">
                  Pilih kebiasaan
                </label>
                <select
                  id="stats-habit"
                  value={habit.id}
                  onChange={(event) => setSelectedId(event.target.value)}
                  className="max-w-full bg-transparent font-semibold outline-none"
                >
                  {habits.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                      {item.archivedAt ? ' (arsip)' : ''}
                    </option>
                  ))}
                </select>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  {frequencyLabel(habit)}
                  {habit.archivedAt ? ` • hingga ${formatShortDate(activeUntil)}` : ''}
                </p>
              </div>
            </div>
            <span className="w-fit rounded-full bg-surface-container-high px-3 py-1.5 text-xs font-medium text-on-surface-variant">
              13 minggu terakhir
            </span>
          </div>

          <section
            className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
            aria-label="Ringkasan statistik"
          >
            <MetricCard
              label="Streak terkini"
              value={`${current} ${unit}`}
              detail={current > 0 ? 'Pertahankan ritmenya' : 'Mulai lagi hari ini'}
              icon="flame"
              accent
            />
            <MetricCard
              label="Streak terpanjang"
              value={`${longest} ${unit}`}
              detail="Rekor sepanjang sejarah"
              icon="trophy"
            />
            <MetricCard
              label="Penyelesaian 7 hari"
              value={`${rate7.rate}%`}
              detail={rateDetail(rate7)}
              icon="target"
            />
            <MetricCard
              label="Penyelesaian 30 hari"
              value={`${rate30.rate}%`}
              detail={rateDetail(rate30)}
              icon="stats"
            />
          </section>

          <section className="rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold tracking-tight">Heatmap kebiasaan</h2>
                <p className="mt-1 text-xs text-on-surface-variant">
                  Setiap kotak adalah satu hari. Warna penanda habitmu menandakan hari selesai.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-on-surface-variant">
                <span>Belum</span>
                <span className="size-3 rounded-sm bg-surface-container-highest" />
                <span className="ml-2">Selesai</span>
                <span className="size-3 rounded-sm" style={{ backgroundColor: habit.color }} />
              </div>
            </div>
            <Heatmap
              habit={habit}
              completions={completions}
              today={today}
              activeUntil={activeUntil}
            />
          </section>

          <section className="mt-6 rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-6">
            <h2 className="font-semibold tracking-tight">Ritme per hari</h2>
            <p className="mt-1 text-xs text-on-surface-variant">
              Penyelesaian 30 hari berdasarkan hari yang jatuh tempo.
            </p>
            <div className="mt-6 space-y-4">
              {weekdayOrder.map((weekday, index) => {
                const dates = dueDates.filter((date) => getWeekday(date) === weekday);
                const done = dates.filter((date) => completedDates.has(date)).length;
                const rate = dates.length ? Math.round((done / dates.length) * 100) : 0;
                return (
                  <div
                    key={weekday}
                    className="grid grid-cols-[36px_1fr_72px] items-center gap-3 text-xs"
                  >
                    <span className="font-semibold text-on-surface-variant">
                      {weekdayLabels[index]}
                    </span>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-surface-container-high"
                      role="img"
                      aria-label={`${weekdayLabels[index]}: ${done} dari ${dates.length} selesai`}
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-[width]"
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                    <span className="text-right text-on-surface-variant">
                      {done}/{dates.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </>
  );
}
