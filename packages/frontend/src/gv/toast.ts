import { createContext, useContext } from 'react';

export interface Toast {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

export const ToastContext = createContext<(kind: Toast['kind'], text: string) => void>(() => {});

export const useToast = () => useContext(ToastContext);
