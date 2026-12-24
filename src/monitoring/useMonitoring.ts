import { createContext, useContext } from 'react';
import type { MonitoringContextValue } from './types';

export const MonitoringContext = createContext<MonitoringContextValue | null>(
  null,
);

export function useMonitoring(): MonitoringContextValue {
  const context = useContext(MonitoringContext);
  if (!context) {
    throw new Error('useMonitoring must be used within a MonitoringProvider');
  }
  return context;
}
