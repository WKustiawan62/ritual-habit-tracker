import { createContext } from 'react';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export type ShowToast = (message: string, action?: ToastAction) => void;

export const ToastContext = createContext<ShowToast | undefined>(undefined);
