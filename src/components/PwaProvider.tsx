import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { refreshPwa } from '../pwa';
import { PwaContext, type PwaContextValue } from '../hooks/pwaContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(
    window.matchMedia('(display-mode: standalone)').matches,
  );
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const online = useOnlineStatus();

  useEffect(() => {
    const beforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setInstalled(true);
    };
    const onUpdate = () => setUpdateAvailable(true);
    window.addEventListener('beforeinstallprompt', beforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('ritual:update-available', onUpdate);
    return () => {
      window.removeEventListener('beforeinstallprompt', beforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('ritual:update-available', onUpdate);
    };
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstall: installPrompt !== null && !installed,
      installed,
      updateAvailable,
      online,
      install: async () => {
        if (!installPrompt) return 'unavailable';
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        setInstallPrompt(null);
        return choice.outcome;
      },
      update: refreshPwa,
    }),
    [installPrompt, installed, updateAvailable, online],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
