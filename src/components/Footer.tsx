import { ArrowUpRight, Github } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { useLocale } from '../i18n/useLocale';

export function Footer() {
  const { messages } = useLocale();

  return (
    <footer className="w-full max-w-6xl mx-auto px-gutter-md md:px-page-margin pb-gutter-xl pt-gutter-sm">
      <div className="rounded-2xl md:rounded-full liquid-glass-pill border border-glass-specular/80 dark:border-dark-glass-specular/25 px-gutter-lg py-gutter-md flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-center sm:text-left">
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {messages.footer.note}
        </p>

        <a
          href={SITE_CONFIG.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-full px-gutter-sm py-0.5 transition-colors duration-state-change ease-state-change shrink-0"
        >
          <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{messages.footer.sourceLabel}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
