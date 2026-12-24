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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const isRefreshingRef = useRef(false);

  const load = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    isRefreshingRef.current = false;
    setIsRefreshing(false);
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

  const refresh = useCallback(() => {
    if (isRefreshingRef.current) {
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    void fetchKumaMonitoring({ signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) {
        return;
      }
      isRefreshingRef.current = false;
      setIsRefreshing(false);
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
    () => ({ state, data, isRefreshing, refresh, retry: load }),
    [state, data, isRefreshing, refresh, load],
  );

  return (
    <MonitoringContext.Provider value={value}>
      {children}
    </MonitoringContext.Provider>
  );
}
