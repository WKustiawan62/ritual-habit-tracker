import { useCallback, useEffect, useState } from 'react';

interface StorageStatus {
  persisted: boolean;
  canPersist: boolean;
  usage: number;
  quota: number;
}

const initialStatus: StorageStatus = { persisted: false, canPersist: false, usage: 0, quota: 0 };

export function useStorageStatus() {
  const [status, setStatus] = useState(initialStatus);

  const refresh = useCallback(async () => {
    if (!navigator.storage?.estimate) return;
    try {
      const [estimate, persisted] = await Promise.all([
        navigator.storage.estimate(),
        navigator.storage.persisted(),
      ]);
      setStatus({
        persisted,
        canPersist: Boolean(navigator.storage.persist),
        usage: estimate.usage ?? 0,
        quota: estimate.quota ?? 0,
      });
    } catch {
      setStatus(initialStatus);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const requestPersistence = async (): Promise<boolean> => {
    if (!navigator.storage?.persist) return false;
    try {
      const granted = await navigator.storage.persist();
      await refresh();
      return granted;
    } catch {
      return false;
    }
  };

  return { ...status, refresh, requestPersistence };
}
