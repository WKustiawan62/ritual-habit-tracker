import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useLocation } from 'react-router-dom';
import { ConfirmDialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { HabitFormDialog } from '../components/HabitFormDialog';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { useToast } from '../hooks/useToast';
import { formatShortDate } from '../domain/date';
import { frequencyLabel } from '../domain/habits';
import { habitRepo } from '../repositories/habitRepo';
import type { Habit } from '../types';

export function HabitsPage() {
  const location = useLocation();
  const result = useLiveQuery(async () => {
    const [active, archived] = await Promise.all([
      habitRepo.listActiveHabits(),
      habitRepo.listArchivedHabits(),
    ]);
    return { active, archived };
  }, []);
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | undefined>();
  const [archiveTarget, setArchiveTarget] = useState<Habit | undefined>();
  const [busy, setBusy] = useState(false);
  const showToast = useToast();
  const habits = tab === 'active' ? (result?.active ?? []) : (result?.archived ?? []);

  useEffect(() => {
    const state = location.state as { editHabitId?: unknown } | null;
    const id = state?.editHabitId;
    if (typeof id !== 'string') return;
    let cancelled = false;
    void habitRepo.getHabit(id).then((habit) => {
      if (cancelled || !habit) return;
      setEditing(habit);
      setFormOpen(true);
      window.history.replaceState({}, '', '#/habits');
    });
    return () => {
      cancelled = true;
    };
  }, [location.state]);

  const openNew = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const openEdit = (habit: Habit) => {
    setEditing(habit);
    setFormOpen(true);
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setBusy(true);
    try {
      await habitRepo.archiveHabit(archiveTarget.id);
      showToast(`${archiveTarget.name} diarsipkan. Riwayatnya tetap aman.`, {
        label: 'Urungkan',
        onClick: () => {
          void habitRepo.restoreHabit(archiveTarget.id).then(
            () => showToast(`${archiveTarget.name} dipulihkan.`),
            () => showToast('Kebiasaan tidak dapat dipulihkan.'),
          );
        },
      });
      setArchiveTarget(undefined);
    } catch {
      showToast('Kebiasaan tidak dapat diarsipkan. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const restore = async (habit: Habit) => {
    setBusy(true);
    try {
      await habitRepo.restoreHabit(habit.id);
      showToast(`${habit.name} aktif kembali.`);
    } catch {
      showToast('Kebiasaan tidak dapat dipulihkan. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Ritme yang kamu bangun"
        title="Kebiasaan"
        description="Kelola ritualmu. Perubahan frekuensi langsung memengaruhi streak dan statistik."
        action={
          <button type="button" onClick={openNew} className="button-primary">
            <Icon name="plus" size={18} />
            <span className="hidden sm:inline">Kebiasaan baru</span>
            <span className="sm:hidden">Tambah</span>
          </button>
        }
      />

      <div
        className="mb-6 flex w-full gap-1 rounded-2xl bg-surface-container-high p-1.5 sm:w-fit"
        role="group"
        aria-label="Status kebiasaan"
      >
        <button
          type="button"
          aria-pressed={tab === 'active'}
          onClick={() => setTab('active')}
          className={`min-h-11 flex-1 rounded-xl px-5 text-sm font-semibold sm:flex-none ${tab === 'active' ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-on-surface-variant'}`}
        >
          Aktif <span className="ml-1 text-xs opacity-70">{result?.active.length ?? 0}</span>
        </button>
        <button
          type="button"
          aria-pressed={tab === 'archived'}
          onClick={() => setTab('archived')}
          className={`min-h-11 flex-1 rounded-xl px-5 text-sm font-semibold sm:flex-none ${tab === 'archived' ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-on-surface-variant'}`}
        >
          Arsip <span className="ml-1 text-xs opacity-70">{result?.archived.length ?? 0}</span>
        </button>
      </div>

      {result === undefined ? (
        <div className="space-y-3" aria-label="Memuat kebiasaan">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl bg-surface-container-high" />
          ))}
        </div>
      ) : habits.length === 0 ? (
        <EmptyState
          title={tab === 'active' ? 'Belum ada kebiasaan aktif' : 'Arsip masih kosong'}
          description={
            tab === 'active'
              ? 'Pilih satu hal kecil yang ingin kamu lakukan lebih sering. Konsistensi dimulai dari sini.'
              : 'Kebiasaan yang diarsipkan akan muncul di sini. Riwayatnya tidak akan dihapus.'
          }
          action={
            tab === 'active' ? (
              <button type="button" onClick={openNew} className="button-primary">
                <Icon name="plus" size={18} />
                Tambah kebiasaan
              </button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {habits.map((habit) => (
            <li key={habit.id}>
              <article className="flex h-full flex-col rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5">
                <div className="flex items-start gap-3">
                  <span
                    className="grid size-12 shrink-0 place-items-center rounded-2xl"
                    style={{ backgroundColor: `${habit.color}18`, color: habit.color }}
                  >
                    <Icon name={tab === 'archived' ? 'archive' : 'habits'} size={23} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold tracking-tight">{habit.name}</h2>
                    <p className="mt-1 text-xs text-on-surface-variant">{frequencyLabel(habit)}</p>
                  </div>
                  <span
                    className="mt-1 size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: habit.color }}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-5 flex items-center gap-2 text-xs text-on-surface-variant">
                  <Icon name="today" size={14} />
                  {tab === 'archived' && habit.archivedAt
                    ? `Diarsipkan ${formatShortDate(habit.archivedAt.slice(0, 10))}`
                    : `Mulai ${formatShortDate(habit.startDate)}`}
                </div>
                <div className="mt-5 flex gap-2 border-t border-outline-variant/60 pt-4">
                  {tab === 'active' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(habit)}
                        className="button-secondary min-h-11 flex-1 px-3 text-sm"
                      >
                        <Icon name="edit" size={16} />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setArchiveTarget(habit)}
                        className="min-h-11 flex-1 rounded-xl border border-outline-variant px-3 text-sm font-semibold text-on-surface-variant hover:bg-surface-container-high"
                      >
                        <Icon name="archive" size={16} className="inline" /> Arsip
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => restore(habit)}
                      disabled={busy}
                      className="button-secondary min-h-11 flex-1 text-sm"
                    >
                      <Icon name="restore" size={16} />
                      Pulihkan kebiasaan
                    </button>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {formOpen && (
        <HabitFormDialog
          key={editing?.id ?? 'new'}
          open={formOpen}
          habit={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(undefined);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Arsipkan kebiasaan?"
        description={`${archiveTarget?.name ?? 'Kebiasaan ini'} akan disembunyikan dari Hari Ini. Riwayat centang tetap tersimpan dan kamu bisa memulihkannya.`}
        confirmLabel="Ya, arsipkan"
        busy={busy}
        onConfirm={confirmArchive}
        onClose={() => setArchiveTarget(undefined)}
      />
    </>
  );
}
