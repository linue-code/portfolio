import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { fetchKumaMonitoring } from './client';
import type {
  MonitoringContextValue,
  MonitoringData,
  MonitoringState,
} from './types';
import { MonitoringContext } from './useMonitoring';

export interface MonitoringProviderProps {
  children: ReactNode;
}

export function MonitoringProvider({ children }: MonitoringProviderProps) {
  const [state, setState] = useState<MonitoringState>('loading');
  const [data, setData] = useState<MonitoringData | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setState('loading');
    setData(null);

    void fetchKumaMonitoring({ signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) {
        return;
      }
      setState(result.state);
      setData(result.data);
    });
  }, []);

  useEffect(() => {
    load();
    return () => {
      controllerRef.current?.abort();
    };
  }, [load]);

  const value = useMemo<MonitoringContextValue>(
    () => ({ state, data, retry: load }),
    [state, data, load],
  );

  return (
    <MonitoringContext.Provider value={value}>
      {children}
    </MonitoringContext.Provider>
  );
}
