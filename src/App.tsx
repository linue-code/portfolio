import type { ReactNode } from 'react';
import backdropLight from './assets/backdrop-light.jpg';
import { Header } from './components/Header';
import { HeaderStatusBadge } from './components/HeaderStatusBadge';
import { Hero } from './components/Hero';
import { MonitoringSection } from './components/MonitoringSection';
import { LocaleProvider } from './i18n/LocaleContext';
import { MonitoringProvider } from './monitoring/MonitoringContext';

export interface AppProps {
  headerStatusSlot?: ReactNode;
}

export function App({ headerStatusSlot }: AppProps) {
  return (
    <LocaleProvider>
      <MonitoringProvider>
        <div className="min-h-screen flex flex-col">
          <div
            className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
            aria-hidden="true"
          >
            <img
              src={backdropLight}
              alt=""
              className="w-full h-full object-cover scale-105"
            />
            <div className="absolute inset-0 bg-light-surface/15" />
          </div>

          <Header statusSlot={headerStatusSlot ?? <HeaderStatusBadge />} />

          <main
            id="top"
            className="w-full max-w-6xl mx-auto px-gutter-md md:px-page-margin py-section flex flex-col gap-section"
          >
            <Hero />
            <MonitoringSection />
          </main>
        </div>
      </MonitoringProvider>
    </LocaleProvider>
  );
}
