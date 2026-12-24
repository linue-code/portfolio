import type { ReactNode } from 'react';
import backdropDark from './assets/backdrop-dark.jpg';
import backdropLight from './assets/backdrop-light.jpg';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeaderStatusBadge } from './components/HeaderStatusBadge';
import { Hero } from './components/Hero';
import { MonitoringSection } from './components/MonitoringSection';
import { ProjectsSection } from './components/ProjectsSection';
import { StackSection } from './components/StackSection';
import { LocaleProvider } from './i18n/LocaleContext';
import { MonitoringProvider } from './monitoring/MonitoringContext';
import { ThemeProvider } from './theme/ThemeContext';

export interface AppProps {
  headerStatusSlot?: ReactNode;
}

export function App({ headerStatusSlot }: AppProps) {
  return (
    <ThemeProvider>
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
                className="w-full h-full object-cover scale-105 block dark:hidden"
              />
              <img
                src={backdropDark}
                alt=""
                className="w-full h-full object-cover scale-105 hidden dark:block"
              />
              <div className="absolute inset-0 bg-light-surface/15 dark:bg-dark-background/35" />
            </div>

            <Header statusSlot={headerStatusSlot ?? <HeaderStatusBadge />} />

            <main
              id="top"
              className="flex-1 w-full max-w-6xl mx-auto px-gutter-md md:px-page-margin py-section flex flex-col gap-section"
            >
              <Hero />
              <MonitoringSection />
              <ProjectsSection />
              <StackSection />
              <ContactSection />
            </main>

            <Footer />
          </div>
        </MonitoringProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
