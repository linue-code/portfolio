import type { ReactNode } from 'react';
import backdropDark from './assets/backdrop-dark.jpg';
import backdropLight from './assets/backdrop-light.jpg';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LocaleProvider } from './i18n/LocaleContext';
import { ThemeProvider } from './theme/ThemeContext';

export interface AppProps {
  headerStatusSlot?: ReactNode;
}

export function App({ headerStatusSlot }: AppProps) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <div className="min-h-screen flex flex-col">
          <div
            className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
            aria-hidden="true"
          >
            <img
              src={backdropLight}
              alt=""
              className="w-full h-full object-cover scale-105 block dark:hidden"
            />
            <img
              src={backdropDark}
              alt=""
              className="w-full h-full object-cover scale-105 hidden dark:block"
            />
            <div className="absolute inset-0 bg-light-surface/15 dark:bg-dark-background/35" />
          </div>

          <Header statusSlot={headerStatusSlot} />

          <main
            id="top"
            className="w-full max-w-6xl mx-auto px-gutter-md md:px-page-margin py-section flex flex-col gap-section"
          >
            <Hero />
          </main>
        </div>
      </LocaleProvider>
    </ThemeProvider>
  );
}
