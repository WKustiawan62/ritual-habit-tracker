import { useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Dialog } from '../components/Dialog';
import { Icon, type IconName } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { useToast } from '../hooks/useToast';
import { APP_NAME, APP_VERSION } from '../constants';
import { todayAsString } from '../domain/date';
import { usePwa } from '../hooks/usePwa';
import { useStorageStatus } from '../hooks/useStorageStatus';
import { useTheme } from '../hooks/useTheme';
import { backupRepo } from '../repositories/backupRepo';
import type { ThemePreference } from '../types';
import { parseBackupJson, type BackupFile } from '../validation';

interface SettingsCardProps {
  title: string;
  description: string;
  icon: IconName;
  children: ReactNode;
}

function SettingsCard({ title, description, icon, children }: SettingsCardProps) {
  return (
    <section className="rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant">
          <Icon name={icon} size={20} />
        </span>
        <div>
          <h2 className="font-semibold tracking-tight">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-on-surface-variant">{description}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface PendingImport {
  backup: BackupFile;
  current: Awaited<ReturnType<typeof backupRepo.exportData>>;
  fileName: string;
  mode: 'merge' | 'overwrite';
}

const themeOptions: { value: ThemePreference; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Terang', icon: 'sun' },
  { value: 'dark', label: 'Gelap', icon: 'moon' },
  { value: 'system', label: 'Sistem', icon: 'monitor' },
];

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { canInstall, installed, online, install } = usePwa();
  const storage = useStorageStatus();
  const snapshot = useLiveQuery(() => backupRepo.exportData(), []);
  const [exporting, setExporting] = useState(false);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [importing, setImporting] = useState(false);
  const [installing, setInstalling] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const showToast = useToast();

  const exportBackup = async () => {
    setExporting(true);
    try {
      const backup = await backupRepo.exportData();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `ritual-backup-${todayAsString()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Cadangan JSON berhasil dibuat.');
    } catch {
      showToast('Cadangan tidak dapat dibuat. Coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const readImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      showToast('File terlalu besar. Maksimal ukuran cadangan adalah 20 MB.');
      return;
    }
    try {
      const backup = parseBackupJson(await file.text());
      const current = await backupRepo.exportData();
      setPendingImport({ backup, current, fileName: file.name, mode: 'merge' });
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'File cadangan tidak dapat dibaca.');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    setImporting(true);
    try {
      await backupRepo.importData(pendingImport.backup, pendingImport.mode);
      showToast('Data berhasil diimpor. Semua tampilan sudah diperbarui.');
      setPendingImport(null);
    } catch {
      showToast('Import gagal. Data lama tidak diubah.');
    } finally {
      setImporting(false);
    }
  };

  const installApp = async () => {
    setInstalling(true);
    try {
      const outcome = await install();
      if (outcome === 'accepted') showToast('Ritual dipasang di perangkatmu.');
      if (outcome === 'dismissed')
        showToast('Instalasi dibatalkan. Kamu bisa mencobanya lagi nanti.');
    } finally {
      setInstalling(false);
    }
  };

  const persistStorage = async () => {
    const granted = await storage.requestPersistence();
    showToast(
      granted
        ? 'Penyimpanan permanen diaktifkan.'
        : 'Browser belum mengizinkan penyimpanan permanen. Tetap lakukan export berkala.',
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="Kendali penuh di tanganmu"
        title="Data & Pengaturan"
        description="Atur tampilan, pasang aplikasi, dan jaga cadangan data tetap aman."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <SettingsCard
          title="Tampilan"
          description="Pilih tampilan yang paling nyaman untuk ritmemu."
          icon="sun"
        >
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tema aplikasi">
            {themeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={theme === option.value}
                onClick={() => void setTheme(option.value)}
                className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${theme === option.value ? 'border-primary bg-primary-fixed/60 text-on-primary-fixed-variant' : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'}`}
              >
                <Icon name={option.icon} size={21} />
                {option.label}
              </button>
            ))}
          </div>
        </SettingsCard>

        <SettingsCard
          title="Penyimpanan lokal"
          description="IndexedDB di perangkat ini adalah satu-satunya sumber data."
          icon="database"
        >
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Data tersimpan</dt>
              <dd className="font-semibold">{formatBytes(storage.usage)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Kebiasaan</dt>
              <dd className="font-semibold">{snapshot?.habits.length ?? 0}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Riwayat centang</dt>
              <dd className="font-semibold">{snapshot?.completions.length ?? 0}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-surface-variant">Status jaringan</dt>
              <dd className="font-semibold">{online ? 'Daring' : 'Offline'}</dd>
            </div>
          </dl>
          <div className="mt-5 flex items-start gap-2 rounded-xl bg-surface-container-high p-3 text-xs leading-5 text-on-surface-variant">
            <Icon
              name={storage.persisted ? 'shield' : 'alert'}
              size={17}
              className="mt-0.5 shrink-0"
            />
            <p>
              {storage.persisted
                ? 'Penyimpanan permanen aktif. Data lebih terlindungi dari pembersihan otomatis browser.'
                : 'Browser dapat membersihkan data situs yang lama tidak dibuka. Export berkala sebagai cadangan.'}
            </p>
          </div>
          {storage.canPersist && !storage.persisted && (
            <button
              type="button"
              onClick={() => void persistStorage()}
              className="button-secondary mt-3 w-full text-sm"
            >
              Minta penyimpanan permanen
            </button>
          )}
        </SettingsCard>

        <SettingsCard
          title="Cadangan & pemulihan"
          description="Export seluruh data, termasuk arsip dan riwayat, ke satu file JSON."
          icon="file"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void exportBackup()}
              disabled={exporting}
              className="button-primary"
            >
              <Icon name="download" size={18} />
              {exporting ? 'Membuat…' : 'Export JSON'}
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="button-secondary"
            >
              <Icon name="upload" size={18} />
              Import JSON
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Pilih file cadangan JSON"
              onChange={(event) => void readImport(event.target.files?.[0])}
            />
          </div>
          <p className="mt-4 text-xs leading-5 text-on-surface-variant">
            Import menggabungkan data berdasarkan ID dan waktu perubahan, atau menimpa seluruh data
            setelah konfirmasi. File rusak akan ditolak sebelum data diubah.
          </p>
        </SettingsCard>

        <SettingsCard
          title="Aplikasi offline"
          description="Ritual tetap dapat dibuka dan digunakan tanpa koneksi internet."
          icon="install"
        >
          <div className="flex items-center gap-3 rounded-xl border border-outline-variant p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-on-primary">
              <Icon name="leaf" size={22} />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {installed ? 'Ritual sudah terpasang' : 'Pasang Ritual'}
              </p>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Akses lebih cepat dari layar utama.
              </p>
            </div>
          </div>
          {canInstall && !installed && (
            <button
              type="button"
              onClick={() => void installApp()}
              disabled={installing}
              className="button-primary mt-3 w-full text-sm"
            >
              <Icon name="install" size={18} />
              {installing ? 'Membuka…' : 'Pasang aplikasi'}
            </button>
          )}
          {!canInstall && !installed && (
            <p className="mt-3 text-xs leading-5 text-on-surface-variant">
              Di Chrome/Edge gunakan ikon instal di bilah alamat. Di Safari gunakan Bagikan → Add to
              Home Screen.
            </p>
          )}
          <p className="mt-4 text-xs leading-5 text-on-surface-variant">
            Pengingat hanya tampil di dalam aplikasi. Notifikasi saat aplikasi ditutup memerlukan
            server dan tidak termasuk MVP offline-first.
          </p>
        </SettingsCard>
      </div>

      <footer className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-outline-variant pt-6 text-xs text-on-surface-variant sm:flex-row">
        <p>
          {APP_NAME} v{APP_VERSION} • Tanpa akun, tanpa pelacakan.
        </p>
        <p className="flex items-center gap-2">
          <Icon name="shield" size={15} />
          Data tidak pernah dikirim ke server.
        </p>
      </footer>

      <Dialog
        open={Boolean(pendingImport)}
        title="Pratinjau import"
        description={`File: ${pendingImport?.fileName ?? ''}`}
        onClose={() => setPendingImport(null)}
        className="max-w-lg"
      >
        {pendingImport && (
          <>
            <div className="space-y-5 p-6">
              <div className="overflow-hidden rounded-xl border border-outline-variant">
                <table className="w-full text-sm">
                  <thead className="bg-surface-container-high text-xs text-on-surface-variant">
                    <tr>
                      <th className="p-3 text-left font-medium">Data</th>
                      <th className="p-3 text-right font-medium">Saat ini</th>
                      <th className="p-3 text-right font-medium">File</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-outline-variant">
                      <td className="p-3">Kebiasaan</td>
                      <td className="p-3 text-right">{pendingImport.current.habits.length}</td>
                      <td className="p-3 text-right font-semibold">
                        {pendingImport.backup.habits.length}
                      </td>
                    </tr>
                    <tr className="border-t border-outline-variant">
                      <td className="p-3">Riwayat</td>
                      <td className="p-3 text-right">{pendingImport.current.completions.length}</td>
                      <td className="p-3 text-right font-semibold">
                        {pendingImport.backup.completions.length}
                      </td>
                    </tr>
                    <tr className="border-t border-outline-variant">
                      <td className="p-3">Pengaturan</td>
                      <td className="p-3 text-right">{pendingImport.current.settings.length}</td>
                      <td className="p-3 text-right font-semibold">
                        {pendingImport.backup.settings.length}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <fieldset>
                <legend className="field-label">Mode import</legend>
                <div className="space-y-2">
                  <label className="flex cursor-pointer gap-3 rounded-xl border border-outline-variant p-3">
                    <input
                      type="radio"
                      name="import-mode"
                      checked={pendingImport.mode === 'merge'}
                      onChange={() => setPendingImport({ ...pendingImport, mode: 'merge' })}
                      className="mt-1 accent-primary"
                    />
                    <span>
                      <span className="block text-sm font-semibold">Gabung</span>
                      <span className="mt-0.5 block text-xs text-on-surface-variant">
                        Tambahkan data baru dan pertahankan versi terbaru saat ID sama.
                      </span>
                    </span>
                  </label>
                  <label className="flex cursor-pointer gap-3 rounded-xl border border-outline-variant p-3">
                    <input
                      type="radio"
                      name="import-mode"
                      checked={pendingImport.mode === 'overwrite'}
                      onChange={() => setPendingImport({ ...pendingImport, mode: 'overwrite' })}
                      className="mt-1 accent-primary"
                    />
                    <span>
                      <span className="block text-sm font-semibold">Timpa seluruh data</span>
                      <span className="mt-0.5 block text-xs text-on-surface-variant">
                        Hapus data saat ini, lalu pulihkan isi file cadangan.
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>
              {pendingImport.mode === 'overwrite' && (
                <p
                  className="rounded-xl bg-error-container p-3 text-xs leading-5 text-on-error-container"
                  role="alert"
                >
                  Perhatian: {pendingImport.current.habits.length} kebiasaan dan{' '}
                  {pendingImport.current.completions.length} riwayat saat ini akan diganti. Tindakan
                  ini tidak dapat diurungkan.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-3 border-t border-outline-variant/70 p-6">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setPendingImport(null)}
                disabled={importing}
              >
                Batal
              </button>
              <button
                type="button"
                className="button-primary"
                onClick={() => void confirmImport()}
                disabled={importing}
              >
                {importing ? 'Mengimpor…' : 'Konfirmasi import'}
              </button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
