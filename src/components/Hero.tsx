import { FileText, Github, Mail, Send } from 'lucide-react';
import { SITE_CONFIG, type CvConfig } from '../config/site';
import { useLocale } from '../i18n/useLocale';

export interface HeroProps {
  cv?: CvConfig;
}

export function Hero({ cv = SITE_CONFIG.cv }: HeroProps) {
  const { locale, messages } = useLocale();

  const externalLinks = [
    {
      label: messages.hero.telegramLabel,
      href: SITE_CONFIG.telegramUrl,
      Icon: Send,
    },
    {
      label: messages.hero.githubLabel,
      href: SITE_CONFIG.githubUrl,
      Icon: Github,
    },
  ] as const;

  return (
    <section
      aria-labelledby="hero-title"
      className="flex flex-col items-center text-center gap-gutter-lg pt-gutter-md md:pt-gutter-xl"
    >
      <div className="w-full rounded-2xl liquid-glass border border-glass-specular/85 dark:border-dark-glass-specular/25 px-gutter-lg py-gutter-xl md:px-gutter-xl md:py-16 flex flex-col items-center gap-gutter-md">
        <span className="inline-flex items-center gap-gutter-xs rounded-full liquid-glass-inner border border-glass-specular/75 dark:border-dark-glass-specular/25 px-gutter-md py-gutter-xs font-label text-label-sm text-light-primary dark:text-dark-primary">
          {messages.hero.roleFull}
        </span>

        <h1
          id="hero-title"
          className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance max-w-3xl"
        >
          {SITE_CONFIG.name}
        </h1>

        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-balance max-w-2xl">
          {messages.hero.summary}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-gutter-sm sm:gap-gutter-md pt-gutter-sm">
          <a
            href={`mailto:${SITE_CONFIG.email}`}
            className="inline-flex items-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-lg py-3 font-label text-label-lg hover:bg-light-primary-container dark:hover:bg-dark-primary-container dark:hover:text-dark-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-dark-background transition-colors duration-state-change ease-state-change shadow-sm"
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{SITE_CONFIG.email}</span>
          </a>

          {externalLinks.map(({ label, href, Icon }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-sm rounded-full liquid-glass-pill border border-glass-specular/85 dark:border-dark-glass-specular/25 text-light-on-surface dark:text-dark-on-surface px-gutter-lg py-3 font-label text-label-lg hover:bg-glass-specular/70 dark:hover:bg-dark-surface-container-high/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change"
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </a>
          ))}

          {cv.available ? (
            <a
              href={cv.files[locale]}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-sm rounded-full liquid-glass-pill border border-glass-specular/85 dark:border-dark-glass-specular/25 text-light-on-surface dark:text-dark-on-surface px-gutter-lg py-3 font-label text-label-lg hover:bg-glass-specular/70 dark:hover:bg-dark-surface-container-high/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{messages.hero.cvLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex items-center gap-gutter-sm rounded-full liquid-glass-inner border border-glass-specular/60 dark:border-dark-glass-specular/15 text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-lg py-3 font-label text-label-lg opacity-75 cursor-not-allowed"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{messages.hero.cvLabel}</span>
              <span className="rounded-full bg-light-surface-container/90 dark:bg-dark-surface-container-high/90 px-gutter-sm py-0.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {messages.hero.cvSoon}
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
