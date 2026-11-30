import { NavLink, Outlet } from 'react-router-dom';
import { APP_NAME, APP_VERSION } from '../constants';
import { formatFullDate } from '../domain/date';
import { useToday } from '../hooks/useToday';
import { usePwa } from '../hooks/usePwa';
import { Icon, Logo, type IconName } from './Icon';

const navigation: { to: string; label: string; icon: IconName }[] = [
  { to: '/today', label: 'Hari Ini', icon: 'today' },
  { to: '/habits', label: 'Kebiasaan', icon: 'habits' },
  { to: '/stats', label: 'Statistik', icon: 'stats' },
  { to: '/settings', label: 'Pengaturan', icon: 'settings' },
];

function Brand() {
  return (
    <NavLink to="/today" className="flex items-center gap-3 rounded-xl">
      <span className="text-primary">
        <Logo size={38} />
      </span>
      <span>
        <span className="block text-xl font-semibold leading-6 tracking-tight">{APP_NAME}</span>
        <span className="block text-[11px] font-medium tracking-wide text-on-surface-variant">
          JAGA RITMEMU
        </span>
      </span>
    </NavLink>
  );
}

function StatusPill() {
  const { online } = usePwa();
  return (
    <span className="inline-flex min-h-8 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-3 text-xs font-medium text-on-surface-variant">
      <span className={`size-2 rounded-full ${online ? 'bg-primary' : 'bg-tertiary'}`} />
      {online ? 'Tersimpan lokal' : 'Mode offline'}
    </span>
  );
}

export function AppShell() {
  const today = useToday();
  const { updateAvailable, update } = usePwa();

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-outline-variant/70 bg-surface-container-lowest px-5 py-7 lg:flex">
        <Brand />
        <nav className="mt-10 space-y-2" aria-label="Navigasi utama">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`
              }
            >
              <Icon name={item.icon} size={21} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-primary-fixed/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-on-primary-fixed-variant">
            <Icon name="shield" size={18} />
            Milikmu, sepenuhnya
          </div>
          <p className="mt-2 text-xs leading-5 text-on-primary-fixed-variant/80">
            Tanpa akun, tanpa cloud. Kebiasaanmu tetap di perangkat ini.
          </p>
        </div>
        <p className="mt-5 text-center text-[11px] text-on-surface-variant">
          Ritual v{APP_VERSION}
        </p>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-outline-variant/60 bg-surface/90 px-5 backdrop-blur-lg lg:px-10">
          <div className="lg:hidden">
            <Brand />
          </div>
          <p className="hidden text-sm text-on-surface-variant lg:block">{formatFullDate(today)}</p>
          <StatusPill />
        </header>

        {updateAvailable && (
          <div className="border-b border-primary/20 bg-primary-fixed/70 px-5 py-3 text-on-primary-fixed-variant">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 text-sm">
              <p className="font-medium">Versi baru tersedia.</p>
              <button
                type="button"
                onClick={update}
                className="min-h-9 font-semibold underline underline-offset-4"
              >
                Muat versi baru
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-5xl px-5 pb-32 pt-7 sm:px-8 lg:px-10 lg:pb-12 lg:pt-10">
          <Outlet />
        </main>
      </div>

      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-surface-container-lowest/95 px-3 pt-2 backdrop-blur-lg lg:hidden"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium ${
                  isActive ? 'text-primary' : 'text-on-surface-variant'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`grid h-7 w-12 place-items-center rounded-full ${isActive ? 'bg-primary-fixed' : ''}`}
                  >
                    <Icon name={item.icon} size={21} />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
