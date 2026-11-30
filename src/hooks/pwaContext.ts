import { createContext } from 'react';

export interface PwaContextValue {
  canInstall: boolean;
  installed: boolean;
  updateAvailable: boolean;
  online: boolean;
  install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  update: () => void;
}

export const PwaContext = createContext<PwaContextValue | undefined>(undefined);
