import { FileText, Github, Mail, Send } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="flex flex-col items-center text-center gap-gutter-lg pt-gutter-md md:pt-gutter-xl"
    >
      <div className="w-full rounded-2xl liquid-glass border border-glass-specular/85 px-gutter-lg py-gutter-xl md:px-gutter-xl md:py-16 flex flex-col items-center gap-gutter-md">
        <span className="inline-flex items-center gap-gutter-xs rounded-full liquid-glass-inner border border-glass-specular/75 px-gutter-md py-gutter-xs font-label text-label-sm text-light-primary">
          {SITE_CONFIG.roleFull}
        </span>

        <h1
          id="hero-title"
          className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance max-w-3xl"
        >
          {SITE_CONFIG.name}
        </h1>

        <p className="font-body text-body-lg text-light-on-surface-variant text-balance max-w-2xl">
          {SITE_CONFIG.heroSummary}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-gutter-sm sm:gap-gutter-md pt-gutter-sm">
          <a
            href={`mailto:${SITE_CONFIG.email}`}
            className="inline-flex items-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-3 font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{SITE_CONFIG.email}</span>
          </a>

          <a
            href={SITE_CONFIG.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-gutter-sm rounded-full liquid-glass-pill border border-glass-specular/85 text-light-on-surface px-gutter-lg py-3 font-label text-label-lg hover:bg-glass-specular/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Telegram</span>
          </a>

          <a
            href={SITE_CONFIG.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-gutter-sm rounded-full liquid-glass-pill border border-glass-specular/85 text-light-on-surface px-gutter-lg py-3 font-label text-label-lg hover:bg-glass-specular/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
          >
            <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>GitHub</span>
          </a>

          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex items-center gap-gutter-sm rounded-full liquid-glass-inner border border-glass-specular/60 text-light-on-surface-variant px-gutter-lg py-3 font-label text-label-lg opacity-75 cursor-not-allowed"
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>CV</span>
            <span className="rounded-full bg-light-surface-container/90 px-gutter-sm py-0.5 font-label text-label-sm text-light-on-surface-variant">
              Скоро
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
