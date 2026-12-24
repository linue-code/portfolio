import type { ReactNode } from 'react';
import backdropLight from './assets/backdrop-light.jpg';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProjectsSection } from './components/ProjectsSection';
import { StackSection } from './components/StackSection';
import { LocaleProvider } from './i18n/LocaleContext';

export interface AppProps {
  headerStatusSlot?: ReactNode;
}

export function App({ headerStatusSlot }: AppProps) {
  return (
    <LocaleProvider>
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

        <Header statusSlot={headerStatusSlot} />

        <main
          id="top"
          className="flex-1 w-full max-w-6xl mx-auto px-gutter-md md:px-page-margin py-section flex flex-col gap-section"
        >
          <Hero />
          <ProjectsSection />
          <StackSection />
          <ContactSection />
        </main>

        <Footer />
      </div>
    </LocaleProvider>
  );
}
